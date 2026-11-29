"use server";

import { redirect } from "next/navigation";
import { guardForm, minutes, rateLimit, visitorIp } from "@/lib/antispam";
import { endMember, startDemo, startMember, type Tier } from "@/lib/members";
import { checkMemberLogin, claimMember, membersLive } from "@/lib/member-store";
import { cleanEmail } from "@/lib/sanitize";

export type MemberState = { error?: string } | undefined;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const WRONG = "That email, code or password is not right. Ask the shop if you need a new code.";

export async function demoSignIn(form: FormData): Promise<void> {
  const guard = await guardForm(form, await visitorIp(), "members", { limit: 5, windowMs: 10 * 60_000 });
  if (!guard.ok) redirect(guard.kind === "bot" ? "/members" : "/members?check=failed");
  const t = String(form.get("tier"));
  if (t === "regular" || t === "legend") await startDemo(t as Tier);
  redirect("/members");
}

export async function memberLogin(_p: MemberState, form: FormData): Promise<MemberState> {
  const guard = await guardForm(form, await visitorIp(), "member-login", { limit: 6, windowMs: 10 * 60_000 });
  if (!guard.ok) { if (guard.kind === "bot") { await wait(900); return { error: WRONG }; } return { error: guard.message }; }
  const email = cleanEmail(form.get("email"));
  const password = String(form.get("password") || "").slice(0, 200);
  if (!email || !password) return { error: WRONG };
  const byMail = rateLimit(`member:${email}`, 8, 15 * 60_000);
  if (!byMail.ok) return { error: `Too many tries. Please wait ${minutes(byMail.retryAfterMs)} minutes.` };
  if (!membersLive()) return { error: "Member sign-in opens when the shop is connected." };
  let m = null;
  try { m = await checkMemberLogin(email, password); } catch (e) { console.error("member login failed", e); return { error: "Could not sign in just now. Please try again in a minute." }; }
  if (!m) { await wait(700); return { error: WRONG }; }
  await startMember(m);
  redirect("/members");
}

export async function memberClaim(_p: MemberState, form: FormData): Promise<MemberState> {
  const guard = await guardForm(form, await visitorIp(), "member-claim", { limit: 6, windowMs: 10 * 60_000 });
  if (!guard.ok) { if (guard.kind === "bot") { await wait(900); return { error: WRONG }; } return { error: guard.message }; }
  const email = cleanEmail(form.get("email"));
  const code = String(form.get("code") || "").slice(0, 20);
  const pw = String(form.get("password") || "");
  const pw2 = String(form.get("password2") || "");
  if (!email || !code) return { error: WRONG };
  if (pw.length < 10) return { error: "Choose a password of at least 10 characters." };
  if (pw !== pw2) return { error: "The two passwords do not match." };
  const byMail = rateLimit(`member-claim:${email}`, 6, 15 * 60_000);
  if (!byMail.ok) return { error: `Too many tries. Please wait ${minutes(byMail.retryAfterMs)} minutes.` };
  if (!membersLive()) return { error: "Member sign-in opens when the shop is connected." };
  let m = null;
  try { m = await claimMember(email, code, pw); } catch (e) { console.error("member claim failed", e); return { error: "Could not set that up just now. Please try again in a minute." }; }
  if (!m) { await wait(700); return { error: WRONG }; }
  await startMember(m);
  redirect("/members");
}

export async function memberSignOut(): Promise<void> {
  await endMember();
  redirect("/members");
}
