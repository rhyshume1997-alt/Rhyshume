import { NextResponse } from "next/server";
import { clientIp, guardForm, sameOrigin } from "@/lib/antispam";
import { cleanEmail } from "@/lib/sanitize";
import { admin, hireBackend } from "@/lib/hire-store";
import { newsletterWelcome } from "@/lib/emails";

/**
 * Newsletter sign-up. Protected in this order, before anything is stored or sent:
 * own pages only, small body, rate limit per visitor (5 per 10 minutes), honeypot and fill time, Cloudflare Turnstile.
 *
 * Sign-ups go into Shopify as customers who have agreed to marketing emails (tag "newsletter"), so Michael can email them from Shopify Email.
 * It needs the write_customers permission on the Shopify connection. Without the connection (local and tests) nothing is stored and the reply says so.
 */
const live = () => hireBackend() === "shopify";
const DEMO = "Thank you. (Demonstration only: nothing was sent.)";
const OK = "Thank you. You’re on the list.";

const CONSENT = { marketingState: "SUBSCRIBED", marketingOptInLevel: "SINGLE_OPT_IN" };

async function deliver(email: string): Promise<void> {
  if (!live()) return;
  const made = await admin<{ customerCreate: { customer: { id: string } | null; userErrors: { message: string }[] } }>(
    `mutation($input: CustomerInput!) { customerCreate(input: $input) { customer { id } userErrors { message } } }`,
    { input: { email, tags: ["newsletter"], emailMarketingConsent: CONSENT } },
  );
  if (made.customerCreate.customer) return;
  // Already a customer: find them and switch their marketing consent on.
  const found = await admin<{ customers: { nodes: { id: string; tags: string[] }[] } }>(
    `query($q: String!) { customers(first: 1, query: $q) { nodes { id tags } } }`,
    { q: `email:"${email.replace(/["\\]/g, "")}"` },
  );
  const c = found.customers.nodes[0];
  if (!c) throw new Error(`newsletter: ${made.customerCreate.userErrors.map((e) => e.message).join("; ")}`);
  const upd = await admin<{ customerEmailMarketingConsentUpdate: { userErrors: { message: string }[] } }>(
    `mutation($input: CustomerEmailMarketingConsentUpdateInput!) { customerEmailMarketingConsentUpdate(input: $input) { userErrors { message } } }`,
    { input: { customerId: c.id, emailMarketingConsent: CONSENT } },
  );
  if (upd.customerEmailMarketingConsentUpdate.userErrors.length) throw new Error("newsletter consent update failed");
  if (!c.tags.includes("newsletter")) {
    await admin(`mutation($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { message } } }`, { id: c.id, tags: ["newsletter"] });
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, message: "That did not work. Please reload the page and try again." }, { status: 403 });
  if (Number(req.headers.get("content-length") || 0) > 10_000) return NextResponse.json({ ok: false, message: "That did not work." }, { status: 413 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "That did not work." }, { status: 400 });
  }
  const guard = await guardForm(form, clientIp(req.headers), "newsletter", { limit: 5, windowMs: 10 * 60_000 });
  if (!guard.ok) {
    // A bot gets the normal success reply so it does not try again.
    if (guard.kind === "bot") return NextResponse.json({ ok: true, message: live() ? OK : DEMO });
    const headers: Record<string, string> = guard.kind === "rate" ? { "Retry-After": String(Math.ceil(guard.retryAfterMs / 1000)) } : {};
    return NextResponse.json({ ok: false, message: guard.message }, { status: guard.status, headers });
  }
  const email = cleanEmail(form.get("email"));
  if (!email) return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
  if (form.get("consent") !== "on") return NextResponse.json({ ok: false, message: "Please tick the box so we know you are happy to hear from us." }, { status: 400 });
  try {
    await deliver(email);
  } catch (e) {
    console.error("newsletter failed", e);
    return NextResponse.json({ ok: false, message: "Sorry, that did not work. Please try again in a bit." }, { status: 502 });
  }
  if (live()) await newsletterWelcome(email);
  return NextResponse.json({ ok: true, message: live() ? OK : DEMO });
}
