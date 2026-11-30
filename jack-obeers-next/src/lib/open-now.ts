import { DEFAULT_HOURS, clock12, minutesOf, type DayHours } from "@/lib/hours";

/**
 * Is the shop open right now? Always works in UK time (Europe/London, so the clocks going back and forward are handled),
 * never the visitor's own clock. The hours are the ones the owners set on the owners page (or the built-in ones until they do).
 * Bank holidays are not known, so the Google listing stays the place to check.
 */
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ukNow(d: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return { day: DAY_NAMES.indexOf(get("weekday")), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export type Status = { open: boolean; text: string };

export function openStatus(now: Date = new Date(), hours: DayHours[] = DEFAULT_HOURS): Status {
  const { day, minutes } = ukNow(now);
  const on = (i: number) => hours.find((h) => h.day === DAY_NAMES[i]);
  const today = on(day);
  const todayOpen = today?.from && today?.to ? { from: minutesOf(today.from), to: minutesOf(today.to) } : null;
  if (todayOpen && minutes >= todayOpen.from && minutes < todayOpen.to) return { open: true, text: `Open now, closes ${clock12(today!.to!)}` };
  if (todayOpen && minutes < todayOpen.from) return { open: false, text: `Opens ${clock12(today!.from!)} today` };
  for (let i = 1; i <= 7; i++) {
    const next = (day + i) % 7;
    const n = on(next);
    if (n?.from && n?.to) return { open: false, text: `${todayOpen ? "" : "Closed today. "}Opens ${clock12(n.from)} ${DAY_NAMES[next]}` };
  }
  return { open: false, text: "Closed" };
}
