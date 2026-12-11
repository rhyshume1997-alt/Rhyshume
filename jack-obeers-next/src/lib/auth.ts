import { cookies } from "next/headers";
import { storedHashes, saveHash } from "@/lib/owner-store";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Owner sign-in for Michael and Tanya. Server only.
 *
 * - Passwords are never stored. OWNER_USERS holds scrypt hashes, written as name:salt:hash and separated by ;
 *   Make one with: node scripts/hash-password.mjs michael   (it asks for the password on your own screen)
 *   OWNER_USERS_EXTRA takes the same format, for adding a person (such as the developer) without touching the owners' entries.
 * - A session is a signed cookie (HMAC with SESSION_SECRET, at least 32 characters) that lasts 8 hours.
 * - OWNER_DEMO=true allows a demo user (demo / demo-preview) so the pages can be tried before real logins exist.
 *   Never set it on the live site.
 * Every page and every action must call getOwner() itself. Hiding a button is not security.
 */

const COOKIE = "jo_owner";
const MAX_AGE = 60 * 60 * 8;

export type Owner = { name: string; demo: boolean };

function secret(): string | null {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

function users(): Record<string, { salt: string; hash: string }> {
  const out: Record<string, { salt: string; hash: string }> = {};
  for (const part of `${process.env.OWNER_USERS || ""};${process.env.OWNER_USERS_EXTRA || ""}`.split(";")) {
    const [name, salt, hash] = part.trim().split(":");
    if (name && salt && hash) out[name.toLowerCase()] = { salt, hash };
  }
  return out;
}

export function authStatus(): { ready: boolean; demo: boolean } {
  const demo = process.env.OWNER_DEMO === "true";
  const real = Object.keys(users()).length > 0;
  return { ready: !!secret() && (real || demo), demo };
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): { salt: string; hash: string } {
  return { salt, hash: scryptSync(password, Buffer.from(salt, "hex"), 64).toString("hex") };
}

/** True once this person has chosen their own password (the starter one in OWNER_USERS is only for the first sign-in). */
export async function hasOwnPassword(name: string): Promise<boolean> {
  return !!(await storedHashes())[name.toLowerCase()];
}

export async function setOwnPassword(name: string, password: string): Promise<void> {
  await saveHash(name, hashPassword(password));
}

/** True when this name has a login (a saved one or a starter one). Used only to say, in the log, whether a refused sign-in named a real person. */
export async function ownerExists(nameRaw: string): Promise<boolean> {
  const name = nameRaw.trim().toLowerCase();
  return !!name && !!((await storedHashes())[name] || users()[name]);
}

export async function checkLogin(nameRaw: string, password: string): Promise<Owner | null> {
  const name = nameRaw.trim().toLowerCase();
  if (!name || !password || password.length > 200) return null;
  const u = (await storedHashes())[name] || users()[name];
  // always do one hash so a wrong name and a wrong password take about the same time
  const probe = hashPassword(password, u ? u.salt : "00".repeat(16)).hash;
  if (u && probe.length === u.hash.length && timingSafeEqual(Buffer.from(probe), Buffer.from(u.hash))) return { name, demo: false };
  if (process.env.OWNER_DEMO === "true" && name === "demo" && password === "demo-preview") return { name: "demo", demo: true };
  return null;
}

function sign(body: string): string {
  return createHmac("sha256", secret() || "").update(body).digest("base64url");
}

export async function startSession(owner: Owner): Promise<void> {
  if (!secret()) throw new Error("SESSION_SECRET is not set");
  const body = Buffer.from(JSON.stringify({ n: owner.name, d: owner.demo, e: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function getOwner(): Promise<Owner | null> {
  if (!secret()) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    if (typeof p.e !== "number" || p.e < Date.now() || typeof p.n !== "string") return null;
    return { name: p.n, demo: !!p.d };
  } catch {
    return null;
  }
}

/**
 * Password reset by email. A link holds a signed token: name, expiry (30 minutes) and the first 12 characters of the
 * current password hash, so the link stops working the moment the password changes (one use only).
 * Needs OWNER_EMAILS ("michael:a@x.com;tanya:b@y.com") and the mail switches in notify.ts. Without them nothing is sent.
 */
export function ownerEmail(nameRaw: string): string | null {
  const name = nameRaw.trim().toLowerCase();
  for (const part of (process.env.OWNER_EMAILS || "").split(";")) {
    const i = part.indexOf(":");
    if (i > 0 && part.slice(0, i).trim().toLowerCase() === name) {
      const e = part.slice(i + 1).trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
    }
  }
  return null;
}

async function currentHashStamp(name: string): Promise<string | null> {
  const u = (await storedHashes())[name] || users()[name];
  return u ? u.hash.slice(0, 12) : null;
}

export async function makeResetToken(nameRaw: string): Promise<string | null> {
  const name = nameRaw.trim().toLowerCase();
  const stamp = await currentHashStamp(name);
  if (!secret() || !stamp) return null;
  const body = Buffer.from(JSON.stringify({ n: name, h: stamp, e: Date.now() + 30 * 60_000, k: "reset" })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export async function readResetToken(token: string): Promise<string | null> {
  if (!secret()) return null;
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const want = sign(body);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    if (p.k !== "reset" || typeof p.n !== "string" || typeof p.e !== "number" || p.e < Date.now()) return null;
    if ((await currentHashStamp(p.n)) !== p.h) return null;
    return p.n;
  } catch {
    return null;
  }
}
