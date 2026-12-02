"use client";

import { useActionState, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { bookMeal, type MealState } from "@/app/meal-deal/actions";

type Props = { siteKey: string | null; earliest: string; latest: string; capacity: number; price: number; slotsByDay: Record<string, { slot: string; label: string }[]> };

export function MealBooking({ siteKey, earliest, latest, capacity, price, slotsByDay }: Props) {
  const [state, action, pending] = useActionState<MealState, FormData>(bookMeal, undefined);
  const [date, setDate] = useState("");
  // closed days have no times; the server checks everything again
  const dow = date ? (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7 : -1;
  const slots = dow >= 0 ? slotsByDay[String(dow)] || [] : [];
  if (state?.ok) {
    return (
      <div className="hire-done" role="status">
        <h2 className="h3">You are booked</h2>
        <p>{state.ref ? <>Your reference is <b>{state.ref}</b>. </> : null}We have emailed you the details. Nothing has been charged on the website.</p>
      </div>
    );
  }
  return (
    <form action={action} className="own-form hire-form">
      <label htmlFor="m-date">Date</label>
      <input id="m-date" name="date" type="date" min={earliest} max={latest} value={date} onChange={(e) => setDate(e.target.value)} required />
      <label htmlFor="m-slot">Time</label>
      <select id="m-slot" name="slot" required disabled={!slots.length}>
        {slots.length ? slots.map((s) => <option key={s.slot} value={s.slot}>{s.label}</option>) : <option value="">{date ? "Closed that day, pick another" : "Pick a date first"}</option>}
      </select>
      <label htmlFor="m-people">How many people (up to {capacity})</label>
      <input id="m-people" name="people" type="number" min={1} max={capacity} defaultValue={2} required />
      <label htmlFor="m-name">Name</label>
      <input id="m-name" name="name" type="text" autoComplete="name" maxLength={80} required />
      <div className="own-row">
        <div><label htmlFor="m-email">Email</label><input id="m-email" name="email" type="email" autoComplete="email" required /></div>
        <div><label htmlFor="m-phone">Phone</label><input id="m-phone" name="phone" type="tel" autoComplete="tel" required /></div>
      </div>
      <label htmlFor="m-notes">Anything we should know? (optional)</label>
      <textarea id="m-notes" name="notes" rows={2} maxLength={300} placeholder="Allergies, a birthday, a high chair" />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <p className="note-s">The meal deal is a pie, charcuterie and any 3 drinks, £{price} each. This books your seats. Nothing is charged on the website.</p>
      <button className="btn" type="submit" disabled={pending || !slots.length}>{pending ? "Booking…" : "Book my table"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
