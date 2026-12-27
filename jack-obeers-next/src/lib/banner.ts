/**
 * The site banner's end date. A banner can say until when it shows; one that names a day over Christmas and New Year
 * (Christmas Eve, Christmas Day, Boxing Day, Hogmanay, New Year's Eve or Day) ends after that day by itself, worked out from when it was saved.
 */
export type Banner = { text: string; on: boolean; until?: string | null; saved?: string | null };

const DAYS: [RegExp, string][] = [
  [/christmas eve/i, "12-24"],
  [/christmas day|\bxmas day/i, "12-25"],
  [/boxing day/i, "12-26"],
  [/hogmanay|new year'?s eve|new year’s eve/i, "12-31"],
  [/new year'?s day|new year’s day/i, "01-01"],
];

const ymd = /^\d{4}-\d{2}-\d{2}$/;

/** The day a banner naming a holiday ends: that holiday's next date on or after the day it was saved. Null when it names none. */
export function holidayEnd(text: string, saved: string): string | null {
  const year = Number(saved.slice(0, 4));
  const ends = DAYS.filter(([re]) => re.test(text)).map(([, md]) => {
    const d = `${year}-${md}`;
    return d >= saved ? d : `${year + 1}-${md}`;
  });
  return ends.length ? ends.sort().at(-1)! : null;
}

/** Whether visitors see the banner today (a London date, YYYY-MM-DD). */
export function bannerShowing(b: Banner | null, today: string): boolean {
  if (!b || !b.on || !b.text) return false;
  const until = b.until && ymd.test(b.until) ? b.until : holidayEnd(b.text, b.saved && ymd.test(b.saved) ? b.saved : LEGACY_SAVED);
  return !until || today <= until;
}

/** Banners saved before dates were recorded were set up for Christmas 2026. */
export const LEGACY_SAVED = "2026-12-01";
