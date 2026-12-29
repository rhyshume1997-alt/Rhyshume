"use client";

import { useActionState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { bookService, registerWarranty, type KzState } from "@/app/keezers/actions";
import { PLAN_CHOICES, SERVICES } from "@/lib/keezer-info";

const Field = ({ id, label, ...rest }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="kz-field"><label htmlFor={id}>{label}</label><input id={id} name={id.replace(/^k[sw]-/, "")} {...rest} /></div>
);

/** Book a Service, and care plans bought separately by existing customers. */
export function ServiceForm({ siteKey, initial }: { siteKey: string | null; initial?: string }) {
  const [state, action, pending] = useActionState<KzState, FormData>(bookService, undefined);
  if (state?.ok) return <p role="status" className="kz-done"><b>Thanks, your request is with us.</b> We will be in touch to arrange it, and a copy is on its way to your email. Nothing has been charged.</p>;
  return (
    <form action={action} className="kz-form">
      <div className="kz-field">
        <label htmlFor="ks-service">What would you like?</label>
        <select id="ks-service" name="service" defaultValue={initial || ""} required>
          <option value="" disabled>Choose one</option>
          <optgroup label="Services">{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.price})</option>)}</optgroup>
          <optgroup label="Keezer Care plans">{PLAN_CHOICES.filter((p) => p.id !== "none").map((p) => <option key={p.id} value={p.id}>{p.label} (£{p.price})</option>)}</optgroup>
        </select>
      </div>
      <Field id="ks-name" label="Your name" autoComplete="name" required maxLength={80} />
      <Field id="ks-email" label="Email" type="email" autoComplete="email" required maxLength={120} />
      <Field id="ks-phone" label="Phone" type="tel" autoComplete="tel" required maxLength={30} />
      <Field id="ks-postcode" label="Postcode where the keezer is" autoComplete="postal-code" required maxLength={10} />
      <Field id="ks-order" label="Order number (optional)" maxLength={30} />
      <div className="kz-field"><label htmlFor="ks-notes">Anything we should know? (optional)</label><textarea id="ks-notes" name="notes" rows={3} maxLength={600} /></div>
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn dk" type="submit" disabled={pending}>{pending ? "Sending…" : "Book a Service"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}

/** Warranty registration: optional, and it does not decide whether the warranty applies. */
export function WarrantyForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<KzState, FormData>(registerWarranty, undefined);
  if (state?.ok) return <p role="status" className="kz-done"><b>Thanks, your keezer is registered.</b> A copy is on its way to your email.</p>;
  return (
    <form action={action} className="kz-form">
      <Field id="kw-name" label="Customer name" autoComplete="name" required maxLength={80} />
      <Field id="kw-email" label="Email address" type="email" autoComplete="email" required maxLength={120} />
      <Field id="kw-phone" label="Telephone number" type="tel" autoComplete="tel" required maxLength={30} />
      <div className="kz-field"><label htmlFor="kw-address">Installation address</label><textarea id="kw-address" name="address" rows={3} required maxLength={300} autoComplete="street-address" /></div>
      <Field id="kw-order" label="Order number" required maxLength={30} />
      <Field id="kw-model" label="Keezer model" required maxLength={60} />
      <Field id="kw-serial" label="Serial number" required maxLength={60} />
      <Field id="kw-date" label="Delivery or collection date" type="date" required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn dk" type="submit" disabled={pending}>{pending ? "Sending…" : "Register my warranty"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
