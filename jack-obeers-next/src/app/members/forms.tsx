"use client";

import { useActionState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { memberClaim, memberLogin, type MemberState } from "./actions";

export function MemberLoginForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<MemberState, FormData>(memberLogin, undefined);
  return (
    <form action={action} className="own-form" autoComplete="on">
      <label htmlFor="m-email">Email</label>
      <input id="m-email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="m-pw">Password</label>
      <input id="m-pw" name="password" type="password" autoComplete="current-password" required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}

export function MemberClaimForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<MemberState, FormData>(memberClaim, undefined);
  return (
    <form action={action} className="own-form" autoComplete="on">
      <label htmlFor="c-email">Your email</label>
      <input id="c-email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="c-code">Your sign-up code from the shop</label>
      <input id="c-code" name="code" type="text" autoComplete="off" autoCapitalize="characters" maxLength={20} required />
      <label htmlFor="c-pw">Choose a password (at least 10 characters)</label>
      <input id="c-pw" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <label htmlFor="c-pw2">Password again</label>
      <input id="c-pw2" name="password2" type="password" autoComplete="new-password" minLength={10} required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Setting up…" : "Set up my account"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
