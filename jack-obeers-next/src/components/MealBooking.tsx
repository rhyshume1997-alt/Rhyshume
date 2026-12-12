"use client";

import { useActionState, useEffect, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { bookMeal, mealDay, type DaySlots, type MealState } from "@/app/meal-deal/actions";

type Props = { siteKey: string | null; earliest: string; latest: string; capacity: number; price: number; slotsByDay: Record<string, { slot: string; label: string }[]>; /** Christmas functions use the same booking, marked so the shop can tell them apart */ occasion?: "christmas" };

export function MealBooking({ siteKey, earliest, latest, capacity, price, occasion }: Props) {
  const [state, action, pending] = useActionState<MealState, FormData>(bookMeal, undefined);
  const [date, setDate] = useState("");
  const [day, setDay] = useState<DaySlots | null>(null);
  const [slot, setSlot] = useState("");
  const [people, setPeople] = useState(2);
  // seats left come from the server each time the date changes (and again after a booking attempt), so they are never stale
  useEffect(() => {
    if (!date) { setDay(null); setSlot(""); return; }
    let live = true;
    mealDay(date).then((d) => { if (live) { setDay(d); setSlot((cur) => (d.slots.find((x) => x.slot === cur && x.left > 0) ? cur : d.slots.find((x) => x.left > 0)?.slot || "")); } });
    return () => { live = false; };
  }, [date, state]);
  const slots = day?.slots || [];
  const left = slots.find((x) => x.slot === slot)?.left ?? capacity;
  const max = Math.max(1, Math.min(capacity, left));
  const shownPeople = Math.min(people, max);
  const allFull = !!day && slots.length > 0 && slots.every((x) => x.left <= 0);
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
      {occasion ? <input type="hidden" name="occasion" value={occasion} /> : null}
      <label htmlFor="m-date">Date</label>
      <input id="m-date" name="date" type="date" min={earliest} max={latest} value={date} onChange={(e) => setDate(e.target.value)} required />
      <label htmlFor="m-slot">Time</label>
      <select id="m-slot" name="slot" required disabled={!slots.length} value={slot} onChange={(e) => setSlot(e.target.value)}>
        {slots.length ? slots.map((s) => <option key={s.slot} value={s.slot} disabled={s.left <= 0}>{s.label}{s.left <= 0 ? ", full" : s.left <= 4 ? `, only ${s.left} ${s.left === 1 ? "seat" : "seats"} left` : `, ${s.left} seats left`}</option>) : <option value="">{!date ? "Pick a date first" : !day ? "Checking times…" : day.closed ? "Closed that day, pick another" : "No times to show, please call the shop"}</option>}
      </select>
      {allFull ? <p className="note-s">Every time that day is full. Please pick another day.</p> : null}
      <label htmlFor="m-people">How many people</label>
      <select id="m-people" name="people" required value={shownPeople} onChange={(e) => setPeople(Number(e.target.value))}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "person" : "people"}</option>)}
      </select>
      <p className="note-s">More than {capacity}? Please call the shop.</p>
      <label htmlFor="m-name">Name</label>
      <input id="m-name" name="name" type="text" autoComplete="name" maxLength={80} required />
      <div className="own-row">
        <div><label htmlFor="m-email">Email</label><input id="m-email" name="email" type="email" autoComplete="email" required /></div>
        <div><label htmlFor="m-phone">Phone</label><input id="m-phone" name="phone" type="tel" autoComplete="tel" required /></div>
      </div>
      <label htmlFor="m-notes">Anything we should know? (optional)</label>
      <textarea id="m-notes" name="notes" rows={2} maxLength={300} placeholder="Allergies, a birthday, a high chair" />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <p className="note-s">{occasion === "christmas" ? "A Christmas function is a charcuterie board, a Christmas pie and any 3 drinks" : "The meal deal is a pie, charcuterie and any 3 drinks from the wall or fridge"}, £{price} a head. This books your seats. Nothing is charged on the website.</p>
      <button className="btn" type="submit" disabled={pending || !slot}>{pending ? "Booking…" : occasion === "christmas" ? "Book my Christmas function" : "Book my table"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
