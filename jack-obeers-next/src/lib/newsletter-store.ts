import { createHmac, timingSafeEqual } from "node:crypto";
import { admin, hireBackend } from "@/lib/hire-store";

/** Newsletter subscribers live in Shopify as customers who agreed to marketing emails (tag "newsletter"). Server only. */
export type Subscriber = { id: string; email: string };

export const newsletterLive = () => hireBackend() === "shopify";

export async function listSubscribers(): Promise<Subscriber[]> {
  if (!newsletterLive()) return [];
  const out: Subscriber[] = [];
  let after: string | null = null;
  for (let i = 0; i < 8; i++) {
    const d: { customers: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { id: string; email: string | null; emailMarketingConsent: { marketingState: string } | null }[] } } = await admin(
      `query($after: String) { customers(first: 250, after: $after, query: "tag:newsletter") { pageInfo { hasNextPage endCursor } nodes { id email emailMarketingConsent { marketingState } } } }`,
      { after },
    );
    for (const c of d.customers.nodes) if (c.email && c.emailMarketingConsent?.marketingState === "SUBSCRIBED") out.push({ id: c.id, email: c.email });
    if (!d.customers.pageInfo.hasNextPage) break;
    after = d.customers.pageInfo.endCursor;
  }
  return out;
}

function sign(email: string): string {
  return createHmac("sha256", process.env.SESSION_SECRET || "").update(`unsub:${email.toLowerCase()}`).digest("base64url");
}
export function unsubscribeLink(email: string): string {
  const base = process.env.SITE_URL || "https://jackobeers.com";
  return `${base}/unsubscribe?e=${encodeURIComponent(email)}&t=${sign(email)}`;
}
export function validUnsubscribe(email: string, token: string): boolean {
  if (!process.env.SESSION_SECRET) return false;
  const a = Buffer.from(sign(email)), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function unsubscribe(email: string): Promise<void> {
  const f = await admin<{ customers: { nodes: { id: string }[] } }>(
    `query($q: String!) { customers(first: 1, query: $q) { nodes { id } } }`,
    { q: `email:"${email.replace(/["\\]/g, "")}"` },
  );
  const c = f.customers.nodes[0];
  if (!c) return;
  await admin(
    `mutation($input: CustomerEmailMarketingConsentUpdateInput!) { customerEmailMarketingConsentUpdate(input: $input) { userErrors { message } } }`,
    { input: { customerId: c.id, emailMarketingConsent: { marketingState: "UNSUBSCRIBED", marketingOptInLevel: "SINGLE_OPT_IN" } } },
  );
}
