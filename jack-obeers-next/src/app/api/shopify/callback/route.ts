import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

export const dynamic = "force-dynamic";

/* One-off setup: Shopify sends the admin back here with a code. We swap it for the
   store's Admin token and show it ONCE so it can be pasted into Vercel as SHOPIFY_ADMIN_TOKEN.
   Only runs while SHOPIFY_CONNECT_ENABLED=1. The token is never logged or stored here. */
export async function GET(req: Request) {
  if (process.env.SHOPIFY_CONNECT_ENABLED !== "1") return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const q = url.searchParams;
  const secret = process.env.SHOPIFY_CLIENT_SECRET || "";
  const clientId = process.env.SHOPIFY_CLIENT_ID || "";
  const shop = q.get("shop") || "";
  const code = q.get("code") || "";
  const hmac = q.get("hmac") || "";
  const state = q.get("state") || "";
  const cookieState = /(?:^|;\s*)jo_shopify_state=([a-f0-9]+)/.exec(req.headers.get("cookie") || "")?.[1];

  const message = [...q.entries()].filter(([k]) => k !== "hmac").sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}=${v}`).join("&");
  const expected = createHmac("sha256", secret).update(message).digest("hex");
  const okHmac = hmac.length === expected.length && timingSafeEqual(Buffer.from(hmac), Buffer.from(expected));
  const okShop = /^[a-z0-9-]+\.myshopify\.com$/.test(shop) && shop === (process.env.SHOPIFY_ADMIN_DOMAIN || process.env.SHOPIFY_STORE_DOMAIN);
  if (!okHmac || !okShop || !cookieState || cookieState !== state || !code) return new NextResponse("Could not verify this request. Start again from /api/shopify/connect", { status: 400 });

  const r = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: secret, code }),
    cache: "no-store",
  });
  if (!r.ok) return new NextResponse(`Shopify said ${r.status}: ${(await r.text()).slice(0, 200)}`, { status: 502 });
  const j = (await r.json()) as { access_token?: string; scope?: string };
  if (!j.access_token) return new NextResponse("Shopify gave no token", { status: 502 });
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<!doctype html><meta name="robots" content="noindex"><body style="font-family:system-ui;max-width:42rem;margin:3rem auto;padding:0 1rem">
<h1>Connected</h1><p>Copy this into Vercel as <b>SHOPIFY_ADMIN_TOKEN</b> (Sensitive, Preview only). It is shown once.</p>
<input id="t" readonly value="${esc(j.access_token)}" style="width:100%;padding:.6rem;font-family:monospace" onclick="this.select()">
<p><button onclick="navigator.clipboard.writeText(document.getElementById('t').value)" style="padding:.6rem 1rem">Copy</button></p>
<p>Scopes: ${esc(j.scope || "")}</p></body>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
