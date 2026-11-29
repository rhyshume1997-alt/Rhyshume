import { NextResponse } from "next/server";
import { randomBytes } from "crypto";

export const dynamic = "force-dynamic";

/* One-off setup: sends the store admin to Shopify to approve this app.
   Only runs while SHOPIFY_CONNECT_ENABLED=1 is set in Vercel; remove it afterwards. */
export async function GET(req: Request) {
  if (process.env.SHOPIFY_CONNECT_ENABLED !== "1") return new NextResponse("Not found", { status: 404 });
  const shop = process.env.SHOPIFY_ADMIN_DOMAIN || process.env.SHOPIFY_STORE_DOMAIN;
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  if (!shop || !clientId) return new NextResponse("Missing shop or client id", { status: 500 });
  const origin = new URL(req.url).origin;
  const state = randomBytes(16).toString("hex");
  const url = new URL(`https://${shop}/admin/oauth/authorize`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("scope", "read_products,write_products,read_draft_orders,write_draft_orders,read_publications,write_publications");
  url.searchParams.set("redirect_uri", `${origin}/api/shopify/callback`);
  url.searchParams.set("state", state);
  const res = NextResponse.redirect(url.toString());
  res.cookies.set("jo_shopify_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/api/shopify" });
  return res;
}
