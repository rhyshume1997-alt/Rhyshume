import { addDays } from "@/lib/london";

/**
 * Keezer hire: the rules, in one pure place (no storage, no network), so the page, the booking action, the owners tool and the tests
 * all agree. A keezer is a freezer converted to serve draught beer.
 *
 * MICHAEL HAS NOT SUPPLIED ANY PRICE OR RULE YET. Every money value below is null and every rule below is a stated default, so the site
 * shows "confirmed when we reply" instead of a made-up figure. Fill the nulls in when he decides. Nothing is guessed.
 *
 * How a hire runs (this is the process the site is built around; Michael confirms it):
 *  1. The customer picks dates and says deliver or collect. That is a REQUEST. Nothing is charged on the website.
 *  2. The shop confirms (or declines) by phone or email and agrees the deposit and the price.
 *  3. The keezer is delivered before the start date, or collected from the shop.
 *  4. The customer is charged for what they actually use (pints poured, counted when the keezer comes back).
 *  5. The shop collects it after the end date, and the final amount is settled.
 */
export const HIRE = {
  /** How many keezers there are to hire. Default 1. Change when there are more. */
  keezers: 1,
  /** Pounds. null means "not decided": the page says it is confirmed when we reply. */
  pricePerDay: null as number | null,
  deposit: null as number | null,
  /** Charge per pint poured: "charging for what customers use". */
  pricePerPint: null as number | null,
  deliveryFee: null as number | null,
  /** Michael's notes mention commission. Who it is paid to and on what is NOT supplied, so it is a note for the owners screen only and is never calculated. */
  commissionNote: null as string | null,
  /** Shortest and longest hire, in days, counting the first and last day. */
  minDays: 1,
  maxDays: 7,
  /** The earliest start is this many days after today. */
  leadDays: 2,
  /** How far ahead a hire can be requested. */
  horizonDays: 180,
  /** Days a keezer is unavailable after a hire ends (collection and cleaning). 0 until Michael says. */
  turnaroundDays: 0,
} as const;

export type HireStatus = "requested" | "confirmed" | "collected" | "completed" | "declined" | "cancelled";
export type HireMode = "deliver" | "collect";

export type HireBooking = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** First and last day of the hire, YYYY-MM-DD, both included. */
  start: string;
  end: string;
  mode: HireMode;
  /** Delivery address, or "". */
  address: string;
  notes: string;
  status: HireStatus;
  createdAt: string;
  /** Filled in when the keezer comes back. */
  pints?: number | null;
  /** The final amount worked out when it was settled, in pounds. */
  settled?: number | null;
  /** Set once the day-before reminder has gone, so it is never sent twice. */
  reminded?: boolean;
};

/** Statuses that keep a keezer for those dates. A request holds the dates until the shop answers, so two people cannot ask for the same days. */
export const HOLDING: HireStatus[] = ["requested", "confirmed", "collected"];

export const STATUS_LABEL: Record<HireStatus, string> = {
  requested: "Asked for",
  confirmed: "Confirmed",
  collected: "Out with customer",
  completed: "Done",
  declined: "Declined",
  cancelled: "Cancelled",
};

const isKey = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T12:00:00Z`).getTime()) && new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s;
export const isDateKey = isKey;

/** Days from a to b (b - a) as a whole number. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

/** Every date key from start to end, both included. Capped so a bad input cannot loop for ever. */
export function eachDay(start: string, end: string): string[] {
  const n = daysBetween(start, end);
  if (!(n >= 0) || n > 400) return [];
  return Array.from({ length: n + 1 }, (_, i) => addDays(start, i));
}

/** The days a booking keeps the keezer for, including the turnaround after it. */
function heldDays(b: Pick<HireBooking, "start" | "end">): string[] {
  return eachDay(b.start, addDays(b.end, HIRE.turnaroundDays));
}

/** For each date, how many keezers are already held. */
export function heldCount(bookings: HireBooking[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const b of bookings) {
    if (!HOLDING.includes(b.status)) continue;
    for (const d of heldDays(b)) m.set(d, (m.get(d) || 0) + 1);
  }
  return m;
}

/** The dates with no keezer left, for the calendar. */
export function fullDays(bookings: HireBooking[], keezers: number = HIRE.keezers): string[] {
  return [...heldCount(bookings)].filter(([, n]) => n >= keezers).map(([d]) => d).sort();
}

/** Every day inside the blocked ranges (days the shop cannot hire the keezer out: holidays, away). */
export function blockedDays(ranges: { from: string; to: string }[]): string[] {
  return ranges.flatMap((r) => eachDay(r.from, r.to));
}

export type HireInput = { start: string; end: string; mode: string; name: string; email: string | null; phone: string; address: string };

/** The first problem with a request, in plain words, or null when it can go ahead. `today` is the shop's date. */
export function checkRequest(i: HireInput, today: string, bookings: HireBooking[], keezers: number = HIRE.keezers): string | null {
  if (!isKey(i.start) || !isKey(i.end)) return "Choose your first and last day on the calendar.";
  if (i.end < i.start) return "The last day cannot be before the first day.";
  const days = daysBetween(i.start, i.end) + 1;
  if (days < HIRE.minDays) return `The shortest hire is ${HIRE.minDays} ${HIRE.minDays === 1 ? "day" : "days"}.`;
  if (days > HIRE.maxDays) return `The longest hire online is ${HIRE.maxDays} days. For longer, please call the shop.`;
  if (i.start < addDays(today, HIRE.leadDays)) return `We need at least ${HIRE.leadDays} days notice. Please choose a later start.`;
  if (i.start > addDays(today, HIRE.horizonDays)) return "That is further ahead than we take bookings. Please choose an earlier date.";
  if (i.mode !== "deliver" && i.mode !== "collect") return "Choose delivery or collection.";
  if (i.name.trim().length < 2) return "Please tell us your name.";
  if (!i.email) return "Please give an email address we can reach you on.";
  if (i.phone.replace(/\D/g, "").length < 9) return "Please give a phone number we can reach you on.";
  if (i.mode === "deliver" && i.address.trim().length < 8) return "Please give the address to deliver to.";
  const held = heldCount(bookings);
  const clash = eachDay(i.start, i.end).find((d) => (held.get(d) || 0) >= keezers);
  if (clash) return "Sorry, the keezer is already booked for one of those days. Please choose different dates.";
  return null;
}

const pence = (n: number) => Math.round(n * 100) / 100;

export type Line = { label: string; amount: number | null };

/** What a hire will cost, from the prices in HIRE. A null amount means "confirmed when we reply". Never guesses. */
export function estimate(b: Pick<HireBooking, "start" | "end" | "mode">, cfg: { pricePerDay: number | null; deposit: number | null; deliveryFee: number | null } = HIRE): { days: number; lines: Line[]; total: number | null } {
  const days = Math.max(0, daysBetween(b.start, b.end) + 1);
  const lines: Line[] = [{ label: `Keezer hire, ${days} ${days === 1 ? "day" : "days"}`, amount: cfg.pricePerDay === null ? null : pence(cfg.pricePerDay * days) }];
  if (b.mode === "deliver") lines.push({ label: "Delivery before your date, and collection after", amount: cfg.deliveryFee });
  const total = lines.every((l) => l.amount !== null) ? pence(lines.reduce((a, l) => a + (l.amount as number), 0)) : null;
  return { days, lines, total };
}

export type Settlement = { lines: Line[]; deposit: number | null; due: number | null };

/**
 * The final bill when the keezer comes back: hire, delivery, plus pints poured x the pint price, less the deposit already paid.
 * due is negative when the deposit is more than the bill (money to give back). null when any price is not set, never a guess.
 * Pints must be a whole number of at least 0.
 */
export function settle(b: Pick<HireBooking, "start" | "end" | "mode">, pints: number, cfg: { pricePerDay: number | null; deposit: number | null; deliveryFee: number | null; pricePerPint: number | null } = HIRE): Settlement {
  const base = estimate(b, cfg);
  const used = Number.isInteger(pints) && pints >= 0 ? pints : NaN;
  const usage: Line = { label: `Beer poured, ${Number.isFinite(used) ? used : "?"} ${used === 1 ? "pint" : "pints"}`, amount: cfg.pricePerPint === null || !Number.isFinite(used) ? null : pence(cfg.pricePerPint * used) };
  const lines = [...base.lines, usage];
  const known = lines.every((l) => l.amount !== null);
  const bill = known ? pence(lines.reduce((a, l) => a + (l.amount as number), 0)) : null;
  const due = bill === null ? null : pence(bill - (cfg.deposit ?? 0));
  return { lines, deposit: cfg.deposit, due };
}
