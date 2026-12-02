import { HOURS } from "@/lib/brand";
import { addDays } from "@/lib/london";

/** Opening hours, one entry per day. A day with no times is closed. Safe to use in the browser. */
export type DayHours = { day: string; from: string | null; to: string | null };

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const DEFAULT_HOURS: DayHours[] = HOURS.map((h) => ({ day: h.day, from: h.open ? "11:00" : null, to: h.open ? "19:00" : null }));

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function cleanHours(raw: unknown): DayHours[] | null {
  if (!Array.isArray(raw)) return null;
  const out = DAYS.map((day) => {
    const r = (raw as Record<string, unknown>[]).find((x) => x?.day === day);
    const from = typeof r?.from === "string" && TIME.test(r.from) ? r.from : null;
    const to = typeof r?.to === "string" && TIME.test(r.to) ? r.to : null;
    return from && to && mins(from) < mins(to) ? { day, from, to } : { day, from: null, to: null };
  });
  return out;
}

/** "7pm", "7:30pm" */
export function clock12(t: string): string {
  const h = Number(t.slice(0, 2)), m = t.slice(3, 5);
  return `${h % 12 === 0 ? 12 : h % 12}${m === "00" ? "" : ":" + m}${h >= 12 ? "pm" : "am"}`;
}

/** "11am to 7pm", or null when closed. */
export function label(d: DayHours): string | null {
  return d.from && d.to ? `${clock12(d.from)} to ${clock12(d.to)}` : null;
}

export { mins as minutesOf };

/** One day that differs from the usual week (Christmas Day, a bank holiday, a private event). Dropped automatically once it has passed. */
export type Special = { date: string; from: string | null; to: string | null; note: string };

const KEY = /^\d{4}-\d{2}-\d{2}$/;

export function cleanSpecial(raw: unknown): Special[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Special[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const date = typeof r?.date === "string" && KEY.test(r.date) && new Date(`${r.date}T12:00:00Z`).toISOString().slice(0, 10) === r.date ? r.date : "";
    if (!date || seen.has(date)) continue;
    const from = typeof r.from === "string" && TIME.test(r.from) ? r.from : null;
    const to = typeof r.to === "string" && TIME.test(r.to) ? r.to : null;
    const open = from && to && mins(from) < mins(to);
    seen.add(date);
    out.push({ date, from: open ? from : null, to: open ? to : null, note: typeof r.note === "string" ? r.note.trim().slice(0, 60) : "" });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 40);
}

const weekdayOf = (key: string) => DAYS[(new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7];

/** The usual week, with any special day in the next 7 days swapped in on its weekday, so the site shows what is true this week. */
export function applySpecial(weekly: DayHours[], special: Special[], today: string): DayHours[] {
  const next = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  return weekly.map((d) => {
    const key = next.find((k) => weekdayOf(k) === d.day);
    const s = key ? special.find((x) => x.date === key) : undefined;
    return s ? { day: d.day, from: s.from, to: s.to } : d;
  });
}
