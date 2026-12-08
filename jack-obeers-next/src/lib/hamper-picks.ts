/**
 * What a customer can choose when they add a hamper, and how those choices travel with the order.
 * Shared by the product page (which builds the choices) and the checkout route (which checks them), so both always agree.
 *
 * A basket line's choices are one string: JSON for a list of [label, value] pairs, for example [["Beer 1","Ilkley Joshua Jane"],["Notes","No hops please"]].
 * The checkout route turns each pair into a Shopify line item property, so Michael sees them on the order.
 */
export type PickSpec = { beers?: number; wines?: number; chips?: boolean; notes: boolean };

export const CHIPS_FLAVOURS = ["Truffle", "Cheese", "Rosemary onion"] as const;
export const PICK_FOR_ME = "Pick for me";

/** Choices per hamper, by Shopify handle. Any other hamper gets a notes box only. The wrapping service gets nothing. */
const BY_HANDLE: Record<string, PickSpec> = {
  "beer-hamper-any-4-beers": { beers: 4, chips: true, notes: true },
  "beer-and-deli-hamper-8-beers": { beers: 8, notes: true },
  "wine-and-deli-hamper": { wines: 1, notes: true },
  // The Christmas hampers work the same way: pick the beers, or leave it to the shop (9 Dec 2026).
  "little-christmas-treat": { beers: 4, notes: true },
  "festive-favourite": { beers: 6, notes: true },
  "luxury-christmas-hamper": { beers: 8, notes: true },
};

export function pickSpec(handle: string, category: string): PickSpec | null {
  if (category !== "hampers" || handle === "hamper-wrapping-service") return null;
  return BY_HANDLE[handle] ?? { notes: true };
}

/** True when a hamper has real choices (beers, wine or a flavour), so its card sends people to the page to make them. A notes box alone does not. */
export const hasChoices = (s: PickSpec | null): boolean => !!s && !!(s.beers || s.wines || s.chips);

const MAX_PAIRS = 14;
const clean = (s: string, max: number) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

/** The checked pairs from a basket line's choices, or null when they are not in the expected shape. Never trusts the browser. */
export function parsePicks(raw: unknown): [string, string][] | null {
  if (typeof raw !== "string" || raw.length > 2500) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(v) || v.length > MAX_PAIRS) return null;
  const out: [string, string][] = [];
  for (const p of v) {
    if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== "string" || typeof p[1] !== "string") return null;
    const k = clean(p[0], 40), val = clean(p[1], 200);
    if (k && val) out.push([k, val]);
  }
  return out;
}
