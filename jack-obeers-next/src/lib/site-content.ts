import { LUNCH_DEAL, MENU } from "@/lib/menu";
import { SHIPPING, DELIVERY_AREAS_TEXT, DELIVERY_WINDOW, DELIVERY_LAST_ORDER } from "@/lib/shipping";

/**
 * Wording and shop sections the owners edit on /owners. Saved with the other shop settings, so a change is on the
 * website without a new deploy. Null in storage means "use the original", which is what the site shipped with.
 */

export type AboutCopy = { lede: string; paragraphs: string[]; whyTitle: string; why: string };

export type MenuPrice = { label: string; price: string };
export type LiveLine = { name: string; note: string; prices: MenuPrice[] };
export type LiveSection = { id: string; title: string; intro: string; after: string; shelf: string; orderable: boolean; lines: LiveLine[] };
export type Lunch = { on: boolean; price: string; what: string };
export type MenuContent = { lunch: Lunch; sections: LiveSection[] };

export type ShelfKind = "products" | "menu" | "taps" | "order" | "words";
export type Shelf = { id: string; title: string; intro: string; kind: ShelfKind; categories: string[]; visible: boolean; delivery: boolean };

export type DeliveryOffer = { on: boolean; note: string; minimum: number | null; fee: number | null; window: string; lastOrder: string };

export const SHELF_CATEGORIES = [
  { id: "beer", label: "Beer" },
  { id: "cider", label: "Cider" },
  { id: "wine", label: "Wine" },
  { id: "deli", label: "Deli" },
  { id: "hampers", label: "Hampers" },
  { id: "art", label: "Art" },
  { id: "merch", label: "Merchandise" },
] as const;

export const SHELF_KINDS: { id: ShelfKind; label: string }[] = [
  { id: "products", label: "Products (fridge, deli goods, anything you sell)" },
  { id: "menu", label: "Dishes from the menu" },
  { id: "taps", label: "What is on tap" },
  { id: "order", label: "Takeaway and delivery orders" },
  { id: "words", label: "A page of your own words" },
];

const clip = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const DEFAULT_ABOUT: AboutCopy = {
  lede: "Hello, welcome to Jack O’Beers. My name’s Michael Blakely, and my wife and I run Jack O’Beers.",
  paragraphs: [
    "We have 23 taps on the wall, with our custom transfer system to ensure keg-fresh beer and cider. And wine can be transferred into a 500ml bottle for you to take home and enjoy in the comfort of your own home, or at a friend’s, or wherever you want to enjoy it.",
    "In the fridge we focus on the best of British produce, as we do on the wall for the best of British beers.",
    "At Jack O’Beers, we’re focused on ensuring that we can bring you the best quality at the best affordable prices.",
    "We have many events that are running throughout the year, and we also offer a sit-in experience to try some of our beautiful soups and dumplings, or our wonderful pies that we have from Jarvis Pickle. They truly are amazing. It’s matched in with our charcuterie from Hammond, and also our fish charcuterie that we do from Belhaven.",
    "We look forward to seeing you at Jack O’Beers soon.",
  ],
  whyTitle: "Why we’re here",
  why: "We opened Jack O’Beers because we wanted good beer and good food in the same place, and we couldn’t find that, especially around Glasgow. So we thought: we know good food and we know good beer, so why not turn it into a place that sells both? That’s what we’ve done, and that’s why we’re here. We built it and made it ourselves.",
};

export function defaultMenu(): MenuContent {
  return {
    lunch: { on: true, price: LUNCH_DEAL.price, what: LUNCH_DEAL.what },
    sections: MENU.map((s) => ({
      id: s.id,
      title: s.title,
      intro: "",
      after: s.after || "",
      shelf: s.id === "wine" || s.id === "warmers" ? "drinks" : "deli",
      orderable: s.id === "hot-food" || s.id === "boards",
      lines: s.lines.map((l) => ({ name: l.name, note: l.note || "", prices: l.prices.map((p) => ({ label: p.label || "", price: p.price })) })),
    })),
  };
}

export const DEFAULT_SHELVES: Shelf[] = [
  { id: "deli", title: "Deli", intro: "Pies, cheese, charcuterie and hot food. Sit in or take it away.", kind: "menu", categories: ["deli"], visible: true, delivery: true },
  { id: "fridge", title: "Fridge", intro: "Bottles and cans from the fridge.", kind: "products", categories: ["beer", "cider", "wine"], visible: true, delivery: true },
  { id: "taps", title: "On tap", intro: "What is pouring now. Have a bottle filled to take away, or delivered if you want.", kind: "taps", categories: [], visible: true, delivery: true },
  { id: "takeaway", title: "Takeaway", intro: "Food and filled bottles to collect, or delivered to you.", kind: "order", categories: [], visible: true, delivery: true },
];

export const DEFAULT_OFFER: DeliveryOffer = {
  on: true,
  note: `We deliver locally to ${DELIVERY_AREAS_TEXT}.`,
  minimum: SHIPPING.minimum,
  fee: SHIPPING.standard,
  window: DELIVERY_WINDOW,
  lastOrder: DELIVERY_LAST_ORDER,
};

export function shelfPath(s: Shelf): string {
  if (s.kind === "taps") return "/on-tap";
  if (s.kind === "order") return "/order-food";
  return `/shop/${s.id}`;
}

export function pounds(n: number): string {
  return Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`;
}

const moneyText = (v: unknown): string | null => {
  const t = clip(v, 12).replace(/^£/, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  if (!(n > 0) || n >= 1000) return null;
  return Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`;
};

const poundsOrNull = (v: unknown): number | null => {
  if (v === null || v === "") return null;
  if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 500) return Math.round(v * 100) / 100;
  return null;
};

export function cleanAbout(raw: unknown): AboutCopy | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Record<string, unknown>;
  const lede = clip(a.lede, 400);
  const why = clip(a.why, 1200);
  const whyTitle = clip(a.whyTitle, 80);
  const paragraphs = Array.isArray(a.paragraphs) ? a.paragraphs.map((p) => clip(p, 800)).filter(Boolean).slice(0, 12) : [];
  if (lede.length < 8 || !paragraphs.length) return null;
  return { lede, paragraphs, whyTitle: whyTitle || DEFAULT_ABOUT.whyTitle, why };
}

export function cleanMenu(raw: unknown): MenuContent | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as { lunch?: Record<string, unknown>; sections?: unknown };
  if (!Array.isArray(m.sections)) return null;
  const lunchRaw = m.lunch || {};
  const price = moneyText(lunchRaw.price) || LUNCH_DEAL.price;
  const what = clip(lunchRaw.what, 240) || LUNCH_DEAL.what;
  const sections = (m.sections as Record<string, unknown>[]).flatMap((s) => {
    const title = clip(s?.title, 80);
    const id = clip(s?.id, 40).toLowerCase().replace(/[^a-z0-9-]+/g, "") || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    if (!title || !id) return [];
    const lines = (Array.isArray(s.lines) ? (s.lines as Record<string, unknown>[]) : []).flatMap((l) => {
      const name = clip(l?.name, 80);
      if (name.length < 2) return [];
      const prices = (Array.isArray(l.prices) ? (l.prices as Record<string, unknown>[]) : []).flatMap((p) => {
        const price = moneyText(p?.price);
        return price ? [{ label: clip(p?.label, 30), price }] : [];
      }).slice(0, 3);
      if (!prices.length) return [];
      return [{ name, note: clip(l.note, 240), prices }];
    }).slice(0, 12);
    if (!lines.length) return [];
    const shelf = clip(s.shelf, 40).toLowerCase().replace(/[^a-z0-9-]+/g, "") || "deli";
    return [{ id, title, intro: clip(s.intro, 400), after: clip(s.after, 200), shelf, orderable: s.orderable === true, lines }];
  }).slice(0, 16);
  if (!sections.length) return null;
  return { lunch: { on: lunchRaw.on !== false, price, what }, sections };
}

const KINDS = new Set<ShelfKind>(["products", "menu", "taps", "order", "words"]);

export function cleanShelves(raw: unknown): Shelf[] | null {
  if (!Array.isArray(raw)) return null;
  const out = (raw as Record<string, unknown>[]).flatMap((s) => {
    const title = clip(s?.title, 60);
    const id = clip(s?.id, 40).toLowerCase().replace(/[^a-z0-9-]+/g, "");
    const kind = KINDS.has(s?.kind as ShelfKind) ? (s.kind as ShelfKind) : null;
    if (!title || !id || !kind) return [];
    const allowed = new Set(SHELF_CATEGORIES.map((c) => c.id));
    const categories = (Array.isArray(s.categories) ? s.categories : []).map((c) => clip(c, 20)).filter((c) => allowed.has(c as (typeof SHELF_CATEGORIES)[number]["id"])).slice(0, 8);
    return [{ id, title, intro: clip(s.intro, 600), kind, categories, visible: s.visible !== false, delivery: s.delivery !== false }];
  }).slice(0, 12);
  return out.length ? out : null;
}

export function cleanOffer(raw: unknown): DeliveryOffer | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const note = clip(o.note, 400);
  if (note.length < 4 && o.on !== false) return null;
  return {
    on: o.on === true,
    note: note || DEFAULT_OFFER.note,
    minimum: poundsOrNull(o.minimum),
    fee: poundsOrNull(o.fee),
    window: clip(o.window, 40) || DEFAULT_OFFER.window,
    lastOrder: clip(o.lastOrder, 40) || DEFAULT_OFFER.lastOrder,
  };
}

/** Products that belong on a shelf: ones Michael assigned, otherwise the kinds that shelf lists. */
export function onShelf(tags: string[], category: string, shelf: Shelf): boolean {
  const own = tags.map((t) => t.toLowerCase()).find((t) => t.startsWith("jo:shelf:"));
  if (own) return own === `jo:shelf:${shelf.id}`;
  return shelf.categories.includes(category);
}
