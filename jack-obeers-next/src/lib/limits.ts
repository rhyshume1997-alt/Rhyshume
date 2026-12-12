/**
 * Order limits shared by the basket (browser) and the checkout route (server), so the two can never disagree.
 *
 * MAX_PER_LINE: the most of one product in one size that an order can hold. 24 was already the checkout route's cap. The basket used to
 * let a customer add 99 and the route quietly cut each line to 24, so the customer was checked out with less than the basket showed.
 * The basket now stops at 24 and tells the customer, and the route REFUSES more than 24 instead of cutting it. It also means a product with
 * no stock figure from Shopify is never treated as unlimited: 24 is the most the website will ever take, and Shopify's checkout is the
 * final authority on real stock.
 *
 * MIN_ORDER_GBP: the website's minimum order. It was set by the shop. It is NOT enforced or confirmed in Shopify (Shopify has no
 * minimum order setting of its own), so anyone who reaches Shopify's checkout without using this site is not held to it.
 */
export const MAX_PER_LINE = 24;
export const MIN_ORDER_GBP = 35;

/**
 * Hampers are collected for free, so a basket of hampers is not held to the £35 minimum (decided 9 Dec 2026). Shopify's local delivery has price tiers (9 Dec 2026): £30 to £34.99 is £5 (a hamper on its own), £35 and over is £3.50. Anything under £30 can only be collected. A basket skips the minimum when every line is
 * a hamper and at least one of them is a real hamper, not just the wrapping service. Mixed baskets (a hamper with a beer) still need £35.
 */
export const HAMPER_WRAP_HANDLE = "hamper-wrapping-service";

/**
 * Any product tagged "no-minimum" in Shopify is not held to the £35 minimum, so Michael can exempt a product himself (Santa lunch tickets, an
 * event, a gift card) by adding the tag, with no code change. Like hampers, a basket skips the minimum only when EVERY line is a hamper or
 * tagged, and at least one is a real product (not just the wrapping service). Mixed with a beer, the £35 minimum applies again.
 */
export const NO_MIN_TAG = "no-minimum";
export const hasNoMinTag = (tags: string[] | undefined): boolean => !!tags && tags.some((t) => t.trim().toLowerCase() === NO_MIN_TAG);

/** Baskets only ask for a date of birth when they hold something age restricted (8 Dec 2026): drink, hampers (they hold drink), Draught Club and tastings.
 *  Food, art and merch do not. The hamper wrapping service on its own is not restricted. */
const AGE_CATEGORIES = ["beer", "cider", "wine", "hampers", "subscriptions", "events"];
export const NO_AGE_TAG = "no-age-check";
/** An EVENT with no drink in it (Santa visit, a quiz, a craft night) can be tagged "no-age-check" in Shopify to skip the date of birth box (9 Dec 2026).
 *  Only events can be exempted this way: drink, hampers and Draught Club always ask, and an untagged event still asks, so nothing is dropped by accident. */
export const needsAgeCheck = (category: string, handle: string, tags?: string[]): boolean => {
  if (category === "events" && tags && tags.some((t) => t.trim().toLowerCase() === NO_AGE_TAG)) return false;
  return AGE_CATEGORIES.includes(category) && handle !== HAMPER_WRAP_HANDLE;
};

/** A product tagged "coming-soon" in Shopify shows "Coming soon", cannot be bought and sorts after what is on sale (9 Dec 2026).
 *  Michael adds or removes the tag in Shopify and the site follows within about 5 minutes, no deploy. Sold out is separate: it comes from Shopify stock. */
export const COMING_SOON_TAG = "coming-soon";
export const isComingSoon = (tags: string[] | undefined): boolean => !!tags && tags.some((t) => t.trim().toLowerCase() === COMING_SOON_TAG);
