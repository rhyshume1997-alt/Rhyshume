/**
 * Christmas hampers, on now until the end of December 2026. Names, prices and contents are exactly as the shop gave them (8 Dec 2026).
 * They are shown while London's date is on or before CHRISTMAS_HAMPERS_UNTIL, then they disappear on their own.
 *
 * TODO(michael): like the set hampers, these are not Shopify products yet, so they are ordered by phone or email. Create them in Shopify
 * (type "Hamper") to make them buyable online.
 */
export const CHRISTMAS_HAMPERS_UNTIL = "2026-12-31";

export type ChristmasHamper = { key: string; title: string; price: number; what: string };

export const CHRISTMAS_HAMPERS: ChristmasHamper[] = [
  { key: "treat", title: "Little Christmas Treat", price: 30, what: "4 craft beers, gourmet snacks and festive sweets." },
  { key: "favourite", title: "Festive Favourite", price: 50, what: "6 craft beers, artisan cheese, charcuterie and delicious treats." },
  { key: "luxury", title: "Luxury Christmas Hamper", price: 80, what: "8 craft beers, premium cheeses, fine charcuterie, Scottish smoked delicacies and festive goodies." },
];
