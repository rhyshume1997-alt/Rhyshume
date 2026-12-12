/**
 * Delivery facts, in one place. The basket bottle and the delivery copy read these.
 *
 * LOCAL DELIVERY ONLY (Michael's latest direction): Milngavie, Baljaffray and Strathblane. No UK-wide or international delivery is
 * offered. Click and collect stays. Michael has not yet supplied the full accepted postcode list, so NOTHING on this site checks a
 * postcode: the areas are shown as wording only. See DELIVERY-PLAN.md for how eligibility could really be enforced.
 *
 * freeFrom and standard came from Rhys for the earlier UK offer. They are NOT confirmed for local delivery. They only drive the
 * basket bottle's fill. Check them with Michael and against the Shopify shipping setup before checkout opens. [Michael to confirm]
 * Checkout itself is unchanged: Shopify works out the real shipping at checkout.
 */
export const DELIVERY_AREAS = ["Milngavie", "Baljaffray", "Strathblane"] as const;
/** From Michael's notes. Shown as wording; the real slot rules are set in Shopify. */
export const DELIVERY_WINDOW = "2pm to 9pm";
export const DELIVERY_LAST_ORDER = "7pm";
export const DELIVERY_AREAS_TEXT = "Milngavie, Baljaffray and Strathblane";

/** Confirmed with Rhys and matching the Shopify local delivery rate: £3.50, minimum order £35. No free delivery. */
export const SHIPPING = {
  minimum: 35,
  standard: 3.5,
  /** A hamper on its own: £30 to £34.99 baskets are delivered for £5 (Shopify local delivery price tier, set 9 Dec 2026). £35 and over is the standard rate. */
  hamper: 5,
} as const;
