import { randomBytes } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import sharp from "sharp";
import { admin, hireBackend } from "@/lib/hire-store";

/**
 * Sponsor logos. Server only.
 *
 * An owner can upload a picture or ask for the logo to be fetched from the sponsor's website. Either way the picture is decoded and
 * re-made as a small WebP here (so nothing the owner or a website sends is ever served as it arrived), then kept on the shop in its own
 * metafield and served from /api/sponsor-logo/<id>. No extra Shopify permission is needed.
 */
const NS = "$app:jackobeers";
/** An error whose message is safe and clear enough to show the owner as it is. */
export class OwnerError extends Error {}
export const LOGO_PATH = /^\/api\/sponsor-logo\/[a-f0-9]{16}$/;
const MAX_IN = 4 * 1024 * 1024;
const MAX_OUT = 85_000; // keeps the stored value well inside Shopify's 128 KB limit for a JSON metafield

const mem = globalThis as unknown as { __joLogos?: Map<string, Buffer> };
const store = () => (mem.__joLogos ||= new Map<string, Buffer>());

/** Decodes any JPG, PNG or WebP (not SVG), shrinks it to fit in 480 by 240 and returns a small WebP. Throws a message fit to show the owner. */
export async function makeLogo(input: Buffer): Promise<Buffer> {
  if (input.length === 0) throw new OwnerError("That picture is empty.");
  if (input.length > MAX_IN) throw new OwnerError("That picture is over 4 MB. Please use a smaller one.");
  let meta;
  try { meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata(); } catch { throw new OwnerError("That is not a picture we can read. Use a JPG, PNG or WebP."); }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) throw new OwnerError("The logo must be a JPG, PNG or WebP picture.");
  for (const q of [82, 65, 45]) {
    const out = await sharp(input, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 480, height: 240, fit: "inside", withoutEnlargement: true }).webp({ quality: q }).toBuffer();
    if (out.length <= MAX_OUT) return out;
  }
  throw new OwnerError("That picture is too detailed to shrink. Try a simpler logo.");
}

export async function saveLogo(webp: Buffer): Promise<string> {
  const id = randomBytes(8).toString("hex");
  if (hireBackend() === "shopify") {
    const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
    const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
      `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
      { m: [{ ownerId: shop.shop.id, namespace: NS, key: `logo_${id}`, type: "json", value: JSON.stringify({ d: webp.toString("base64") }) }] },
    );
    if (r.metafieldsSet.userErrors.length) throw new Error("Shopify would not keep the logo");
  } else {
    store().set(id, webp);
  }
  return `/api/sponsor-logo/${id}`;
}

export async function readLogo(path: string): Promise<Buffer | null> {
  if (!LOGO_PATH.test(path)) return null;
  const id = path.split("/").pop() as string;
  if (hireBackend() !== "shopify") return store().get(id) ?? null;
  const hit = store().get(id);
  if (hit) return hit;
  const d = await admin<{ shop: { metafield: { value: string } | null } }>(`query($ns: String!, $k: String!) { shop { metafield(namespace: $ns, key: $k) { value } } }`, { ns: NS, k: `logo_${id}` });
  const v = d.shop.metafield?.value;
  if (!v) return null;
  try {
    const b = Buffer.from(String((JSON.parse(v) as { d?: unknown }).d || ""), "base64");
    if (!b.length) return null;
    if (store().size > 40) store().clear();
    store().set(id, b);
    return b;
  } catch { return null; }
}

/** Best effort. A logo left behind is harmless, so a failure here is only logged. */
export async function deleteLogo(path: string | undefined): Promise<void> {
  if (!path || !LOGO_PATH.test(path)) return;
  const id = path.split("/").pop() as string;
  store().delete(id);
  if (hireBackend() !== "shopify") return;
  try {
    const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
    await admin(`mutation($m: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $m) { userErrors { message } } }`, { m: [{ ownerId: shop.shop.id, namespace: NS, key: `logo_${id}` }] });
  } catch (e) { console.error("logo delete failed", e); }
}

/* ---------- fetching a logo from a sponsor's website ---------- */

function privateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return privateAddress(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb") || v.startsWith("ff");
}

/** Only ever public https web addresses. The name is looked up and every address it points at must be public. */
async function checkPublicUrl(u: URL): Promise<void> {
  if (u.protocol !== "https:" || (u.port && u.port !== "443") || u.username || u.password) throw new OwnerError("That web address cannot be used.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) || host === "localhost" || !host.includes(".")) throw new OwnerError("That web address cannot be used.");
  const addrs = await lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => privateAddress(a.address))) throw new OwnerError("That web address cannot be used.");
}

async function getBytes(start: string, max: number, accept: string): Promise<{ bytes: Buffer; type: string; url: string }> {
  let url = new URL(start);
  for (let hop = 0; hop < 4; hop++) {
    await checkPublicUrl(url);
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(6000), headers: { "User-Agent": "JackOBeersLogoFetch/1.0", Accept: accept } });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { url = new URL(res.headers.get("location") as string, url); continue; }
    if (!res.ok || !res.body) throw new OwnerError("Could not open that page.");
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > max) { await reader.cancel(); throw new OwnerError("That file is too big."); }
      chunks.push(value);
    }
    return { bytes: Buffer.concat(chunks), type: res.headers.get("content-type") || "", url: url.toString() };
  }
  throw new OwnerError("That page sent us round in circles.");
}

/** Looks on a sponsor's home page for its icon or share picture and returns the picture. Throws a message fit to show the owner. */
export async function logoFromWebsite(site: string): Promise<Buffer> {
  let page;
  try { page = await getBytes(site, 600_000, "text/html"); } catch (e) { throw e instanceof OwnerError ? e : new OwnerError("Could not open their website."); }
  const html = page.bytes.toString("utf8");
  const found: string[] = [];
  const tag = /<(link|meta)\b[^>]*>/gi;
  for (const m of html.matchAll(tag)) {
    const t = m[0];
    const attr = (n: string) => new RegExp(`\\b${n}\\s*=\\s*["']([^"']+)["']`, "i").exec(t)?.[1];
    if (m[1].toLowerCase() === "link") {
      const rel = (attr("rel") || "").toLowerCase();
      const href = attr("href");
      if (href && /apple-touch-icon/.test(rel)) found.unshift(href);
      else if (href && /\bicon\b/.test(rel) && !/\.svg(\?|$)/i.test(href)) found.push(href);
    } else {
      const prop = (attr("property") || attr("name") || "").toLowerCase();
      const c = attr("content");
      if (c && (prop === "og:image" || prop === "og:image:secure_url")) found.push(c);
    }
  }
  found.push("/apple-touch-icon.png", "/favicon.ico");
  for (const href of found.slice(0, 6)) {
    try {
      const u = new URL(href, page.url);
      const img = await getBytes(u.toString(), MAX_IN, "image/*");
      return await makeLogo(img.bytes);
    } catch { /* try the next one */ }
  }
  throw new OwnerError("Could not find a logo on that website. Upload the picture instead.");
}
