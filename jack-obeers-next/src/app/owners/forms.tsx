"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { tapKind } from "@/lib/tap-kind";
import { changePassword, createEvent, login, requestReset, resetPassword, saveProductPrice, addProduct, saveProduct, saveSponsor, addMember, changeMember, saveOffer, sendNewsletter, saveContact, saveTap, saveVoucher, saveKeezerSale, saveHours, saveDelivery, saveZones, resetSection, saveBanner, askRhys, updateEvent, addBlocked, addSpecial, changeHireDates, addPhoneBooking, sendTapsEmail, type FormState } from "./actions";

/**
 * Sends a form to its server action without React wiping the boxes afterwards. (React clears every box after a form action finishes, even
 * when the answer was "that is not filled in right", which would make the owner type it all again.) Forms that should empty after
 * a successful add do that themselves with a key.
 */
function keep(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sub = (e.nativeEvent as SubmitEvent).submitter;
    const fd = new FormData(e.currentTarget, sub instanceof HTMLButtonElement || sub instanceof HTMLInputElement ? sub : null);
    startTransition(() => action(fd));
  };
}

/** Empties an "add" style form after it worked, so pressing the button twice cannot add the same thing twice. */
function useResetOnOk(state: FormState, when = true) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && when) ref.current?.reset(); }, [state, when]);
  return ref;
}

/** After a good save, forget any picture that was picked and the one-off ticks, so the next Save does not repeat them. */
function useClearOnSave(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.ok || !ref.current) return;
    ref.current.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => { i.value = ""; });
    ref.current.querySelectorAll<HTMLInputElement>('input[name="permission"], input[name="fromSite"], input[name="removeLogo"]').forEach((i) => { i.checked = false; });
  }, [state]);
  return ref;
}

export function LoginForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form" autoComplete="on">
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
    <form onSubmit={keep(action)} className="own-form" key={state?.ok ? state.message : "f"}>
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
    <form onSubmit={keep(action)} className="own-form" key={state?.ok ? "done" : "f"}>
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
    <form onSubmit={keep(action)} className="own-form">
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
    <form onSubmit={keep(action)} className="own-form" autoComplete="off">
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
    <form onSubmit={keep(action)} style={{ display: "flex", gap: ".5rem", alignItems: "center", flexWrap: "wrap" }}>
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
    <form onSubmit={keep(action)} className="own-form" key={state?.ok ? state.message : "p"}>
      <label htmlFor="p-title">Product name (include the brewery and ABV for drinks)</label>
      <input id="p-title" name="title" type="text" maxLength={140} required />
      <div className="own-row">
        <div>
          <label htmlFor="p-type">What is it? (Beer, Cider and Wine decide which page it is listed on)</label>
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
  const ref = useResetOnOk(state, true);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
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
    <form onSubmit={keep(action)} style={{ display: "grid", gap: ".4rem", justifyItems: "end" }}>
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

type OfferShape = { id: string; title: string; text: string; how: string; for: ("site" | "regular" | "legend")[]; on: boolean };
export function OfferForm({ offer }: { offer?: OfferShape }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOffer, undefined);
  const k = offer ? offer.id : "new";
  const has = (a: "site" | "regular" | "legend") => (offer ? offer.for.includes(a) : a !== "site");
  return (
    <form onSubmit={keep(action)} className="own-form" key={state?.ok && !offer ? state.message : k}>
      <input type="hidden" name="id" value={offer?.id || ""} />
      <label htmlFor={`of-t-${k}`}>Offer title</label>
      <input id={`of-t-${k}`} name="title" type="text" maxLength={80} defaultValue={offer?.title || ""} required />
      <label htmlFor={`of-x-${k}`}>What members get</label>
      <input id={`of-x-${k}`} name="text" type="text" maxLength={240} defaultValue={offer?.text || ""} required />
      <label htmlFor={`of-h-${k}`}>How they get it (optional)</label>
      <input id={`of-h-${k}`} name="how" type="text" maxLength={160} defaultValue={offer?.how || ""} />
      <fieldset className="own-ticks">
        <legend>Who sees it? Tick every one that applies</legend>
        <label className="own-check"><input type="checkbox" name="for" value="regular" defaultChecked={has("regular")} /> The Regular members, on their members page</label>
        <label className="own-check"><input type="checkbox" name="for" value="legend" defaultChecked={has("legend")} /> The Legend members, on their members page</label>
        <label className="own-check"><input type="checkbox" name="for" value="site" defaultChecked={has("site")} /> Everyone, on the public Draught Club page</label>
      </fieldset>
      <label className="own-check"><input name="on" type="checkbox" defaultChecked={offer ? offer.on : true} /> Switched on (untick to hide it without deleting it)</label>
      <div className="own-actions">
        <button className="btn" name="intent" value="save" disabled={pending} type="submit">{offer ? "Save" : "Add the offer"}</button>
        {offer && <button className="btn dk sm" name="intent" value="delete" disabled={pending} type="submit" onClick={(e) => { if (!window.confirm("Delete this offer for good? To hide it for now, untick Switched on and Save instead.")) e.preventDefault(); }}>Delete</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function NewsletterSendForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendNewsletter, undefined);
  const ref = useResetOnOk(state, !!state?.message?.startsWith("Sent to"));
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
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

export function TapsEmailForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendTapsEmail, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <p className="note-s">Sends a short list of the taps above, with prices, to everyone on the newsletter list. Send a test to yourself first.</p>
      <div style={{ display: "flex", gap: ".5rem", flexWrap: "wrap" }}>
        <button className="btn dk" name="intent" value="test" type="submit" disabled={pending}>Send a test to me</button>
        <button className="btn" name="intent" value="send" type="submit" disabled={pending}>{pending ? "Sending…" : "Email this week's taps to the list"}</button>
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function ContactForm({ values }: { values: { email: string; phone: string; street: string; town: string; postcode: string; instagram: string; facebook: string; alertEmail: string; socials: { label: string; url: string }[] } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContact, undefined);
  const [links, setLinks] = useState<{ k: number; label: string; url: string }[]>(() => values.socials.map((r, i) => ({ k: i, ...r })));
  const [nextKey, setNextKey] = useState(values.socials.length);
  const setLink = (k: number, f: "label" | "url", v: string) => setLinks((l) => l.map((r) => (r.k === k ? { ...r, [f]: v } : r)));
  return (
    <form onSubmit={keep(action)} className="own-form" key={JSON.stringify(values)}>
      <label htmlFor="ct-email">Email shown on the website</label>
      <input id="ct-email" name="email" type="email" defaultValue={values.email} />
      <label htmlFor="ct-alert">Email that gets the alerts (keezer hire requests)</label>
      <input id="ct-alert" name="alertEmail" type="email" defaultValue={values.alertEmail} />
      <label htmlFor="ct-phone">Phone number</label>
      <input id="ct-phone" name="phone" type="tel" defaultValue={values.phone} />
      <fieldset className="own-ticks">
        <legend>Shop address (shown on the website, in directions and to search engines)</legend>
        <label htmlFor="ct-street">Street</label>
        <input id="ct-street" name="street" defaultValue={values.street} maxLength={80} />
        <label htmlFor="ct-town">Town</label>
        <input id="ct-town" name="town" defaultValue={values.town} maxLength={60} />
        <label htmlFor="ct-pc">Postcode</label>
        <input id="ct-pc" name="postcode" defaultValue={values.postcode} maxLength={10} />
      </fieldset>
      <label htmlFor="ct-ig">Instagram link, starting https://</label>
      <input id="ct-ig" name="instagram" type="url" defaultValue={values.instagram} />
      <label htmlFor="ct-fb">Facebook link, starting https://</label>
      <input id="ct-fb" name="facebook" type="url" defaultValue={values.facebook} />
      <fieldset className="own-ticks">
        <legend>More links (TikTok, YouTube, X, Untappd, anything)</legend>
        <datalist id="ct-names"><option value="TikTok" /><option value="YouTube" /><option value="X" /><option value="Untappd" /><option value="WhatsApp" /><option value="LinkedIn" /><option value="TripAdvisor" /><option value="Threads" /></datalist>
        {links.length === 0 && <p className="note-s" style={{ margin: 0 }}>No extra links yet. Press the plus to add one. They show next to Instagram and Facebook in the footer.</p>}
        {links.map((r, i) => (
          <div className="own-link" key={r.k}>
            <div><label htmlFor={`ct-sl-${r.k}`}>Name</label><input id={`ct-sl-${r.k}`} name={`socialLabel${i + 1}`} list="ct-names" maxLength={30} value={r.label} onChange={(e) => setLink(r.k, "label", e.target.value)} placeholder="TikTok" /></div>
            <div><label htmlFor={`ct-su-${r.k}`}>Link, starting https://</label><input id={`ct-su-${r.k}`} name={`socialUrl${i + 1}`} type="url" value={r.url} onChange={(e) => setLink(r.k, "url", e.target.value)} placeholder="https://www.tiktok.com/@jackobeers" /></div>
            <button type="button" className="own-x" aria-label={`Delete link ${i + 1}`} title="Delete this link" onClick={() => setLinks((l) => l.filter((x) => x.k !== r.k))}>✕</button>
          </div>
        ))}
        {links.length < 8 && <button type="button" className="own-plus" onClick={() => { setLinks((l) => [...l, { k: nextKey, label: "", url: "" }]); setNextKey((n) => n + 1); }}>+ Add a link</button>}
        <small>Press Save to put your changes on the website.</small>
      </fieldset>
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

type TapRow = { brewery: string; name: string; style: string; abv: number; p250: number | null; p500: number | null; p1000: number | null; desc: string; deliver?: boolean; takeaway?: boolean; kind?: "beer" | "cider" | "wine" };
export function TapForm({ tap, index }: { tap?: TapRow; index?: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTap, undefined);
  const id = `tp-${index ?? "new"}`;
  const ref = useResetOnOk(state, index === undefined);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      {index !== undefined && <input type="hidden" name="index" value={index} />}
      <div className="own-row">
        <div><label htmlFor={`${id}-n`}>Name</label><input id={`${id}-n`} name="name" defaultValue={tap?.name} maxLength={80} required /></div>
        <div><label htmlFor={`${id}-b`}>Brewery</label><input id={`${id}-b`} name="brewery" defaultValue={tap?.brewery} maxLength={80} /></div>
        <div><label htmlFor={`${id}-s`}>Style</label><input id={`${id}-s`} name="style" defaultValue={tap?.style} maxLength={80} /></div>
        <div>
          <label htmlFor={`${id}-k`}>Type (decides which page it is listed on)</label>
          <select id={`${id}-k`} name="kind" required defaultValue={tap ? tapKind(tap) : ""}>
            <option value="" disabled>Pick one</option>
            <option value="beer">Beer (Beers page)</option>
            <option value="cider">Cider (Ciders page)</option>
            <option value="wine">Wine (Wines page)</option>
          </select>
        </div>
        <div><label htmlFor={`${id}-a`}>ABV %</label><input id={`${id}-a`} name="abv" inputMode="decimal" defaultValue={tap?.abv ?? ""} /></div>
      </div>
      <div className="own-row">
        <div><label htmlFor={`${id}-p1`}>250ml £</label><input id={`${id}-p1`} name="p250" inputMode="decimal" defaultValue={tap?.p250 ?? ""} /></div>
        <div><label htmlFor={`${id}-p2`}>500ml £</label><input id={`${id}-p2`} name="p500" inputMode="decimal" defaultValue={tap?.p500 ?? ""} /></div>
      </div>
      <label htmlFor={`${id}-d`}>Description</label>
      <input id={`${id}-d`} name="desc" defaultValue={tap?.desc} maxLength={300} />
      <label className="own-check"><input type="checkbox" name="takeaway" defaultChecked={tap?.takeaway !== false} /> Customers can order a bottle to collect</label>
      <label className="own-check"><input type="checkbox" name="deliver" defaultChecked={tap?.deliver !== false} /> Customers can have a bottle delivered</label>
      <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap" }}>
        <button className="btn dk sm" name="intent" value={index === undefined ? "add" : "save"} type="submit" disabled={pending}>{index === undefined ? "Add tap" : "Save"}</button>
        {index !== undefined && <button className="btn del sm" name="intent" value="remove" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm(`Delete ${tap?.name || "this tap"} from the list?`)) e.preventDefault(); }}>Delete</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function HoursForm({ hours }: { hours: { day: string; from: string | null; to: string | null }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHours, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      {hours.map((h) => (
        <div className="own-row" key={h.day} style={{ alignItems: "end" }}>
          <div><b>{h.day}</b></div>
          <div><label htmlFor={`h-${h.day}-f`}>Opens</label><input id={`h-${h.day}-f`} name={`${h.day}-from`} type="time" defaultValue={h.from || "11:00"} /></div>
          <div><label htmlFor={`h-${h.day}-t`}>Closes</label><input id={`h-${h.day}-t`} name={`${h.day}-to`} type="time" defaultValue={h.to || "19:00"} /></div>
          <div><label className="own-check"><input type="checkbox" name={`${h.day}-closed`} defaultChecked={!h.from} /> Closed</label></div>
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
    <form onSubmit={keep(action)} className="own-form">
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

export function BannerForm({ banner }: { banner: { text: string; on: boolean; until?: string | null } | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBanner, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <label htmlFor="bn-t">What it says</label>
      <input id="bn-t" name="text" maxLength={160} defaultValue={banner?.text || ""} placeholder="For example: Closed Boxing Day, back 27 December" />
      <label className="own-check"><input type="checkbox" name="on" defaultChecked={banner?.on ?? false} /> Show the message on the website now</label>
      <label htmlFor="bn-u">Hide it after (optional)</label>
      <input id="bn-u" name="until" type="date" defaultValue={banner?.until || ""} style={{ maxWidth: "12rem" }} />
      <small>The banner stops showing after this day. Leave it empty and a banner that names Christmas Eve, Christmas Day, Boxing Day, Hogmanay or New Year’s Day stops after that day by itself.</small>
      <small>The message is always saved. This tick decides whether visitors can see it, so you can untick it to hide the banner without losing your wording.</small>
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save banner"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function AskRhysForm({ siteKey }: { siteKey: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(askRhys, undefined);
  const ref = useResetOnOk(state, true);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      <label htmlFor="ar-m">What would you like changed or fixed?</label>
      <textarea id="ar-m" name="message" rows={5} maxLength={2000} required />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Send to Rhys"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

type SponsorShape = { name: string; note?: string; url?: string; logo?: string };
export function SponsorForm({ sponsor }: { sponsor?: SponsorShape }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSponsor, undefined);
  const k = sponsor ? sponsor.name.replace(/\W+/g, "-").toLowerCase() : "new";
  const ref = useClearOnSave(state);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form" key={state?.ok && !sponsor ? state.message : k}>
      <input type="hidden" name="oldName" value={sponsor?.name || ""} />
      <div className="own-row">
        <div><label htmlFor={`sp-n-${k}`}>Name</label><input id={`sp-n-${k}`} name="name" maxLength={80} defaultValue={sponsor?.name || ""} required /></div>
        <div><label htmlFor={`sp-u-${k}`}>Their website, starting https:// (optional)</label><input id={`sp-u-${k}`} name="url" type="url" defaultValue={sponsor?.url || ""} /></div>
      </div>
      <label htmlFor={`sp-note-${k}`}>One line about them (optional)</label>
      <input id={`sp-note-${k}`} name="note" maxLength={140} defaultValue={sponsor?.note || ""} />
      <fieldset className="own-ticks">
        <legend>Logo (optional)</legend>
        {sponsor?.logo && (
          <p className="own-logo"><img src={sponsor.logo} alt={`${sponsor.name} logo`} width={160} height={80} style={{ objectFit: "contain" }} /> <label className="own-check"><input type="checkbox" name="removeLogo" /> Take the logo off</label></p>
        )}
        <label htmlFor={`sp-f-${k}`}>{sponsor?.logo ? "Replace it with a picture" : "Upload a picture"} (JPG, PNG or WebP, under 4 MB)</label>
        <input id={`sp-f-${k}`} name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
        <label className="own-check"><input type="checkbox" name="fromSite" /> Or look for the logo on their website (uses the address above)</label>
        <label className="own-check"><input type="checkbox" name="permission" /> They have said we can show their logo (needed when you add or change one)</label>
      </fieldset>
      <div className="own-actions">
        <button className="btn" name="intent" value="save" type="submit" disabled={pending}>{pending ? "Saving…" : sponsor ? "Save" : "Add sponsor"}</button>
        {sponsor && <button className="btn dk sm" name="intent" value="remove" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm(`Remove ${sponsor.name} from the sponsors? This cannot be undone.`)) e.preventDefault(); }}>Remove</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

type ProductShape = { id: string; title: string; type: string; status: string; description: string; stock: number | null; image: string | null; variants: { id: string; title: string; price: string }[]; tags?: string[] };
export function ProductEditForm({ product, types, shelves = [], shelf = "" }: { product: ProductShape; types: readonly string[]; shelves?: { id: string; title: string }[]; shelf?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  const single = product.variants.length === 1 ? product.variants[0] : null;
  const known = types.includes(product.type);
  const k = product.id.split("/").pop();
  const ref = useClearOnSave(state);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      <input type="hidden" name="id" value={product.id} />
      <input type="hidden" name="descWas" value={product.description} />
      {single && <input type="hidden" name="variantId" value={single.id} />}
      <label htmlFor={`pe-t-${k}`}>Product name</label>
      <input id={`pe-t-${k}`} name="title" maxLength={140} defaultValue={product.title} required />
      <div className="own-row">
        <div>
          <label htmlFor={`pe-y-${k}`}>What is it?</label>
          <select id={`pe-y-${k}`} name="type" defaultValue={known ? product.type : "__keep"}>
            {!known && <option value="__keep">{product.type ? `${product.type} (as it is now)` : "Not set (as it is now)"}</option>}
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {shelves.length > 0 && (
          <div>
            <label htmlFor={`pe-h-${k}`}>Which section?</label>
            <select id={`pe-h-${k}`} name="shelf" defaultValue={shelf}>
              <option value="">Wherever it already fits</option>
              {shelves.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </div>
        )}
        {single && <div><label htmlFor={`pe-p-${k}`}>Price, in pounds</label><input id={`pe-p-${k}`} name="price" inputMode="decimal" defaultValue={single.price} /></div>}
        {single && <div><label htmlFor={`pe-s-${k}`}>How many in stock</label><input id={`pe-s-${k}`} name="stock" inputMode="numeric" defaultValue={product.stock ?? ""} placeholder={product.stock === null ? "Not counted" : ""} /></div>}
      </div>
      {!single && <p className="note-s">This one has {product.variants.length} sizes or options, so each has its own price. Change them in the price boxes below this form.</p>}
      <label htmlFor={`pe-d-${k}`}>Description</label>
      <textarea id={`pe-d-${k}`} name="description" rows={4} maxLength={1500} defaultValue={product.description} />
      <small>Saving a changed description makes it plain text. Leave it alone to keep Shopify&rsquo;s own formatting.</small>
      <label htmlFor={`pe-f-${k}`}>{product.image ? "Replace the photo" : "Add a photo"} (JPG, PNG or WebP, under 4 MB)</label>
      {product.image && <img src={product.image} alt="" width={80} height={80} style={{ objectFit: "cover", borderRadius: ".6rem" }} />}
      <input id={`pe-f-${k}`} name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <div className="own-actions">
        <button className="btn" name="intent" value="save" type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <button className="btn dk sm" name="intent" value="delete" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm(`Delete "${product.title}" for good? It cannot be brought back. To take it off the shop for now, press Not live.`)) e.preventDefault(); }}>Delete</button>
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}


export function EventEditForm({ ev }: { ev: { id: string; title: string; description: string; date: string; time: string; price: number } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateEvent, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <input type="hidden" name="id" value={ev.id} />
      <label htmlFor={`ee-t-${ev.id}`}>Event name</label>
      <input id={`ee-t-${ev.id}`} name="title" type="text" maxLength={100} required defaultValue={ev.title} />
      <div className="own-row">
        <div><label htmlFor={`ee-d-${ev.id}`}>Date</label><input id={`ee-d-${ev.id}`} name="date" type="date" required defaultValue={ev.date} /></div>
        <div><label htmlFor={`ee-h-${ev.id}`}>Time (optional)</label><input id={`ee-h-${ev.id}`} name="time" type="time" defaultValue={ev.time} /></div>
        <div><label htmlFor={`ee-p-${ev.id}`}>Ticket price, in pounds</label><input id={`ee-p-${ev.id}`} name="price" type="number" inputMode="decimal" min="0" max="500" step="0.01" defaultValue={ev.price} required /></div>
      </div>
      <label htmlFor={`ee-x-${ev.id}`}>What is it? (optional)</label>
      <textarea id={`ee-x-${ev.id}`} name="description" rows={4} maxLength={1000} defaultValue={ev.description} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function BlockedForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addBlocked, undefined);
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      <div className="own-row">
        <div><label htmlFor="bl-from">First day</label><input id="bl-from" name="from" type="date" required /></div>
        <div><label htmlFor="bl-to">Last day (leave empty for one day)</label><input id="bl-to" name="to" type="date" /></div>
      </div>
      <label htmlFor="bl-note">Reason, only you see this (optional)</label>
      <input id="bl-note" name="note" type="text" maxLength={80} placeholder="Away, Christmas, shop event" />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Block these days"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function SpecialForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addSpecial, undefined);
  const ref = useResetOnOk(state);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      <div className="own-row" style={{ alignItems: "end" }}>
        <div><label htmlFor="sp-date">Date</label><input id="sp-date" name="date" type="date" required /></div>
        <div><label htmlFor="sp-from">Opens</label><input id="sp-from" name="from" type="time" defaultValue="11:00" /></div>
        <div><label htmlFor="sp-to">Closes</label><input id="sp-to" name="to" type="time" defaultValue="16:00" /></div>
        <div><label className="own-check"><input type="checkbox" name="closed" /> Closed all day</label></div>
      </div>
      <label htmlFor="sp-note">Reason, only you see this (optional)</label>
      <input id="sp-note" name="note" type="text" maxLength={60} placeholder="Christmas Eve" />
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Add this day"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function ChangeDatesForm({ id, start, end, hasEmail }: { id: string; start: string; end: string; hasEmail: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeHireDates, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <input type="hidden" name="id" value={id} />
      <div className="own-row">
        <div><label htmlFor={`cd-s-${id}`}>First day</label><input id={`cd-s-${id}`} name="start" type="date" required defaultValue={start} /></div>
        <div><label htmlFor={`cd-e-${id}`}>Last day</label><input id={`cd-e-${id}`} name="end" type="date" required defaultValue={end} /></div>
      </div>
      {hasEmail && <label className="own-check"><input type="checkbox" name="tell" defaultChecked /> Email the customer the new dates</label>}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Change the dates"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

export function PhoneBookingForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addPhoneBooking, undefined);
  const ref = useResetOnOk(state);
  const [mode, setMode] = useState("collect");
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form">
      <div className="own-row">
        <div><label htmlFor="pb-name">Customer name</label><input id="pb-name" name="name" type="text" maxLength={80} required /></div>
        <div><label htmlFor="pb-phone">Phone</label><input id="pb-phone" name="phone" type="tel" maxLength={30} /></div>
      </div>
      <label htmlFor="pb-email">Email (optional, so we can send the confirmation)</label>
      <input id="pb-email" name="email" type="email" maxLength={120} />
      <div className="own-row">
        <div><label htmlFor="pb-start">First day</label><input id="pb-start" name="start" type="date" required /></div>
        <div><label htmlFor="pb-end">Last day (empty for one day)</label><input id="pb-end" name="end" type="date" /></div>
      </div>
      <label htmlFor="pb-mode">Delivery or collection</label>
      <select id="pb-mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="collect">They collect from the shop</option>
        <option value="deliver">We deliver</option>
      </select>
      {mode === "deliver" && (<><label htmlFor="pb-addr">Address to deliver to</label><textarea id="pb-addr" name="address" rows={2} maxLength={200} /></>)}
      <label htmlFor="pb-notes">Notes (optional)</label>
      <textarea id="pb-notes" name="notes" rows={2} maxLength={500} />
      <label className="own-check"><input type="checkbox" name="tell" defaultChecked /> Email them a confirmation (needs an email above)</label>
      <button className="btn" type="submit" disabled={pending}>{pending ? "Adding…" : "Add the booking"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}


export function ZonesForm({ zones, fallback }: { zones: { name: string; postcodes: string[]; price: number | null; freeOver: number | null }[]; fallback: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveZones, undefined);
  const rows = zones.length ? zones : fallback.length ? [{ name: "Local delivery", postcodes: fallback, price: null, freeOver: null }] : [];
  return (
    <form onSubmit={keep(action)} className="own-form">
      {[0, 1, 2, 3].map((i) => {
        const z = rows[i];
        return (
          <fieldset key={i} style={{ border: "1px solid var(--line, #d8c9a8)", borderRadius: ".6rem", padding: ".8rem", display: "grid", gap: ".4rem" }}>
            <legend><b>Zone {i + 1}</b>{i > 0 ? " (leave empty if not needed)" : ""}</legend>
            <label htmlFor={`z-n-${i}`}>Name, for example Milngavie</label>
            <input id={`z-n-${i}`} name={`name${i + 1}`} type="text" maxLength={40} defaultValue={z?.name ?? ""} />
            <div className="own-row">
              <div><label htmlFor={`z-p-${i}`}>Delivery charge, in pounds (0 is free)</label><input id={`z-p-${i}`} name={`price${i + 1}`} inputMode="decimal" defaultValue={z?.price ?? ""} /></div>
              <div><label htmlFor={`z-f-${i}`}>Free over (optional)</label><input id={`z-f-${i}`} name={`free${i + 1}`} inputMode="decimal" defaultValue={z?.freeOver ?? ""} /></div>
            </div>
            <label htmlFor={`z-c-${i}`}>Postcodes, one per line</label>
            <textarea id={`z-c-${i}`} name={`postcodes${i + 1}`} rows={4} defaultValue={(z?.postcodes ?? []).join("\n")} />
          </fieldset>
        );
      })}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Save delivery zones"}</button>
      <p role="status" className={state?.error ? "own-err" : "own-ok"}>{state?.error || state?.message}</p>
    </form>
  );
}

/** Gift vouchers: one row per amount (change or remove it), a row to add an amount, or a button to set them up. */
export function VoucherSetupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVoucher, undefined);
  return (
    <form onSubmit={keep(action)} className="own-form">
      <button className="btn dk sm" name="intent" value="setup" type="submit" disabled={pending}>Set up gift vouchers (£16, £32, £48, £64, £80)</button>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}

export function VoucherAmountForm({ productId, variantId, price }: { productId: string; variantId?: string; price?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVoucher, undefined);
  const id = `gv-${variantId ? variantId.split("/").pop() : "new"}`;
  const ref = useResetOnOk(state, !variantId);
  return (
    <form ref={ref} onSubmit={keep(action)} className="own-form" style={{ display: "flex", gap: ".5rem", alignItems: "end", flexWrap: "wrap" }}>
      <input type="hidden" name="productId" value={productId} />
      {variantId && <input type="hidden" name="variantId" value={variantId} />}
      <div><label htmlFor={`${id}-p`}>{variantId ? "Amount £" : "New amount £"}</label><input id={`${id}-p`} name="price" inputMode="decimal" defaultValue={price ? String(Number(price)) : ""} style={{ maxWidth: "7rem" }} /></div>
      <button className="btn dk sm" name="intent" value={variantId ? "save" : "add"} type="submit" disabled={pending}>{variantId ? "Save" : "Add amount"}</button>
      {variantId && <button className="btn del sm" name="intent" value="remove" type="submit" disabled={pending} onClick={(e) => { if (!window.confirm("Remove this gift voucher amount?")) e.preventDefault(); }}>Remove</button>}
      <p role="alert" className="own-err" style={{ flexBasis: "100%" }}>{state?.error}</p>
      {state?.message && <p role="status" style={{ flexBasis: "100%" }}><b>{state.message}</b></p>}
    </form>
  );
}

/** Keezer sales: every detail customers see on the Buy a keezer page. */
export function KeezerSaleForm({ values, onSale }: { values: { name: string; price: number; depositPercent: number; leadWeeks: number; warrantyYears: number; servicePlanFrom: number | null; membership: string; delivery: string; description: string }; onSale: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveKeezerSale, undefined);
  const f = (k: string, label: string, v: string | number, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={`kz-${k}`}>{label}</label><input id={`kz-${k}`} name={k} defaultValue={String(v)} {...extra} /></div>
  );
  return (
    <form onSubmit={keep(action)} className="own-form" key={JSON.stringify(values)}>
      <div className="own-row">
        {f("name", "Name", values.name, { maxLength: 60 })}
        {f("price", "Full price £", values.price, { inputMode: "decimal" })}
        {f("depositPercent", "Deposit paid online %", values.depositPercent, { inputMode: "decimal" })}
      </div>
      <div className="own-row">
        {f("leadWeeks", "Delivery in about (weeks)", values.leadWeeks, { inputMode: "numeric" })}
        {f("warrantyYears", "Warranty (years)", values.warrantyYears, { inputMode: "numeric" })}
        {f("servicePlanFrom", "Service plan from £ a month (leave empty to hide)", values.servicePlanFrom ?? "", { inputMode: "decimal" })}
      </div>
      <label htmlFor="kz-description">What it is</label>
      <textarea id="kz-description" name="description" rows={2} maxLength={600} defaultValue={values.description} />
      <label htmlFor="kz-membership">Beer club membership</label>
      <textarea id="kz-membership" name="membership" rows={2} maxLength={300} defaultValue={values.membership} />
      <label htmlFor="kz-delivery">Delivery</label>
      <textarea id="kz-delivery" name="delivery" rows={2} maxLength={300} defaultValue={values.delivery} />
      <label htmlFor="kz-photo">Photo (JPG, PNG or WebP, under 4 MB; a new one replaces the old)</label>
      <input id="kz-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", marginTop: ".6rem" }}>
        <button className="btn dk sm" name="intent" value="save" type="submit" disabled={pending}>Save</button>
        {!onSale && <button className="btn sm" name="intent" value="setup" type="submit" disabled={pending}>Save and put it on sale</button>}
      </div>
      <p role="alert" className="own-err">{state?.error}</p>
      {state?.message && <p role="status"><b>{state.message}</b></p>}
    </form>
  );
}
