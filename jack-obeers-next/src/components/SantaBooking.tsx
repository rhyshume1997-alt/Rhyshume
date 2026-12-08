"use client";

import { useActionState, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { bookSanta, paySanta, type SantaState } from "@/app/santa/actions";
import { SANTA } from "@/lib/santa";

const dateName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function SantaBooking({ siteKey, today, online = false }: { siteKey: string | null; today: string; online?: boolean }) {
  const [state, action, pending] = useActionState<SantaState, FormData>(online ? paySanta : bookSanta, undefined);
  const [q, setQ] = useState<Record<string, number>>({ visit: 0, kids: 1, parents: 0 });
  const total = SANTA.tickets.reduce((n, t) => n + t.price * (q[t.key] || 0), 0);
  const dates = SANTA.dates.filter((d) => d >= today);
  if (state?.ok) {
    return (
      <div className="hire-done" role="status">
        <h2 className="h3">We have your request</h2>
        <p>{state.ref ? <>Your reference is <b>{state.ref}</b>. </> : null}We have emailed you the details. Full payment is needed to secure your places, and nothing has been charged on the website. We will be in touch about payment.</p>
      </div>
    );
  }
  if (!dates.length) return <p>Both Santa lunches have now passed. Join the newsletter to hear about the next one.</p>;
  return (
    <form action={action} className="own-form hire-form">
      <label htmlFor="s-date">Day</label>
      <select id="s-date" name="date" required>{dates.map((d) => <option key={d} value={d}>{dateName(d)}</option>)}</select>
      <label htmlFor="s-slot">Time</label>
      <select id="s-slot" name="slot" required>{SANTA.slots.map((s) => <option key={s.slot} value={s.slot}>{s.label}</option>)}</select>
      {SANTA.tickets.map((t) => (
        <div key={t.key}>
          <label htmlFor={`s-${t.key}`}>{t.name}, £{t.price.toFixed(2)} each</label>
          <input id={`s-${t.key}`} name={`q_${t.key}`} type="number" min={0} max={SANTA.maxPerType} value={q[t.key]} onChange={(e) => setQ({ ...q, [t.key]: Math.max(0, Math.min(SANTA.maxPerType, Number(e.target.value) || 0)) })} />
        </div>
      ))}
      <p className="note-s" role="status"><b>Total: £{total.toFixed(2)}</b></p>
      {!online && (
        <>
          <label htmlFor="s-name">Name</label>
          <input id="s-name" name="name" type="text" autoComplete="name" maxLength={80} required />
          <div className="own-row">
            <div><label htmlFor="s-email">Email</label><input id="s-email" name="email" type="email" autoComplete="email" required /></div>
            <div><label htmlFor="s-phone">Phone</label><input id="s-phone" name="phone" type="tel" autoComplete="tel" required /></div>
          </div>
        </>
      )}
      <label htmlFor="s-notes">Children&rsquo;s names and ages, allergies (optional)</label>
      <textarea id="s-notes" name="notes" rows={3} maxLength={400} />
      {online && (q.parents || 0) > 0 && (
        <label className="check"><input type="checkbox" name="age" required /> I confirm I&rsquo;m 18 or over. Photo ID may be asked for with the drink.</label>
      )}
      <SpamGuard siteKey={siteKey} resetKey={state} />
      {online ? (
        <p className="note-s">Booking is essential and full payment secures your places. You pay on the next page, which is Shopify&rsquo;s secure checkout. Your email and phone are asked for there.</p>
      ) : (
        <p className="note-s">Booking is essential and full payment is needed to secure your places. This sends your request. Nothing is charged on the website, and we will be in touch about payment.</p>
      )}
      <button className="btn" type="submit" disabled={pending || total <= 0}>{pending ? (online ? "Taking you to checkout…" : "Sending…") : online ? "Continue to payment" : "Request my places"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
