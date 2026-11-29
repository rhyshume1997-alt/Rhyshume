"use client";

import { useActionState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { changePassword, createEvent, login, requestReset, resetPassword, saveProductPrice, addProduct, type FormState } from "./actions";

export function LoginForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="own-form" autoComplete="on">
      <label htmlFor="o-name">Name</label>
      <input id="o-name" name="name" type="text" autoComplete="username" required />
      <label htmlFor="o-pass">Password</label>
      <input id="o-pass" name="password" type="password" autoComplete="current-password" required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      <p><a href="/owners/forgot">Forgot your password?</a></p>
    </form>
  );
}

export function EventForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createEvent, undefined);
  return (
    <form action={action} className="own-form" key={state?.ok ? state.message : "f"}>
      <label htmlFor="e-title">Event name</label>
      <input id="e-title" name="title" type="text" maxLength={100} required />
      <div className="own-row">
        <div>
          <label htmlFor="e-date">Date</label>
          <input id="e-date" name="date" type="date" required />
        </div>
        <div>
          <label htmlFor="e-time">Time (optional)</label>
          <input id="e-time" name="time" type="time" />
        </div>
        <div>
          <label htmlFor="e-price">Ticket price, in pounds</label>
          <input id="e-price" name="price" type="number" inputMode="decimal" min="0" max="500" step="0.01" defaultValue="0" required />
        </div>
      </div>
      <label htmlFor="e-desc">What is it? (optional)</label>
      <textarea id="e-desc" name="description" rows={4} maxLength={1000} />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add the event"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="own-form" key={state?.ok ? "done" : "f"}>
      <label htmlFor="pw-c">Your current password</label>
      <input id="pw-c" name="current" type="password" autoComplete="current-password" required />
      <label htmlFor="pw-n">New password (at least 10 characters)</label>
      <input id="pw-n" name="next" type="password" autoComplete="new-password" minLength={10} required />
      <label htmlFor="pw-a">New password again</label>
      <input id="pw-a" name="again" type="password" autoComplete="new-password" minLength={10} required />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Change my password"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function ForgotForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestReset, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="f-name">Your name (michael or tanya)</label>
      <input id="f-name" name="name" type="text" autoComplete="username" required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Email me a reset link"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status">{state.message}</p>}
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, undefined);
  if (state?.ok) return <p role="status">{state.message} <a href="/owners">Sign in</a></p>;
  return (
    <form action={action} className="own-form" autoComplete="off">
      <input type="hidden" name="t" value={token} />
      <label htmlFor="r-next">New password (10 characters or more)</label>
      <input id="r-next" name="next" type="password" autoComplete="new-password" minLength={10} required />
      <label htmlFor="r-again">New password again</label>
      <input id="r-again" name="again" type="password" autoComplete="new-password" minLength={10} required />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}

export function PriceRowForm({ productId, variantId, price }: { productId: string; variantId: string; price: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProductPrice, undefined);
  return (
    <form action={action} style={{ display: "flex", gap: ".5rem", alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantId" value={variantId} />
      <span aria-hidden="true">£</span>
      <input name="price" defaultValue={price} inputMode="decimal" aria-label="Price in pounds" style={{ width: "6rem", minHeight: "2.5rem" }} />
      <button className="btn dk sm" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      {state?.error && <small role="alert" className="own-err">{state.error}</small>}
      {state?.message && <small role="status">{state.message}</small>}
    </form>
  );
}

export function ProductForm({ siteKey, types }: { siteKey: string | null; types: readonly string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addProduct, undefined);
  return (
    <form action={action} className="own-form" key={state?.ok ? state.message : "p"}>
      <label htmlFor="p-title">Product name (include the brewery and ABV for drinks)</label>
      <input id="p-title" name="title" type="text" maxLength={140} required />
      <div className="own-row">
        <div>
          <label htmlFor="p-type">What is it?</label>
          <select id="p-type" name="type" required defaultValue="">
            <option value="" disabled>Pick one</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-price">Price, in pounds</label>
          <input id="p-price" name="price" inputMode="decimal" required />
        </div>
        <div>
          <label htmlFor="p-stock">How many in stock (optional)</label>
          <input id="p-stock" name="stock" inputMode="numeric" />
        </div>
      </div>
      <label htmlFor="p-desc">Description (optional)</label>
      <textarea id="p-desc" name="description" rows={3} maxLength={1500} />
      <label htmlFor="p-photo">Photo (optional, JPG, PNG or WebP, under 4 MB)</label>
      <input id="p-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add the product"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status">{state.message}</p>}
    </form>
  );
}
