import { parsePicks } from "@/lib/hamper-picks";
import { PLAN_CHOICES, choiceFromPicks, extrasFor } from "@/lib/keezer-info";
import { quote } from "@/lib/keezer-quote";
import { notifyOwners } from "@/lib/notify";
import { NextResponse } from "next/server";
import { clientIp, rateLimit, sameOrigin } from "@/lib/antispam";
import { endpoint, forBasket, getCatalogue, memberProductsFor } from "@/lib/catalogue";
import { getMember } from "@/lib/members";
import { pickVariant } from "@/lib/variants";
import { HAMPER_WRAP_HANDLE, MAX_PER_LINE, MIN_ORDER_GBP, hasNoMinTag, needsAgeCheck } from "@/lib/limits";

// Checkout is OFF unless CHECKOUT_ENABLED is exactly "true" in Vercel.
// Do not turn it on until the licence and age-check for selling alcohol are confirmed.

const CART_CREATE = `
mutation CartCreate($lines: [CartLineInput!]!, $attributes: [AttributeInput!], $discountCodes: [String!], $giftCardCodes: [String!]) {
  cartCreate(input: { lines: $lines, attributes: $attributes, discountCodes: $discountCodes, giftCardCodes: $giftCardCodes }) {
    cart { checkoutUrl }
    userErrors { message }
  }
}`;

/**
 * What is saved on the Shopify cart (and so the order) about age. NO date of birth: the check only needs to know "18 or over", and a typed
 * date adds nothing to the photo ID that staff look at in person. This is a record that a declaration was made, not proof of age, and it
 * does not by itself satisfy any licensing requirement (that is for the shop's licence holder to decide).
 */
function ageAttributes(now: Date): { key: string; value: string }[] {
  return [
    { key: "age_declaration", value: `Customer declared online on ${now.toISOString().slice(0, 10)} that they are 18 or over. Declaration only, not verified.` },
    { key: "id_check", value: "Photo ID required at collection or delivery. 18+ only." },
  ];
}

export async function POST(req: Request) {
  if (process.env.CHECKOUT_ENABLED !== "true") {
    return NextResponse.json({ ok: false, reason: "off" }, { status: 503 });
  }
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_TOKEN;
  if (!domain || !token) return NextResponse.json({ ok: false, reason: "off" }, { status: 503 });

  // Anti-spam: only this site's own pages, only small JSON, and a limit per visitor so nobody can fill Shopify with carts.
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, reason: "origin" }, { status: 403 });
  if (!(req.headers.get("content-type") || "").includes("application/json")) return NextResponse.json({ ok: false, reason: "bad" }, { status: 415 });
  if (Number(req.headers.get("content-length") || 0) > 20_000) return NextResponse.json({ ok: false, reason: "bad" }, { status: 413 });
  const limit = rateLimit(`checkout:${clientIp(req.headers)}`, 8, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "slow" }, { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } });

  let body: { lines?: { h?: string; q?: number; v?: string; n?: string }[]; dob?: string; ageConfirmed?: boolean; when?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad" }, { status: 400 });
  }

  // Age declaration is checked on the server too. Photo ID is still checked at collection or delivery.
  // The date must be exactly YYYY-MM-DD, a real calendar day, and a believable age (18 to 120). It is used here, once, to work out whether
  // the customer is 18 or over, and then dropped: it is never saved on the Shopify cart or order, never logged and never stored anywhere.
  const dobText = typeof body.dob === "string" ? body.dob : "";
  const dob = new Date(`${dobText}T00:00:00Z`);
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(dobText) && !Number.isNaN(dob.getTime()) && dob.toISOString().slice(0, 10) === dobText;
  const now = new Date();
  let age = cleanDate ? now.getUTCFullYear() - dob.getUTCFullYear() : -1;
  if (age >= 0 && (now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate()))) age--;
  const ageOk = body.ageConfirmed === true && age >= 18 && age <= 120;

  const catalogue = await getCatalogue();
  if (!catalogue.live) return NextResponse.json({ ok: false, reason: "off" }, { status: 503 });

  // Prices and variants always come from Shopify, never from the browser. Nothing is quietly dropped or cut: a basket this route
  // cannot sell exactly as it stands is refused with a reason, so the customer is never checked out with something different.
  // Public products, plus the members-only products THIS signed-in member's tier allows. The member is read from the signed cookie on the
  // server, never from anything the browser says, so a members-only handle sent by anyone else is simply "unavailable".
  const member = (body.lines || []).length ? await getMember() : null;
  const pool = [...forBasket(catalogue.all), ...memberProductsFor(catalogue.members, member ? member.tier : null)];
  const lines: { merchandiseId: string; quantity: number; attributes?: { key: string; value: string }[] }[] = [];
  const perVariant = new Map<string, number>();
  let subtotal = 0;
  let allHampers = true;
  let realHamper = false;
  const summary: string[] = []; // what is in the basket, for the email to the shop
  let physical = false;
  let keezer = false; // a keezer deposit: delivered in some weeks, so no collection day, but the shop is told // something the shop hands over or delivers, so the shop needs to know the day
  let restricted = false;
  const kzPicks: [string, string][][] = []; // the choices on each keezer line
  const kzExtras: string[] = []; // the extras in the basket, by variant name
  if ((body.lines || []).length > 50) return NextResponse.json({ ok: false, reason: "quantity" }, { status: 400 });
  const wanted = body.lines || [];
  for (const l of wanted) {
    const q = Number(l.q);
    if (!Number.isInteger(q) || q < 1 || q > MAX_PER_LINE) return NextResponse.json({ ok: false, reason: "quantity" }, { status: 400 });
    const p = pool.find((x) => x.handle === l.h);
    if (p && ["beer", "cider", "wine", "deli", "hampers", "art", "merch"].includes(p.category)) physical = true;
    if (p && (p.category === "keezers" || p.category === "keezer-extras")) keezer = true;
    // The size comes from the basket line when it names one of this product's online sizes that is on sale, otherwise the default.
    // A line that names a size we do not offer (or that is sold out) is refused, never swapped for another size.
    const named = typeof l.v === "string" && l.v ? l.v : null;
    const picked = p ? pickVariant(p.variants, named) : undefined;
    if (!p || !picked || !picked.available || (named && picked.id !== named)) return NextResponse.json({ ok: false, reason: "unavailable" }, { status: 409 });
    // The same product and size in two lines still counts as one: the cap applies to the total.
    const total = (perVariant.get(picked.id) || 0) + q;
    if (total > MAX_PER_LINE) return NextResponse.json({ ok: false, reason: "quantity" }, { status: 400 });
    perVariant.set(picked.id, total);
    // A hamper's choices (which beers, which flavour, a note) travel with the line as Shopify line item properties. Only hampers may carry them,
    // and a line whose choices are not in the expected shape is refused rather than sent without them.
    let attributes: { key: string; value: string }[] | undefined;
    if (l.n !== undefined && l.n !== "") {
      const pairs = p.category === "hampers" || p.category === "keezers" ? parsePicks(l.n) : null;
      if (!pairs) return NextResponse.json({ ok: false, reason: "picks" }, { status: 400 });
      if (pairs.length) attributes = pairs.map(([key, value]) => ({ key, value }));
    }
    if (p.category === "keezers") { if (q !== 1) return NextResponse.json({ ok: false, reason: "keezer" }, { status: 400 }); kzPicks.push(attributes ? attributes.map((a) => [a.key, a.value] as [string, string]) : []); }
    if (p.category === "keezer-extras") { for (let i = 0; i < q; i++) kzExtras.push(picked.title); }
    lines.push(attributes ? { merchandiseId: picked.id, quantity: q, attributes } : { merchandiseId: picked.id, quantity: q });
    subtotal += picked.price * q;
    summary.push(`${q} x ${p.title}${attributes ? ` (${attributes.map((a) => `${a.key}: ${a.value}`).join("; ")})` : ""}`);
    if (needsAgeCheck(p.category, p.handle, p.tags)) restricted = true;
    // Hampers, and anything Michael tags "no-minimum" in Shopify, do not need the £35 minimum (see src/lib/limits.ts).
    if (hasNoMinTag(p.tags) || p.category === "vouchers") realHamper = true; // gift vouchers are emailed, so they are not held to the minimum
    else if (p.category !== "hampers") allHampers = false;
    else if (p.handle !== HAMPER_WRAP_HANDLE) realHamper = true;
  }
  if (!lines.length) return NextResponse.json({ ok: false, reason: "empty" }, { status: 400 });
  // A keezer order is one keezer with exactly the extras its choices need (delivery band, installation, plan), and the delivery band must be
  // the one the postcode gives (see src/lib/keezer-quote.ts). Extras never go through on their own.
  if (kzPicks.length > 1 || (kzExtras.length && !kzPicks.length)) return NextResponse.json({ ok: false, reason: "keezer" }, { status: 400 });
  if (kzPicks.length) {
    const c = choiceFromPicks(kzPicks[0]);
    const plan = PLAN_CHOICES.find((x) => x.id === c.plan);
    if (!c.postcode || !c.delivery || !plan) return NextResponse.json({ ok: false, reason: "keezer" }, { status: 400 });
    const need = extrasFor(c).sort().join("|");
    if (need !== [...kzExtras].sort().join("|")) return NextResponse.json({ ok: false, reason: "keezer" }, { status: 400 });
    if (c.delivery !== "collect" || plan.premium) {
      const qr = await quote(c.postcode);
      const local = qr.ok && qr.band.startsWith("local-");
      if (c.delivery !== "collect") {
        if (qr.ok && qr.band !== c.delivery) return NextResponse.json({ ok: false, reason: "keezerBand" }, { status: 400 });
        if (!qr.ok && qr.reason !== "unavailable") return NextResponse.json({ ok: false, reason: "keezerBand" }, { status: 400 });
      }
      if (plan.premium && qr.ok && !local) return NextResponse.json({ ok: false, reason: "keezerBand" }, { status: 400 });
    }
  }
  // The age check only applies when something in the basket is age restricted (food, art and merch need none).
  if (restricted && !ageOk) return NextResponse.json({ ok: false, reason: "age" }, { status: 400 });

  // Anything collected or delivered is ordered for a day, and the shop needs to see which. It goes on the cart as a note the shop reads on the order in Shopify.
  const when = typeof body.when === "string" ? body.when.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
  if (physical && when.length < 3) return NextResponse.json({ ok: false, reason: "when" }, { status: 400 });
  const whenAttributes = physical ? [{ key: "Collection or delivery day (customer's request)", value: when }] : [];

  // A gift card or discount code typed in the basket. Shopify checks it; this only makes sure it is plain text. A Shopify gift card code is 16 letters
  // and numbers (often shown in groups of four), so that shape goes in as a gift card; anything else goes in as a discount code.
  const codeRaw = typeof body.code === "string" ? body.code.trim() : "";
  if (codeRaw && !/^[A-Za-z0-9 _-]{3,40}$/.test(codeRaw)) return NextResponse.json({ ok: false, reason: "code" }, { status: 400 });
  const compact = codeRaw.replace(/[\s-]/g, "");
  const giftCardCodes = /^[A-Za-z0-9]{16}$/.test(compact) ? [compact] : [];
  const discountCodes = codeRaw && !giftCardCodes.length ? [codeRaw] : [];

  // A basket of hampers is not held to the minimum, because hampers are collected for free (see src/lib/limits.ts).
  if (subtotal < MIN_ORDER_GBP && !(allHampers && realHamper)) return NextResponse.json({ ok: false, reason: "min" }, { status: 400 });

  const attributes = [...(restricted ? ageAttributes(now) : []), ...whenAttributes];
  const make = async (withCodes: boolean) => {
    const r = await fetch(endpoint(domain), {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
      body: JSON.stringify({ query: CART_CREATE, variables: { lines, attributes, ...(withCodes ? { discountCodes, giftCardCodes } : {}) } }),
      cache: "no-store",
    });
    const j: { data?: { cartCreate?: { cart?: { checkoutUrl?: string }; userErrors?: unknown[] } } } = await r.json().catch(() => ({}));
    return { ok: r.ok, url: j.data?.cartCreate?.cart?.checkoutUrl };
  };
  const hasCode = discountCodes.length > 0 || giftCardCodes.length > 0;
  let made = await make(hasCode);
  // If Shopify will not take the code on the cart, the customer still goes through to pay, and can type it on Shopify's payment page.
  let codeLater = false;
  if (hasCode && (!made.ok || !made.url)) { made = await make(false); codeLater = true; }
  const res = { ok: made.ok };
  const url = made.url;
  if (!res.ok || !url || !/^https:\/\//i.test(url)) return NextResponse.json({ ok: false, reason: "shopify" }, { status: 502 });
  // Tell the shop straight away, by email, that a customer is on their way to pay, with what they want and the day. It is NOT a paid order: the paid
  // order, with the customer's name and phone, is in Shopify under Orders. Best effort and quick, so it never holds up or breaks a checkout.
  if (physical || keezer) {
    try {
      await Promise.race([
        notifyOwners(
          `Basket sent to payment${when ? `: ${when}` : keezer ? ": keezer deposit" : ""}`,
          ["A customer has been sent to Shopify to pay. This is NOT a paid order yet.", "", ...(when ? [`Wanted: ${when}`, ""] : []), ...summary, "", `Basket total: £${subtotal.toFixed(2)}`, "", "The paid order, with their name and phone, will be in Shopify under Orders. If it never shows there, they did not finish paying."].join("\n"),
        ),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    } catch (e) { console.error("shop email failed", e); }
  }
  return NextResponse.json({ ok: true, url, ...(codeLater ? { codeLater: true } : {}) });
}
