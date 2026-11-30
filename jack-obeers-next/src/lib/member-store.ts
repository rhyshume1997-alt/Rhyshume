import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { admin } from "@/lib/hire-store";
import { hireBackend } from "@/lib/hire-store";
import type { Tier } from "@/lib/categories";
import { OFFERS, audienceOf, type Offer } from "@/lib/offers";

/**
 * Draught Club members, kept in Shopify so Michael and Tanya never need a second system.
 * A member is a Shopify customer tagged "member" and "member:regular" or "member:legend". Their password hash and sign-up code live in an
 * app-owned customer metafield, which only this website can read. Offers are one JSON metafield on the shop.
 * Server only.
 */

export const membersLive = (): boolean => hireBackend() === "shopify";

const NS = "$app";
const hash = (secret: string, salt: string) => scryptSync(secret, Buffer.from(salt, "hex"), 64).toString("hex");
function makeHash(secret: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: hash(secret, salt) };
}
function same(secret: string, h: { salt: string; hash: string }): boolean {
  const a = Buffer.from(hash(secret, h.salt), "hex");
  const b = Buffer.from(h.hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

type Secret = { pw?: { salt: string; hash: string }; claim?: { salt: string; hash: string; exp: number } };
export type MemberRow = { id: string; name: string; email: string; tier: Tier; claimed: boolean };
type Node = { id: string; firstName: string | null; lastName: string | null; email: string | null; tags: string[]; metafield: { value: string } | null };

const FIELDS = `id firstName lastName email tags metafield(namespace: "${NS}", key: "member") { value }`;
const tierOf = (tags: string[]): Tier | null => {
  let best: Tier | null = null;
  for (const t of tags) {
    const m = /^member:(regular|legend)$/i.exec(t.trim());
    if (m) { const x = m[1].toLowerCase() as Tier; if (!best || x === "regular") best = x; }
  }
  return best;
};
const secretOf = (n: Node): Secret => { try { return n.metafield ? (JSON.parse(n.metafield.value) as Secret) : {}; } catch { return {}; } };
const nameOf = (n: Node) => [n.firstName, n.lastName].filter(Boolean).join(" ") || (n.email || "Member");

/** An easy to read code with no look-alike letters, like K7QM-4XWD. */
export function newCode(): string {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const b = randomBytes(8);
  let s = "";
  for (let i = 0; i < 8; i++) s += A[b[i] % A.length];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

async function byEmail(email: string): Promise<Node | null> {
  const d = await admin<{ customers: { nodes: Node[] } }>(
    `query($q: String!) { customers(first: 1, query: $q) { nodes { ${FIELDS} } } }`,
    { q: `email:"${email.replace(/"/g, "")}"` },
  );
  return d.customers.nodes[0] || null;
}
async function byId(id: string): Promise<Node | null> {
  const d = await admin<{ customer: Node | null }>(`query($id: ID!) { customer(id: $id) { ${FIELDS} } }`, { id });
  return d.customer;
}
async function saveSecret(id: string, s: Secret): Promise<void> {
  const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
    `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
    { m: [{ ownerId: id, namespace: NS, key: "member", type: "json", value: JSON.stringify(s) }] },
  );
  if (r.metafieldsSet.userErrors.length) throw new Error(r.metafieldsSet.userErrors.map((e) => e.message).join("; "));
}
async function setTags(id: string, tier: Tier | null): Promise<void> {
  const all = ["member", "member:regular", "member:legend"];
  const keep = tier ? ["member", `member:${tier}`] : [];
  const drop = all.filter((t) => !keep.includes(t));
  if (keep.length) await admin(`mutation($id: ID!, $t: [String!]!) { tagsAdd(id: $id, tags: $t) { userErrors { message } } }`, { id, t: keep });
  if (drop.length) await admin(`mutation($id: ID!, $t: [String!]!) { tagsRemove(id: $id, tags: $t) { userErrors { message } } }`, { id, t: drop });
}

/** Adds a member (or turns an existing customer into one) and returns a one-time sign-up code to hand over. */
export async function createMember(input: { name: string; email: string; tier: Tier }): Promise<{ id: string; code: string }> {
  let node = await byEmail(input.email);
  if (!node) {
    const [first, ...rest] = input.name.split(/\s+/);
    const made = await admin<{ customerCreate: { customer: { id: string } | null; userErrors: { message: string }[] } }>(
      `mutation($input: CustomerInput!) { customerCreate(input: $input) { customer { id } userErrors { message } } }`,
      { input: { email: input.email, firstName: first, lastName: rest.join(" ") || undefined } },
    );
    if (!made.customerCreate.customer) throw new Error(made.customerCreate.userErrors.map((e) => e.message).join("; ") || "no customer");
    node = { id: made.customerCreate.customer.id, firstName: first, lastName: rest.join(" ") || null, email: input.email, tags: [], metafield: null };
  }
  await setTags(node.id, input.tier);
  const code = newCode();
  const h = makeHash(normCode(code));
  await saveSecret(node.id, { claim: { ...h, exp: Date.now() + 14 * 86400_000 } });
  return { id: node.id, code };
}

export async function newClaimCode(id: string): Promise<string> {
  const n = await byId(id);
  if (!n || !tierOf(n.tags)) throw new Error("not a member");
  const code = newCode();
  const h = makeHash(normCode(code));
  await saveSecret(id, { claim: { ...h, exp: Date.now() + 14 * 86400_000 } }); // clears the old password, so a lost one is reset
  return code;
}

export async function listMembers(): Promise<MemberRow[]> {
  const out: MemberRow[] = [];
  let after: string | null = null;
  for (let i = 0; i < 5; i++) {
    const d: { customers: { nodes: Node[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } = await admin(
      `query($after: String) { customers(first: 100, after: $after, query: "tag:member") { nodes { ${FIELDS} } pageInfo { hasNextPage endCursor } } }`,
      { after },
    );
    for (const n of d.customers.nodes) {
      const tier = tierOf(n.tags);
      if (tier) out.push({ id: n.id, name: nameOf(n), email: n.email || "", tier, claimed: !!secretOf(n).pw });
    }
    if (!d.customers.pageInfo.hasNextPage) break;
    after = d.customers.pageInfo.endCursor;
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function setMemberTier(id: string, tier: Tier): Promise<void> { await setTags(id, tier); }
export async function removeMember(id: string): Promise<void> { await setTags(id, null); await saveSecret(id, {}); }

export type SignedIn = { id: string; name: string; tier: Tier };

/** First sign-in: the email, the code the shop gave them, and the password they choose. */
export async function claimMember(email: string, code: string, password: string): Promise<SignedIn | null> {
  const n = await byEmail(email);
  const tier = n && tierOf(n.tags);
  const s = n ? secretOf(n) : {};
  if (!n || !tier || !s.claim || s.claim.exp < Date.now() || !same(normCode(code), s.claim)) return null;
  await saveSecret(n.id, { pw: makeHash(password) });
  return { id: n.id, name: nameOf(n), tier };
}

export async function checkMemberLogin(email: string, password: string): Promise<SignedIn | null> {
  const n = await byEmail(email);
  const tier = n && tierOf(n.tags);
  const s = n ? secretOf(n) : {};
  if (!n || !tier || !s.pw || !same(password, s.pw)) return null;
  return { id: n.id, name: nameOf(n), tier };
}

/** The member's tier right now, so removing or changing a member takes effect within a minute. Null if they are no longer a member. */
const seen = new Map<string, { tier: Tier | null; until: number }>();
export async function currentTier(id: string): Promise<Tier | null> {
  const hit = seen.get(id);
  if (hit && hit.until > Date.now()) return hit.tier;
  let tier: Tier | null = null;
  try { const n = await byId(id); tier = n ? tierOf(n.tags) : null; } catch { return hit ? hit.tier : null; }
  seen.set(id, { tier, until: Date.now() + 60_000 });
  return tier;
}

/* ---------------- offers ---------------- */

export type LiveOffer = Offer & { id: string; on: boolean };
const defaults = (): LiveOffer[] => OFFERS.map((o, i) => ({ ...o, id: `d${i + 1}`, on: true, for: audienceOf(o) }));

export async function getOffers(): Promise<LiveOffer[]> {
  if (!membersLive()) return defaults();
  try {
    const d = await admin<{ shop: { metafield: { value: string } | null } }>(`{ shop { metafield(namespace: "${NS}", key: "offers") { value } } }`, {});
    if (!d.shop.metafield) return defaults();
    const list = JSON.parse(d.shop.metafield.value) as LiveOffer[];
    return Array.isArray(list) ? list.filter((o) => o && typeof o.title === "string" && typeof o.text === "string").map((o) => ({ ...o, how: typeof o.how === "string" ? o.how : "", on: o.on !== false, for: audienceOf(o) })) : defaults();
  } catch { return defaults(); }
}

export async function saveOffers(list: LiveOffer[]): Promise<void> {
  const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
  const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
    `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
    { m: [{ ownerId: shop.shop.id, namespace: NS, key: "offers", type: "json", value: JSON.stringify(list.slice(0, 40)) }] },
  );
  if (r.metafieldsSet.userErrors.length) throw new Error(r.metafieldsSet.userErrors.map((e) => e.message).join("; "));
}
