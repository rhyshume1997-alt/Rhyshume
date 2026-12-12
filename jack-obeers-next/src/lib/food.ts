import type { DayHours, Special } from "@/lib/hours";
import { LUNCH_DEAL, MENU } from "@/lib/menu";
import type { MenuContent } from "@/lib/site-content";
import type { Tap } from "@/lib/settings-store";

/**
 * Food orders for sitting in or collecting (takeaway). Pure rules and prices, no storage.
 * Only food is sold here. Wine, mulled wine and the Toodie are left out on purpose: alcohol needs the age check, which this form does not do.
 * Opening hours come from the shop's settings. The 30 minute lead time and the 30 minute stop before closing are working assumptions to confirm with Michael.
 */
export const FOOD = { leadMinutes: 30, stepMinutes: 15, closeBufferMinutes: 30, horizonDays: 7, maxPerLine: 10, maxItems: 30, maxTotalPence: 15000 } as const;

export type FoodItem = { id: string; group: string; name: string; option: string; note: string; pence: number; deliver?: boolean; takeaway?: boolean };
export type FoodMode = "collect" | "sit-in" | "deliver";
export type FoodPay = "arrival" | "online";
export const MODES: { id: FoodMode; label: string }[] = [
  { id: "collect", label: "Collect and take away" },
  { id: "sit-in", label: "Sit in" },
];
export const PAYS: { id: FoodPay; label: string }[] = [
  { id: "arrival", label: "Pay when I arrive" },
  { id: "online", label: "Pay online now" },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const toPence = (p: string) => Math.round(Number(p.replace(/[^0-9.]/g, "")) * 100);

/** Every food item that can be ordered, built from the menu so the prices can never drift apart. */
export const FOOD_ITEMS: FoodItem[] = [
  { id: "lunch-deal", group: "Lunch deal", name: `${LUNCH_DEAL.price} lunch deal`, option: LUNCH_DEAL.what[0].toUpperCase() + LUNCH_DEAL.what.slice(1), note: "Every day.", pence: toPence(LUNCH_DEAL.price) },
  ...MENU.filter((s) => s.id === "hot-food" || s.id === "boards").flatMap((s) =>
    s.lines.flatMap((l) => l.prices.map((p) => ({ id: slug(l.name + " " + (p.label || "")), group: s.title, name: l.name, option: p.label || "", note: l.note || "", pence: toPence(p.price) }))),
  ),
  { id: "garden-peas", group: "Hot food", name: "Garden peas", option: "Add to a hot dish", note: "", pence: 80 },
  { id: "mushy-peas", group: "Hot food", name: "Mushy peas", option: "Add to a hot dish", note: "", pence: 80 },
];
export const itemById = (id: string, items: FoodItem[] = FOOD_ITEMS): FoodItem | undefined => items.find((i) => i.id === id);

/** Food from the live menu, plus a bottle of anything on tap that Michael has marked for takeaway or delivery. */
export function buildOrderItems(menu: MenuContent, taps: Tap[]): FoodItem[] {
  const items: FoodItem[] = [];
  const seen = new Set<string>();
  const add = (item: FoodItem) => {
    let id = item.id;
    let n = 2;
    while (seen.has(id)) id = `${item.id}-${n++}`;
    seen.add(id);
    items.push({ ...item, id });
  };
  if (menu.lunch.on) {
    const pence = toPence(menu.lunch.price);
    if (pence > 0) add({ id: "lunch-deal", group: "Lunch deal", name: `${menu.lunch.price} lunch deal`, option: menu.lunch.what ? menu.lunch.what.charAt(0).toUpperCase() + menu.lunch.what.slice(1) : "", note: "Every day.", pence, deliver: true, takeaway: true });
  }
  for (const s of menu.sections) {
    if (!s.orderable) continue;
    for (const l of s.lines) {
      for (const p of l.prices) {
        const pence = toPence(p.price);
        if (pence > 0) add({ id: slug(l.name + " " + (p.label || "")), group: s.title, name: l.name, option: p.label || "", note: l.note || "", pence, deliver: true, takeaway: true });
      }
    }
    if (/peas/i.test(s.after) && !s.lines.some((l) => /peas/i.test(l.name))) {
      add({ id: "garden-peas", group: s.title, name: "Garden peas", option: "Add to a hot dish", note: "", pence: 80, deliver: true, takeaway: true });
      add({ id: "mushy-peas", group: s.title, name: "Mushy peas", option: "Add to a hot dish", note: "", pence: 80, deliver: true, takeaway: true });
    }
  }
  taps.forEach((t, i) => {
    const sizes: [string, number | null][] = [["250ml", t.p250], ["500ml", t.p500], ["1 litre", t.p1000]];
    for (const [label, price] of sizes) {
      if (price === null || price <= 0) continue;
      const deliver = t.deliver !== false;
      const takeaway = t.takeaway !== false;
      if (!deliver && !takeaway) continue;
      add({ id: `ontap-${slug(`${i} ${t.name} ${label}`)}`, group: "Beers on tap, filled to take away", name: t.name, option: label, note: [t.brewery, t.style].filter(Boolean).join(", "), pence: Math.round(price * 100), deliver, takeaway });
    }
  });
  return items;
}

/** Which lines a customer may order for this way of getting it. Sit in is food only. Collect is takeaway. Delivery is whatever Michael has marked. */
export function itemsForMode(items: FoodItem[], mode: string): FoodItem[] {
  if (mode === "deliver") return items.filter((i) => i.deliver !== false);
  if (mode === "collect") return items.filter((i) => i.takeaway !== false);
  if (mode === "sit-in") return items.filter((i) => !i.id.startsWith("ontap-"));
  return [];
}

export const money = (pence: number): string => `£${(pence / 100).toFixed(2)}`;

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const pad = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export function clock(t: string): string {
  const m = mins(t), h = Math.floor(m / 60), mm = m % 60;
  return `${h % 12 || 12}${mm ? ":" + String(mm).padStart(2, "0") : ""}${h >= 12 ? "pm" : "am"}`;
}

/** Minutes since midnight in London right now. */
export function londonMinutes(now: Date = new Date()): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  return Number(p.find((x) => x.type === "hour")?.value || 0) * 60 + Number(p.find((x) => x.type === "minute")?.value || 0);
}

/** Pickup or sit-in times offered on a day, every 15 minutes. nowMin is only given for today, to stop times that have passed. */
export function foodTimes(date: string, weekly: DayHours[], special: Special[], nowMin: number | null): string[] {
  const sp = special.find((s) => s.date === date);
  const dow = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
  const day = sp ? { from: sp.from, to: sp.to } : weekly[dow];
  if (!day || !day.from || !day.to) return [];
  const open = mins(day.from);
  const last = mins(day.to) - FOOD.closeBufferMinutes;
  let start = open;
  if (nowMin !== null) start = Math.max(open, Math.ceil((nowMin + FOOD.leadMinutes) / FOOD.stepMinutes) * FOOD.stepMinutes);
  const out: string[] = [];
  for (let m = start; m <= last; m += FOOD.stepMinutes) out.push(pad(m));
  return out;
}

export type FoodLine = { id: string; qty: number };

/** Turns the form's quantities into checked lines. Prices always come from FOOD_ITEMS, never from the browser. */
export function readLines(get: (key: string) => string, items: FoodItem[] = FOOD_ITEMS): FoodLine[] {
  const lines: FoodLine[] = [];
  for (const i of items) {
    const q = Math.floor(Number(get("q_" + i.id) || 0));
    if (Number.isFinite(q) && q > 0) lines.push({ id: i.id, qty: Math.min(q, FOOD.maxPerLine) });
  }
  return lines;
}
export const totalPence = (lines: FoodLine[], items: FoodItem[] = FOOD_ITEMS): number => lines.reduce((n, l) => n + (itemById(l.id, items)?.pence || 0) * l.qty, 0);

/** A plain sentence for the first thing wrong, or null when the order can go ahead. */
export function checkFood(i: { lines: FoodLine[]; mode: string; pay: string; date: string; time: string }, today: string, latest: string, nowMin: number, weekly: DayHours[], special: Special[], onlineOk: boolean): string | null {
  if (!i.lines.length) return "Please choose something to order.";
  if (i.lines.reduce((n, l) => n + l.qty, 0) > FOOD.maxItems) return "That is a big order. Please call the shop to place it.";
  if (totalPence(i.lines) > FOOD.maxTotalPence) return "That is a big order. Please call the shop to place it.";
  if (i.mode !== "deliver" && !MODES.some((m) => m.id === i.mode)) return "Please choose sit in, collect or delivery.";
  if (!PAYS.some((p) => p.id === i.pay)) return "Please choose how you will pay.";
  if (i.pay === "online" && !onlineOk) return "Online payment is not switched on yet. Please choose pay when I arrive.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date) || new Date(`${i.date}T12:00:00Z`).toISOString().slice(0, 10) !== i.date) return "Please pick a date.";
  if (i.date < today) return "That date has passed. Please pick another.";
  if (i.date > latest) return "That is too far ahead. Please pick a day in the next week.";
  const times = foodTimes(i.date, weekly, special, i.date === today ? nowMin : null);
  if (!times.length) return i.date === today ? "It is too late to order for today. Please pick another day." : "We are closed that day. Please pick another.";
  if (!times.includes(i.time)) return "Please choose one of the times shown.";
  return null;
}
