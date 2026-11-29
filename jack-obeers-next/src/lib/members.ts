import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Draught Club members. Server only.
 *
 * Real accounts live in Shopify (see member-store.ts): the owners add a member, hand over a one-time code, and the member picks their own
 * password. MEMBERS_DEMO=true also lets you preview the pages as a Regular or a Legend on the test site. Never set it on the live site.
 */

import type { Tier } from "@/lib/categories";
import { currentTier } from "@/lib/member-store";
export type { Tier };
export type Member = { name: string; tier: Tier; demo: boolean; id?: string };

const COOKIE = "jo_member";
const secret = () => (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32 ? process.env.SESSION_SECRET : null);
const sign = (b: string) => createHmac("sha256", secret() || "").update(b).digest("base64url");

export const demoOn = () => process.env.MEMBERS_DEMO === "true" && !!secret();

export async function startDemo(tier: Tier): Promise<void> {
  if (!demoOn()) return;
  const body = Buffer.from(JSON.stringify({ t: tier, e: Date.now() + 3600_000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 3600 });
}

export async function endMember(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** Starts a real member session (30 days). The tier is checked against Shopify again on every read, so removing a member takes effect fast. */
export async function startMember(m: { id: string; name: string; tier: Tier }): Promise<void> {
  if (!secret()) return;
  const body = Buffer.from(JSON.stringify({ c: m.id, n: m.name.slice(0, 80), t: m.tier, e: Date.now() + 30 * 86400_000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 86400 });
}

export async function getMember(): Promise<Member | null> {
  if (!secret()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    if (p.e < Date.now() || (p.t !== "regular" && p.t !== "legend")) return null;
    if (typeof p.c === "string" && p.c.startsWith("gid://shopify/Customer/")) {
      const tier = await currentTier(p.c);
      return tier ? { id: p.c, name: String(p.n || "Member"), tier, demo: false } : null;
    }
    if (!demoOn()) return null;
    return { name: "Demo member", tier: p.t, demo: true };
  } catch {
    return null;
  }
}
