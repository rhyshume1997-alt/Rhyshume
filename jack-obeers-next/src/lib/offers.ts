import type { Tier } from "@/lib/categories";

/**
 * What a member gets, from the Draught Club leaflet. These are the benefits already printed on the two cards on /draught-club. Nothing
 * here is new or invented: no extra discount, no new allowance. `how` says where each is given today, so the page never claims more than
 * the shop does (the shop applies the discount at the till; the website does not apply it).
 *
 * To add an offer, add a line. min is the lowest tier that gets it.
 */
export type Audience = "site" | "regular" | "legend";
export const AUDIENCES: Audience[] = ["regular", "legend", "site"];
/** site = also listed on the public Draught Club page. regular and legend = shown to those members on their members page. */
export type Offer = { title: string; text: string; how: string; min: Tier; for?: Audience[] };

/** Who an offer is for. Offers saved before the tick boxes existed fall back to the old "lowest tier" rule. */
export function audienceOf(o: { min?: Tier; for?: unknown }): Audience[] {
  if (Array.isArray(o.for)) return AUDIENCES.filter((a) => (o.for as unknown[]).includes(a));
  return o.min === "legend" ? ["legend"] : ["regular", "legend"];
}

export const OFFERS: Offer[] = [
  { title: "10% off all fills", text: "Ten per cent off every fill from the taps.", how: "In the shop: show your membership at the counter.", min: "regular" },
  { title: "The Beer Club Tap", text: "Access to the Beer Club Tap.", how: "In the shop.", min: "regular" },
  { title: "Members-only beers", text: "Beers only members can buy.", how: "Listed below when the shop adds them, and sold in the shop.", min: "regular" },
  { title: "Events, first in line", text: "Priority booking for events, including Meet the Brewer.", how: "Ask the shop, or watch this page.", min: "regular" },
  { title: "Limited kegs, early access", text: "Reserve limited kegs before everyone else.", how: "Ask the shop.", min: "regular" },
  { title: "Your monthly beers", text: "Three 500ml beers included each month with The Regular, five with The Legend.", how: "Collect in the shop.", min: "regular" },
  { title: "Free event tickets", text: "A free ticket to selected events.", how: "The shop will tell you which events.", min: "legend" },
  { title: "Deli perks and freebies", text: "Deli perks and selected freebies.", how: "In the shop.", min: "legend" },
];
