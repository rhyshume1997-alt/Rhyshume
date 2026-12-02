"use client";

import { useActionState, useMemo, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { requestHire, type HireState } from "@/app/keezer-hire/actions";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const key = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

type Props = {
  siteKey: string | null;
  today: string;
  earliest: string;
  latest: string;
  maxDays: number;
  full: string[];
};

export function HireBooking({ siteKey, today, earliest, latest, maxDays, full }: Props) {
  const [state, action, pending] = useActionState<HireState, FormData>(requestHire, undefined);
  const fullSet = useMemo(() => new Set(full), [full]);
  const [y0, m0] = today.split("-").map(Number);
  const [view, setView] = useState({ y: y0, m: m0 - 1 });
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [mode, setMode] = useState<"deliver" | "collect">("deliver");

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => key(view.y, view.m, i + 1))];

  const blockedBetween = (a: string, b: string) => {
    for (let t = Date.parse(a + "T12:00:00Z"); t <= Date.parse(b + "T12:00:00Z"); t += 86_400_000) {
      if (fullSet.has(new Date(t).toISOString().slice(0, 10))) return true;
    }
    return false;
  };
  const span = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86_400_000) + 1;

  function pick(d: string) {
    if (!start || (start && end)) { setStart(d); setEnd(""); return; }
    if (d < start) { setStart(d); return; }
    if (span(start, d) > maxDays || blockedBetween(start, d)) { setStart(d); setEnd(""); return; }
    setEnd(d);
  }
  const disabled = (d: string) => d < earliest || d > latest || fullSet.has(d);
  const inRange = (d: string) => !!start && !!end && d >= start && d <= end;
  const label = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  if (state?.ok) {
    return (
      <div className="hire-done" role="status">
        <h2 className="h3">Thanks, we have your request</h2>
        <p>{state.ref ? <>Your reference is <b>{state.ref}</b>. </> : null}This is a request, not a booking yet, and nothing has been charged. We will reply by phone or email to confirm the dates, the price and the deposit.</p>
        <p>Need us sooner? Call the shop on <a href="tel:07405480950">07405 480950</a>.</p>
      </div>
    );
  }

  return (
    <form action={action} className="own-form hire-form">
      <input type="hidden" name="start" value={start} />
      <input type="hidden" name="end" value={end || start} />
      <h2 className="h3">1. Pick your dates</h2>
      <div className="hire-cal" role="group" aria-label="Calendar">
        <div className="hire-nav">
          <button type="button" className="btn ghost on-cream sm" onClick={() => setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }))} aria-label="Previous month">‹</button>
          <b>{MONTHS[view.m]} {view.y}</b>
          <button type="button" className="btn ghost on-cream sm" onClick={() => setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }))} aria-label="Next month">›</button>
        </div>
        <div className="hire-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <span key={w} className="hire-dow">{w}</span>)}
          {cells.map((d, i) =>
            d === null ? <span key={`e${i}`} /> : (
              <button
                key={d}
                type="button"
                disabled={disabled(d)}
                className={`hire-day${d === start || d === end ? " on" : ""}${inRange(d) ? " in" : ""}${fullSet.has(d) ? " full" : ""}`}
                aria-pressed={d === start || d === end}
                aria-label={`${label(d)}${fullSet.has(d) ? ", already booked" : ""}`}
                onClick={() => pick(d)}
              >
                {Number(d.slice(8))}
              </button>
            ),
          )}
        </div>
        <p className="note-s">Crossed out days are already booked. Tap your first day, then your last day. Up to {maxDays} days online.</p>
      </div>
      <p role="status" className="hire-pick">{start ? (end && end !== start ? `${label(start)} to ${label(end)}, ${span(start, end)} days` : `${label(start)}, 1 day. Tap another day to hire for longer.`) : "No dates chosen yet."}</p>

      <h2 className="h3">2. Delivery or collection</h2>
      <fieldset className="hire-mode">
        <label><input type="radio" name="mode" value="deliver" checked={mode === "deliver"} onChange={() => setMode("deliver")} /> We bring it to you before your date, and collect it after</label>
        <label><input type="radio" name="mode" value="collect" checked={mode === "collect"} onChange={() => setMode("collect")} /> I will collect it from the shop myself</label>
      </fieldset>
      {mode === "deliver" && (
        <>
          <label htmlFor="h-addr">Delivery address</label>
          <textarea id="h-addr" name="address" rows={3} maxLength={200} required autoComplete="street-address" />
        </>
      )}

      <h2 className="h3">3. Your details</h2>
      <label htmlFor="h-name">Name</label>
      <input id="h-name" name="name" type="text" autoComplete="name" maxLength={80} required />
      <div className="own-row">
        <div><label htmlFor="h-email">Email</label><input id="h-email" name="email" type="email" autoComplete="email" required /></div>
        <div><label htmlFor="h-phone">Phone</label><input id="h-phone" name="phone" type="tel" autoComplete="tel" required /></div>
      </div>
      <label htmlFor="h-notes">Anything we should know? (optional)</label>
      <textarea id="h-notes" name="notes" rows={3} maxLength={500} placeholder="What the occasion is, which beers you have in mind" />

      <SpamGuard siteKey={siteKey} resetKey={state} />
      <p className="note-s">This sends a request. Nothing is charged on the website. We confirm the price, deposit and times with you first.</p>
      <button className="btn" type="submit" disabled={pending || !start}>{pending ? "Sending…" : "Send my request"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
