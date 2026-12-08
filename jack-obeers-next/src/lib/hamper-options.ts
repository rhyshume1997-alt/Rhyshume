/**
 * The set hampers the shop offers. The prices and what goes in each are exactly as Michael and Tanya gave them (6 Dec 2026).
 *
 * TODO(michael): these are not Shopify products yet, so they cannot be bought in the basket. Until they are, the page tells people to
 * call or email to order one. When they are created in Shopify (type "Hamper"), they will show with an Add to basket button on their own.
 * 7 Dec 2026, from Michael: customers pick the 4 beers (nothing from the fridges yet; fridge beers can be added to the choice later); the wine hamper is
 * the customer's wine with Michael choosing the meats and charcuterie; click and collect is free for hampers.
 * 8 Dec 2026, from Michael: the £30 hamper is 4 beers the customer picks plus 1 long chips, flavour of their choice (truffle, cheese or rosemary onion).
 * 8 Dec 2026, from Michael: the £60 hamper's beers can be picked by the customer or by the shop.
 * TODO(michael): who picks the £60 hamper's meat and cheese, and how a customer says which beers, wine and flavour they want.
 */
export const HAMPER_WRAP_PRICE = 3.5;

export type HamperOption = { key: string; title: string; price: number | null; what: string };

export const HAMPER_OPTIONS: HamperOption[] = [
  { key: "beers-4", title: "£30 hamper", price: 30, what: "You pick any 4 beers, plus 1 long chips in your choice of flavour: truffle, cheese or rosemary onion." },
  { key: "wine", title: "£40 hamper", price: 40, what: "You pick the wine. Michael picks the meats and charcuterie, and it comes with cheese and light snacks." },
  { key: "beers-8", title: "£60 hamper", price: 60, what: "8 beers that you pick, or that we pick for you, plus meat, cheese and savoury snacks." },
  { key: "own-pick", title: "Pick your own", price: null, what: `You choose what goes in. We add £${HAMPER_WRAP_PRICE.toFixed(2)} for the hamper wrapping service.` },
];
