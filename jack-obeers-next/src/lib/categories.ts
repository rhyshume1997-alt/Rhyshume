/**
 * Which part of the website a Shopify product belongs to, from its Shopify product type. Pure and dependency free, so the website and
 * the read-only audit script (scripts/shopify-audit.mjs) use the SAME rule and can never disagree about what is shown.
 *
 * A product type that matches nothing is "other": no shelf, page, basket or search shows it. That is by design (there is no page for
 * it), but it means a product with an unrecognised or blank type is silently invisible, so hiddenReason() below exists to say so.
 */
export type Category = "beer" | "cider" | "wine" | "events" | "subscriptions" | "deli" | "hampers" | "art" | "merch" | "vouchers" | "keezers" | "keezer-extras" | "other";

export function categoryOf(productType: string): Category {
  const t = productType.trim().toLowerCase();
  if (!t) return "other";
  if (t.includes("event") || t.includes("ticket")) return "events";
  if (t.includes("subscription") || t.includes("membership")) return "subscriptions";
  if (t.includes("hamper")) return "hampers";
  // Keezers for sale (product type "Keezer"). Keezer hire is booked another way and is never a product here.
  // The extras on a keezer order (delivery, installation, a care plan), product type "Keezer Extra". Only ever added with a keezer.
  if (/\bkeezer extras?\b/.test(t)) return "keezer-extras";
  if (/\bkeezers?\b/.test(t) && !t.includes("hire")) return "keezers";
  // Gift vouchers: Shopify gift cards, product type "Gift Voucher" (also "Gift Card" or "Voucher").
  if (/\b(gift ?cards?|gift ?vouchers?|vouchers?)\b/.test(t)) return "vouchers";
  // Artwork and merchandise. Michael sets the Shopify product type to "Artwork" or "Merchandise" (these words are the safe ones). Strong words
  // only, whole words, so a beer style or a wine "Bag in Box" is never taken for merchandise.
  if (/\b(art|artwork|artworks|art prints?|prints?|posters?|paintings?|illustrations?)\b/.test(t)) return "art";
  if (/\b(merch|merchandise|clothing|apparel|t-?shirts?|hoodies?|tote bags?|mugs?|coasters?|stickers?|badges?)\b/.test(t)) return "merch";
  if (t.includes("deli") || t.includes("food") || t.includes("snack") || t.includes("cheese") || t.includes("pie") || t.includes("chutney") || t.includes("preserve")) return "deli";
  if (t.includes("cider") || /\bperry\b/.test(t)) return "cider";
  if (t.includes("wine") || t.includes("prosecco") || t.includes("sparkling") || /(?<![a-z0-9])(ros[eé]|champagne|cava)(?![a-z0-9])/.test(t)) return "wine";
  if (t.includes("beer") || t.includes("lager") || t.includes("ale") || t.includes("stout") || t.includes("ipa") || t.includes("porter") || t.includes("sour")) return "beer";
  // Beer styles whose names contain none of the words above: a product typed Pilsner, Blonde or Bitter is a beer, not "other".
  // Whole words only, so "Cocktail Bitters" (a mixer) and anything else that merely contains these letters stays excluded.
  if (/\b(pilsner|pilsener|pils|blonde|bitter|draught|draft|keg|kegs)\b/.test(t)) return "beer";
  return "other";
}

/** The last day a product is shown, from its tag until:YYYY-MM-DD (used for Christmas hampers), or null for no end date. */
export function untilDate(tags: string[]): string | null {
  for (const t of tags) {
    const m = /^until:(\d{4}-\d{2}-\d{2})$/i.exec(t.trim());
    if (m) return m[1];
  }
  return null;
}

/** The date of an event product, from its tag date:YYYY-MM-DD, or null. */
export function eventDate(tags: string[]): string | null {
  for (const t of tags) {
    const m = /^date:(\d{4}-\d{2}-\d{2})$/i.exec(t.trim());
    if (m) return m[1];
  }
  return null;
}

/**
 * Why the website does not show a product Shopify returned, or null when it shows it. These are the only reasons, and all are by design:
 *  - other: the product type is blank or not one the site knows, so no page lists it
 *  - subscriptions: subscription and membership products are not sold through the basket (they are joined another way)
 *  - events: an event with no date tag, or a date that has passed, is not listed
 * (A product Shopify returns with no variants is dropped even earlier, when it is read. Drafts, archived products and products not
 * published to the sales channel the website's token reads are never returned by Shopify at all, so the website cannot know of them.)
 */
export function hiddenReason(p: { category: Category; tags: string[]; productType: string }, today: string): string | null {
  if (p.category === "other") return p.productType.trim() ? `product type "${p.productType.trim()}" is not one the website lists` : "product type is blank";
  if (p.category === "subscriptions") return "subscription and membership products are not sold through the basket";
  if (p.category === "events") {
    const d = eventDate(p.tags);
    if (!d) return "event has no date tag (date:YYYY-MM-DD)";
    if (d < today) return `event date ${d} has passed`;
  }
  return null;
}

/**
 * Members-only products. A Shopify product tagged members:regular or members:legend is for Draught Club members only, at that tier or
 * above. Such a product is taken OUT of the public catalogue (no shelf, page, search, sitemap or basket shows it) and is only ever offered to
 * a signed-in member whose tier is high enough, checked on the server. Pure, so the website and scripts use the same rule.
 *
 * Honest limit: this keeps the product off THIS website. A person who has the product's Shopify address could still buy it from Shopify
 * directly. A real stop there needs a Shopify rule (see MEMBERSHIP-INTEGRATION.md), which is an approval item and is not set up.
 */
export type Tier = "regular" | "legend";
export const TIER_RANK: Record<Tier, number> = { regular: 1, legend: 2 };

/** The lowest tier a product is for, from its tags, or null when it is a normal public product. */
export function memberTierOf(tags: string[]): Tier | null {
  let best: Tier | null = null;
  for (const t of tags) {
    const m = /^members?:(regular|legend)$/i.exec(t.trim());
    if (!m) continue;
    const tier = m[1].toLowerCase() as Tier;
    if (!best || TIER_RANK[tier] < TIER_RANK[best]) best = tier;
  }
  return best;
}

/** True when a member of `have` may buy a product meant for `min` and above. A missing member never may. */
export function tierAllows(have: Tier | null | undefined, min: Tier): boolean {
  return !!have && TIER_RANK[have] >= TIER_RANK[min];
}
