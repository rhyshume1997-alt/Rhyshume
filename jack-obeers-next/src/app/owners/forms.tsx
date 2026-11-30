"use client";

import { useActionState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { changePassword, createEvent, login, requestReset, resetPassword, saveProductPrice, addProduct, addMember, changeMember, saveOffer, sendNewsletter, saveContact, saveTap, saveHours, saveDelivery, resetSection, saveBanner, askRhys, type FormState } from "./actions";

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

export function MemberForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addMember, undefined);
  return (
    <form action={action} className="own-form">
      <div className="own-row">
        <div><label htmlFor="mb-name">Name</label><input id="mb-name" name="name" type="text" maxLength={80} required /></div>
        <div><label htmlFor="mb-email">Email</label><input id="mb-email" name="email" type="email" required /></div>
        <div>
          <label htmlFor="mb-tier">Membership</label>
          <select id="mb-tier" name="tier" required defaultValue="regular"><option value="regular">The Regular</option><option value="legend">The Legend</option></select>
        </div>
      </div>
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add the member"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function MemberRowActions({ id, tier }: { id: string; tier: "regular" | "legend" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeMember, undefined);
  const other = tier === "regular" ? "legend" : "regular";
  return (
    <form action={action} style={{ display: "grid", gap: ".4rem", justifyItems: "end" }}>
      <input type="hidden" name="id" value={id} />
      <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
        <button className="btn dk sm" name="intent" value="code" disabled={pending} type="submit">New sign-up code</button>
        <button className="btn dk sm" name="intent" value={other} disabled={pending} type="submit">Make {other === "legend" ? "a Legend" : "a Regular"}</button>
        <button className="btn dk sm" name="intent" value="remove" disabled={pending} type="submit">Remove</button>
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function OfferForm({ offer }: { offer?: { id: string; title: string; text: string; how: string; min: "regular" | "legend"; on: boolean } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOffer, undefined);
  const k = offer ? offer.id : "new";
  return (
    <form action={action} className="own-form" key={state?.ok && !offer ? state.message : k}>
      <input type="hidden" name="id" value={offer?.id || ""} />
      <label htmlFor={`of-t-${k}`}>Offer title</label>
      <input id={`of-t-${k}`} name="title" type="text" maxLength={80} defaultValue={offer?.title || ""} required />
      <label htmlFor={`of-x-${k}`}>What members get</label>
      <input id={`of-x-${k}`} name="text" type="text" maxLength={240} defaultValue={offer?.text || ""} required />
      <label htmlFor={`of-h-${k}`}>How they get it (optional)</label>
      <input id={`of-h-${k}`} name="how" type="text" maxLength={160} defaultValue={offer?.how || ""} />
      <div className="own-row">
        <div>
          <label htmlFor={`of-m-${k}`}>Who gets it</label>
          <select id={`of-m-${k}`} name="min" defaultValue={offer?.min || "regular"}><option value="regular">Everyone (Regular and Legend)</option><option value="legend">The Legend only</option></select>
        </div>
        <div>
          <label htmlFor={`of-o-${k}`}>Showing on the members page</label>
          <input id={`of-o-${k}`} name="on" type="checkbox" defaultChecked={offer ? offer.on : true} />
        </div>
      </div>
      <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
        <button className="btn" name="intent" value="save" disabled={pending} type="submit">{offer ? "Save" : "Add the offer"}</button>
        {offer && <button className="btn dk sm" name="intent" value="delete" disabled={pending} type="submit">Delete</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status">{state.message}</p>}
    </form>
  );
}

export function NewsletterSendForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendNewsletter, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="nl-sub">Subject</label>
      <input id="nl-sub" name="subject" type="text" maxLength={120} required />
      <label htmlFor="nl-body">Your message</label>
      <textarea id="nl-body" name="body" rows={8} maxLength={3000} required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
        <button className="btn dk" name="intent" value="test" type="submit" disabled={pending}>Send a test to me</button>
        <button className="btn" name="intent" value="send" type="submit" disabled={pending}>{pending ? "Sending…" : "Send to everyone"}</button>
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function ContactForm({ values }: { values: { email: string; phone: string; instagram: string; facebook: string; alertEmail: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContact, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="ct-email">Email shown on the website</label>
      <input id="ct-email" name="email" type="email" defaultValue={values.email} />
      <label htmlFor="ct-alert">Email that gets the alerts (keezer hire requests)</label>
      <input id="ct-alert" name="alertEmail" type="email" defaultValue={values.alertEmail} />
      <label htmlFor="ct-phone">Phone number</label>
      <input id="ct-phone" name="phone" type="tel" defaultValue={values.phone} />
      <label htmlFor="ct-ig">Instagram link, starting https://</label>
      <input id="ct-ig" name="instagram" type="url" defaultValue={values.instagram} />
      <label htmlFor="ct-fb">Facebook link, starting https://</label>
      <input id="ct-fb" name="facebook" type="url" defaultValue={values.facebook} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

type TapRow = { brewery: string; name: string; style: string; abv: number; p250: number | null; p500: number | null; p1000: number | null; desc: string };
export function TapForm({ tap, index }: { tap?: TapRow; index?: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTap, undefined);
  const id = `tp-${index ?? "new"}`;
  return (
    <form action={action} className="own-form">
      {index !== undefined && <input type="hidden" name="index" value={index} />}
      <div className="own-row">
        <div><label htmlFor={`${id}-n`}>Name</label><input id={`${id}-n`} name="name" defaultValue={tap?.name} maxLength={80} required /></div>
        <div><label htmlFor={`${id}-b`}>Brewery</label><input id={`${id}-b`} name="brewery" defaultValue={tap?.brewery} maxLength={80} /></div>
        <div><label htmlFor={`${id}-s`}>Style</label><input id={`${id}-s`} name="style" defaultValue={tap?.style} maxLength={80} /></div>
        <div><label htmlFor={`${id}-a`}>ABV %</label><input id={`${id}-a`} name="abv" inputMode="decimal" defaultValue={tap?.abv ?? ""} /></div>
      </div>
      <div className="own-row">
        <div><label htmlFor={`${id}-p1`}>250ml £</label><input id={`${id}-p1`} name="p250" inputMode="decimal" defaultValue={tap?.p250 ?? ""} /></div>
        <div><label htmlFor={`${id}-p2`}>500ml £</label><input id={`${id}-p2`} name="p500" inputMode="decimal" defaultValue={tap?.p500 ?? ""} /></div>
        <div><label htmlFor={`${id}-p3`}>1 litre fill £</label><input id={`${id}-p3`} name="p1000" inputMode="decimal" defaultValue={tap?.p1000 ?? ""} /></div>
      </div>
      <label htmlFor={`${id}-d`}>Description</label>
      <input id={`${id}-d`} name="desc" defaultValue={tap?.desc} maxLength={300} />
      <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
        <button className="btn dk sm" name="intent" value={index === undefined ? "add" : "save"} type="submit" disabled={pending}>{index === undefined ? "Add tap" : "Save"}</button>
        {index !== undefined && <button className="btn dk sm" name="intent" value="remove" type="submit" disabled={pending}>Remove</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function HoursForm({ hours }: { hours: { day: string; from: string | null; to: string | null }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHours, undefined);
  return (
    <form action={action} className="own-form">
      {hours.map((h) => (
        <div className="own-row" key={h.day} style={{ alignItems: "end" }}>
          <div><b>{h.day}</b></div>
          <div><label htmlFor={`h-${h.day}-f`}>Opens</label><input id={`h-${h.day}-f`} name={`${h.day}-from`} type="time" defaultValue={h.from || "11:00"} /></div>
          <div><label htmlFor={`h-${h.day}-t`}>Closes</label><input id={`h-${h.day}-t`} name={`${h.day}-to`} type="time" defaultValue={h.to || "19:00"} /></div>
          <div><label><input type="checkbox" name={`${h.day}-closed`} defaultChecked={!h.from} /> Closed</label></div>
        </div>
      ))}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save hours"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function DeliveryForm({ postcodes }: { postcodes: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDelivery, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="dl-pc">Postcode areas you deliver to, one per line</label>
      <textarea id="dl-pc" name="postcodes" rows={6} defaultValue={postcodes.join("\n")} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save delivery areas"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function ResetButton({ section }: { section: "taps" | "hours" | "delivery" | "contact" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetSection, undefined);
  return (
    <form action={action} onSubmit={(e) => { if (!window.confirm("Put this back to how it was originally? Your changes to it will be lost.")) e.preventDefault(); }} style={{ marginTop: ".5rem" }}>
      <input type="hidden" name="section" value={section} />
      <button className="btn dk sm" type="submit" disabled={pending}>Put back to the original</button>
      {state?.error && <p role="alert" className="own-err">{state.error}</p>}
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function BannerForm({ banner }: { banner: { text: string; on: boolean } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBanner, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="bn-t">Message across the top of every page</label>
      <input id="bn-t" name="text" maxLength={160} defaultValue={banner?.text || ""} placeholder="For example: Closed Boxing Day, back 27 December" />
      <label><input type="checkbox" name="on" defaultChecked={banner?.on ?? false} /> Show it on the website</label>
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save banner"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function AskRhysForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(askRhys, undefined);
  return (
    <form action={action} className="own-form">
      <label htmlFor="ar-m">What would you like changed or fixed?</label>
      <textarea id="ar-m" name="message" rows={5} maxLength={2000} required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Send to Rhys"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}
