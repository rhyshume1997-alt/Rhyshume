import { DELIVERY } from "@/lib/keezer-info";

/**
 * Works out a keezer's delivery charge band from the customer's postcode, using the free public postcodes.io service (Office for National
 * Statistics data, no key). Distance is measured in a straight line from the shop (G62 8PG), because true road distance needs a paid routing
 * service; the shop confirms by road before delivery ("Delivery charges are subject to postcode confirmation"). Places that need a ferry or are
 * outside Great Britain cannot be ordered online and are quoted individually, as Michael's document asks for remote and exceptional locations.
 */
export type Quote =
  | { ok: true; band: string; miles: number; postcode: string }
  | { ok: false; reason: "invalid" | "quote" | "unavailable"; postcode?: string };

const SHOP_POSTCODE = "G62 8PG";
const API = () => process.env.POSTCODES_API || "https://api.postcodes.io";

/** Ferry-only islands and places outside Great Britain: individual quotation. */
const QUOTE_ONLY = /^(HS\d|ZE\d|KW1[5-7]|PA20|PA4[1-9]|PA6\d|PA7[0-8]|KA2[78]|TR2[1-5]|PO3\d|PO4[01]|BT\d|IM\d|GY\d|JE\d)$/i;
/** Council areas the document's "Scottish Highlands and remote mainland areas" band applies to. */
const HIGHLANDS = ["Highland", "Argyll and Bute"];

type PcInfo = { postcode: string; outcode: string; latitude: number | null; longitude: number | null; country: string; region: string | null; admin_district: string | null; admin_county: string | null };
const cache = new Map<string, { at: number; info: PcInfo | null }>();

async function lookup(pc: string): Promise<PcInfo | null | "down"> {
  const key = pc.replace(/\s+/g, "").toUpperCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 24 * 3600_000) return hit.info;
  try {
    const r = await fetch(`${API()}/postcodes/${encodeURIComponent(key)}`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (r.status === 404) { cache.set(key, { at: Date.now(), info: null }); return null; }
    if (!r.ok) return "down";
    const info = ((await r.json()) as { result: PcInfo }).result;
    cache.set(key, { at: Date.now(), info });
    return info;
  } catch {
    return "down";
  }
}

function miles(a: PcInfo, b: PcInfo): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const [la1, lo1, la2, lo2] = [a.latitude!, a.longitude!, b.latitude!, b.longitude!].map(rad);
  const h = Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** The band for a postcode, given what postcodes.io says about it and the shop. Pure, so it can be tested without the network. */
export function bandFor(c: PcInfo, shop: PcInfo): Quote {
  if (QUOTE_ONLY.test(c.outcode) || !["England", "Scotland", "Wales"].includes(c.country) || c.latitude === null || c.longitude === null) return { ok: false, reason: "quote", postcode: c.postcode };
  const m = Math.round(miles(c, shop) * 10) / 10;
  const band = m <= 10 ? "local-10" : m <= 20 ? "local-20" : m <= 30 ? "local-30"
    : c.region === "London" || c.admin_district === "Cornwall" || c.admin_county === "Cornwall" ? "london-cornwall"
    : c.country === "Scotland" && HIGHLANDS.includes(c.admin_district || "") ? "remote"
    : "uk";
  return { ok: true, band, miles: m, postcode: c.postcode };
}

export async function quote(postcode: string): Promise<Quote> {
  const pc = postcode.trim();
  if (!/^[A-Za-z]{1,2}\d[A-Za-z\d]? ?\d[A-Za-z]{2}$/.test(pc)) return { ok: false, reason: "invalid" };
  const [c, shop] = await Promise.all([lookup(pc), lookup(SHOP_POSTCODE)]);
  if (c === "down" || shop === "down" || !shop) return { ok: false, reason: "unavailable" };
  if (!c) return { ok: false, reason: "invalid" };
  return bandFor(c, shop);
}

export const bandLabel = (id: string) => DELIVERY.find((d) => d.id === id)?.label || id;
