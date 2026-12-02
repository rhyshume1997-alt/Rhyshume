import { NextResponse } from "next/server";
import { clientIp, rateLimit, sameOrigin } from "@/lib/antispam";
import { endpoint } from "@/lib/catalogue";

// Draught Club sign up. Off unless CHECKOUT_ENABLED is exactly "true" (the same switch as the shop checkout).
// The browser only says which tier. The product, variant and monthly plan all come from Shopify on the server.
const HANDLES: Record<string, string> = { regular: "draught-club-the-regular", legend: "draught-club-the-legend" };

const PRODUCT = `
query Club($handle: String!) {
  product(handle: $handle) {
    availableForSale
    variants(first: 1) { nodes { id availableForSale sellingPlanAllocations(first: 5) { nodes { sellingPlan { id name } } } } }
  }
}`;
const CART_CREATE = `
mutation CartCreate($lines: [CartLineInput!]!, $attributes: [AttributeInput!]) {
  cartCreate(input: { lines: $lines, attributes: $attributes }) {
    cart { checkoutUrl }
    userErrors { message }
  }
}`;

export async function POST(req: Request) {
  if (process.env.CHECKOUT_ENABLED !== "true") return NextResponse.json({ ok: false, reason: "off" }, { status: 503 });
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_TOKEN;
  if (!domain || !token) return NextResponse.json({ ok: false, reason: "off" }, { status: 503 });
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, reason: "origin" }, { status: 403 });
  if (!(req.headers.get("content-type") || "").includes("application/json")) return NextResponse.json({ ok: false, reason: "bad" }, { status: 415 });
  if (Number(req.headers.get("content-length") || 0) > 2_000) return NextResponse.json({ ok: false, reason: "bad" }, { status: 413 });
  const limit = rateLimit(`join:${clientIp(req.headers)}`, 6, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "slow" }, { status: 429 });

  let body: { tier?: string; ageConfirmed?: boolean };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, reason: "bad" }, { status: 400 }); }
  const handle = HANDLES[String(body.tier)];
  if (!handle) return NextResponse.json({ ok: false, reason: "bad" }, { status: 400 });
  if (body.ageConfirmed !== true) return NextResponse.json({ ok: false, reason: "age" }, { status: 400 });

  const headers = { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token };
  const pr = await fetch(endpoint(domain), { method: "POST", headers, body: JSON.stringify({ query: PRODUCT, variables: { handle } }), cache: "no-store" });
  const pj: { data?: { product?: { availableForSale: boolean; variants: { nodes: { id: string; availableForSale: boolean; sellingPlanAllocations: { nodes: { sellingPlan: { id: string } }[] } }[] } } | null } } = await pr.json();
  const v = pj.data?.product?.variants.nodes[0];
  if (!pr.ok || !pj.data?.product || !v || !v.availableForSale) return NextResponse.json({ ok: false, reason: "unavailable" }, { status: 409 });
  const plan = v.sellingPlanAllocations.nodes[0]?.sellingPlan.id;
  if (!plan) return NextResponse.json({ ok: false, reason: "plan" }, { status: 409 });

  const attributes = [
    { key: "age_declaration", value: `Customer declared online on ${new Date().toISOString().slice(0, 10)} that they are 18 or over. Declaration only, not verified.` },
    { key: "membership", value: `Draught Club ${body.tier}` },
  ];
  const res = await fetch(endpoint(domain), { method: "POST", headers, body: JSON.stringify({ query: CART_CREATE, variables: { lines: [{ merchandiseId: v.id, quantity: 1, sellingPlanId: plan }], attributes } }), cache: "no-store" });
  const json: { data?: { cartCreate?: { cart?: { checkoutUrl?: string } } } } = await res.json();
  const url = json.data?.cartCreate?.cart?.checkoutUrl;
  if (!res.ok || !url || !/^https:\/\//i.test(url)) return NextResponse.json({ ok: false, reason: "shopify" }, { status: 502 });
  return NextResponse.json({ ok: true, url });
}
