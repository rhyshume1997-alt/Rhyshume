/**
 * Christmas Lunch with Santa. Everything here is from Michael's poster, 2 Dec 2026: Sunday 13 and 20 December, two time slots,
 * three ticket types, "Booking essential, full payment required to secure your place". The number of places per slot was NOT given,
 * so nothing here limits it. Pure rules only, no storage. The website takes no payment: a booking is a request the shop confirms.
 */
export const SANTA = {
  dates: ["2026-12-13", "2026-12-20"],
  slots: [
    { slot: "12:00", label: "12pm to 1:15pm" },
    { slot: "13:45", label: "1:45pm to 3pm" },
  ],
  tickets: [
    { key: "visit", name: "Santa visit only (under 3s)", price: 5.95, items: ["Meet Santa", "Age-appropriate gift", "Photo opportunity"] },
    { key: "kids", name: "Kids' Christmas lunch (ages 3+)", price: 12.95, items: ["Meet Santa and get a Christmas gift", "Choice of hot dog or any pie from our selection", "Popcorn and juice", "Photo opportunity"] },
    { key: "parents", name: "Parents' Christmas lunch deal (optional)", price: 10.95, items: ["Any pie from our selection", "A pint of beer or cider, or a glass of wine"] },
  ],
  maxPerType: 10,
} as const;

export type SantaKey = (typeof SANTA.tickets)[number]["key"];
export type SantaQty = Record<SantaKey, number>;
export type SantaBooking = { id: string; name: string; email: string; phone: string; date: string; slot: string; qty: SantaQty; notes: string; createdAt: string };

export const santaTotal = (q: SantaQty): number => Math.round(SANTA.tickets.reduce((n, t) => n + t.price * (q[t.key] || 0), 0) * 100) / 100;
export const santaSlotLabel = (slot: string): string => SANTA.slots.find((s) => s.slot === slot)?.label ?? slot;
export const santaCount = (q: SantaQty): number => SANTA.tickets.reduce((n, t) => n + (q[t.key] || 0), 0);

/** A plain sentence for the first thing wrong, or null when the request can go ahead. */
export function checkSanta(i: { date: string; slot: string; qty: SantaQty }, today: string): string | null {
  if (!(SANTA.dates as readonly string[]).includes(i.date)) return "Please pick Sunday 13 or Sunday 20 December.";
  if (i.date < today) return "That date has passed. Please pick another.";
  if (!SANTA.slots.some((s) => s.slot === i.slot)) return "Please choose one of the times shown.";
  for (const t of SANTA.tickets) {
    const n = i.qty[t.key];
    if (!Number.isInteger(n) || n < 0 || n > SANTA.maxPerType) return `Please check the number for "${t.name}".`;
  }
  if (santaCount(i.qty) < 1) return "Please choose at least one ticket.";
  return null;
}

/**
 * Paying online (Shopify). Each ticket type is a Shopify product, and each day and time is a variant of it, named "Sunday 13 December / 12pm to 1:15pm"
 * (Shopify joins two options with " / "). The site finds the variant by that name, so a typo in Shopify means the ticket is not found and the
 * old request form is shown instead, never a wrong booking. Handles are fixed here and must match the Shopify products.
 */
export const SANTA_HANDLES: Record<SantaKey, string> = { visit: "santa-visit-under-3s", kids: "kids-christmas-lunch-with-santa", parents: "parents-christmas-lunch-deal" };
export const santaDayLabel = (d: string): string => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const santaVariantTitle = (date: string, slot: string): string => `${santaDayLabel(date)} / ${santaSlotLabel(slot)}`;
