/**
 * Keezers for sale: the details customers see, which the owners edit in Owners > Keezer sales. Pure, so the owners form and the page share it.
 * The defaults are Michael's own words: a two-tap system at £1,495, a 5 year warranty, UK-wide delivery in about 6 weeks plus delivery,
 * a free year of base membership of the beer club, a service plan from £4.99 a month, and 50% down with the rest due before delivery.
 */
export type KeezerSale = {
  name: string;
  price: number; // the full price, in pounds
  depositPercent: number; // what is paid online now
  leadWeeks: number;
  warrantyYears: number;
  servicePlanFrom: number | null; // pounds a month, or null to hide the line
  membership: string;
  delivery: string;
  description: string;
};

export const DEFAULT_KEEZER_SALE: KeezerSale = {
  name: "Two-tap keezer",
  price: 1495,
  depositPercent: 50,
  leadWeeks: 6,
  warrantyYears: 5,
  servicePlanFrom: 4.99,
  membership: "A free year of base membership of our beer club, with discounted kegs and members-only specials at Jack O’Beers.",
  delivery: "We deliver UK wide. Delivery is extra, and we quote it for your postcode.",
  description: "A two-tap keezer system for draught beer at home.",
};

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ").slice(0, max) : null);
const num = (v: unknown, min: number, max: number): number | null => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.round(v * 100) / 100 : null);

/** Accepts anything that came out of storage and returns well-formed details, falling back to the defaults field by field. */
export function cleanKeezerSale(raw: unknown): KeezerSale | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const d = DEFAULT_KEEZER_SALE;
  return {
    name: str(r.name, 60) ?? d.name,
    price: num(r.price, 1, 20000) ?? d.price,
    depositPercent: num(r.depositPercent, 1, 100) ?? d.depositPercent,
    leadWeeks: num(r.leadWeeks, 0, 52) ?? d.leadWeeks,
    warrantyYears: num(r.warrantyYears, 0, 25) ?? d.warrantyYears,
    servicePlanFrom: r.servicePlanFrom === null ? null : num(r.servicePlanFrom, 0.01, 500) ?? d.servicePlanFrom,
    membership: str(r.membership, 300) ?? d.membership,
    delivery: str(r.delivery, 300) ?? d.delivery,
    description: str(r.description, 600) ?? d.description,
  };
}

/** The deposit paid online, in pounds, to the penny. */
export const depositOf = (s: Pick<KeezerSale, "price" | "depositPercent">): number => Math.round(s.price * s.depositPercent) / 100;
export const pounds = (n: number): string => `£${n % 1 ? n.toFixed(2) : n.toLocaleString("en-GB")}`;
/** A UK postcode, loosely: letters and numbers, 5 to 8 characters with an optional space. */
export const looksLikePostcode = (s: string): boolean => /^[A-Za-z]{1,2}\d[A-Za-z\d]? ?\d[A-Za-z]{2}$/.test(s.trim());
