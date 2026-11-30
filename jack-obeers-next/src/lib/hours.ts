import { HOURS } from "@/lib/brand";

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
