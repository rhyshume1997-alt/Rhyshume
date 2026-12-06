import type { DayHours, Special } from "@/lib/hours";

/**
 * The meal deal table booking (pie, charcuterie and any 3 drinks, £35). Rules are Michael's, 2 Dec 2026:
 * 8 covers inside, a 2 hour window, from opening until the 7pm close, the last booking typically 5pm.
 * Pure rules only, no storage. Whether people pay online or in the shop is NOT decided, so nothing here takes or promises payment.
 */
export const MEAL = { price: 35, capacity: 8, windowHours: 2, leadDays: 0, horizonDays: 60 } as const;

export type MealBooking = { id: string; name: string; email: string; phone: string; date: string; slot: string; people: number; notes: string; createdAt: string; reminded?: boolean };

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** "13:00" to "1pm to 3pm". */
export function slotLabel(slot: string): string {
  const c = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""}${h >= 12 ? "pm" : "am"}`; };
  const s = mins(slot);
  return `${c(s)} to ${c(s + MEAL.windowHours * 60)}`;
}

/** The start times offered on a day: every 2 hours from opening, while the whole window fits before closing. Closed day: none. */
export function slotsFor(date: string, weekly: DayHours[], special: Special[]): string[] {
  const sp = special.find((s) => s.date === date);
  const dow = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
  const day = sp ? { from: sp.from, to: sp.to } : weekly[dow];
  if (!day || !day.from || !day.to) return [];
  const out: string[] = [];
  for (let m = mins(day.from); m + MEAL.windowHours * 60 <= mins(day.to); m += MEAL.windowHours * 60) out.push(pad(m));
  return out;
}

export const seatsTaken = (list: MealBooking[], date: string, slot: string) => list.filter((b) => b.date === date && b.slot === slot).reduce((n, b) => n + b.people, 0);

/** A plain sentence for the first thing wrong, or null when the request can go ahead. */
export function checkMeal(i: { date: string; slot: string; people: number }, today: string, latest: string, weekly: DayHours[], special: Special[], existing: MealBooking[]): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date) || new Date(`${i.date}T12:00:00Z`).toISOString().slice(0, 10) !== i.date) return "Please pick a date.";
  if (i.date < today) return "That date has passed. Please pick another.";
  if (i.date > latest) return "That is too far ahead to book online. Please call the shop.";
  const slots = slotsFor(i.date, weekly, special);
  if (!slots.length) return "We are closed that day. Please pick another.";
  if (!slots.includes(i.slot)) return "Please choose one of the times shown.";
  if (!Number.isInteger(i.people) || i.people < 1) return "How many people is the table for?";
  if (i.people > MEAL.capacity) return `We seat up to ${MEAL.capacity} inside. For more, please call the shop.`;
  const left = MEAL.capacity - seatsTaken(existing, i.date, i.slot);
  if (left < i.people) return left <= 0 ? "That time is full. Please pick another time or day." : `Only ${left} ${left === 1 ? "seat is" : "seats are"} left at that time. Please pick another time or fewer people.`;
  return null;
}

/** Every time offered on a day with the seats still free, so the form can show "3 seats left" or "Full" before anyone books. */
export function availability(date: string, weekly: DayHours[], special: Special[], existing: MealBooking[]): { slot: string; label: string; left: number }[] {
  return slotsFor(date, weekly, special).map((slot) => ({ slot, label: slotLabel(slot), left: Math.max(0, MEAL.capacity - seatsTaken(existing, date, slot)) }));
}
