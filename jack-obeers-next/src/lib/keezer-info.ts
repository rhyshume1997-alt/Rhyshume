/**
 * Everything customers read about buying, delivering, installing, servicing and guaranteeing a keezer.
 * Source: Michael and Tatiana's document "for keezers 28122026" (28 December 2026), word for word where it is customer wording,
 * plus Rhys's confirmations the same week: 6 weeks lead time, 50% deposit on purchase, and the dimensions 130 cm × 80 cm × 86 cm (height),
 * which replace the 90 × 80 × 120 cm in the document. All prices include VAT.
 */

export const HIGHLIGHTS = [
  { icon: "shield", text: "5-Year Warranty Included" },
  { icon: "truck", text: "Mainland UK Delivery" },
  { icon: "shop", text: "Free Collection from Milngavie" },
  { icon: "spanner", text: "Professional Installation Available" },
  { icon: "calendar", text: "Optional Annual Service Plans" },
  { icon: "phone", text: "Dedicated Technical Support" },
] as const;

export const DIMENSIONS = "130 cm × 80 cm × 86 cm (height)";

export type DeliveryOption = { id: string; label: string; price: number; from?: boolean; local: boolean; collect?: boolean };
export const DELIVERY: DeliveryOption[] = [
  { id: "collect", label: "Collection from Milngavie", price: 0, local: true, collect: true },
  { id: "local-10", label: "Local delivery – up to 10 miles", price: 79, local: true },
  { id: "local-20", label: "Local delivery – over 10 to 20 miles", price: 119, local: true },
  { id: "local-30", label: "Local delivery – over 20 to 30 miles", price: 159, local: true },
  { id: "uk", label: "Standard mainland UK delivery", price: 179, local: false },
  { id: "london-cornwall", label: "London and Cornwall", price: 209, local: false },
  { id: "remote", label: "Scottish Highlands and remote mainland areas", price: 229, from: true, local: false },
];
export const DELIVERY_NOTE = "All prices include VAT. Delivery charges are subject to postcode confirmation.";

export const DELIVERY_COPY = {
  heading: "From our workshop to your home bar",
  intro: "We deliver our keezers throughout mainland UK. Customers within 30 miles of our Milngavie store can benefit from our dedicated two-person delivery service, including positioning of the keezer in an accessible ground-floor location.",
  pallet: "For customers further afield, we offer securely packaged, upright pallet delivery.",
};

export const INSTALL = {
  price: 49,
  title: "Professional Installation – £49",
  where: "Available with our local delivery service within 30 miles of Milngavie.",
  includes: [
    "Positioning and initial equipment setup",
    "Connection of the dispensing system",
    "Temperature and pressure settings",
    "System testing",
    "Demonstration of how to pour the perfect pint",
    "Guidance on cleaning and maintenance",
  ],
  settling: "Where refrigeration equipment requires a settling period, final commissioning will be arranged accordingly.",
};

export const DELIVERY_INFO = [
  `Keezer dimensions: ${DIMENSIONS}.`,
  "Customers must ensure suitable access before delivery.",
  "Nationwide pallet delivery is kerbside only.",
  "Deliveries involving stairs, restricted access or specialist handling require an individual quotation.",
  "Delivery dates will be arranged directly with the customer.",
];

export const WARRANTY = {
  heading: "Complimentary Five-Year Warranty",
  tagline: "Five years of peace of mind, included as standard.",
  intro: "Every Jack O’ Beers Keezer comes with a complimentary five-year warranty, giving you confidence in the quality and craftsmanship of your home draught beer system.",
  covered: [
    "Manufacturing and workmanship defects",
    "Refrigeration system and compressor",
    "Temperature controller",
    "Electrical components supplied by Jack O’ Beers",
    "Defective taps, regulators and fittings",
    "Parts and labour for covered repairs",
  ],
  excluded: [
    "Normal wear and tear",
    "Consumable items, including seals and O-rings",
    "Accidental damage",
    "Damage caused by incorrect use or inadequate maintenance",
    "Frost damage",
    "Damage caused by unauthorised modifications",
    "Routine cleaning and servicing",
  ],
  notes: [
    "The warranty begins on the date of delivery or collection. Purchasing a service plan is entirely optional.",
    "For warranty assistance, please contact sales@jackobeers.com with your order number and a description of the issue.",
    "Your statutory rights remain unaffected.",
  ],
};

export const CARE = {
  heading: "Jack O’ Beers Keezer Care",
  tagline: "Keep every pint pouring perfectly.",
  intro: "Our optional Keezer Care plans are designed to keep your draught beer system performing at its best, with ongoing technical support, preventative maintenance and professional servicing.",
  plans: [
    {
      id: "essential", name: "Essential Care", year: 89, three: 239, save: 28, availability: "Mainland UK", button: "Add Essential Care",
      blurb: ["Ideal for customers who are comfortable maintaining their own keezer but would like ongoing expert support and annual maintenance supplies."],
    },
    {
      id: "premium", name: "Premium Care", year: 199, three: 549, save: 48, availability: "Within 30 miles", button: "Add Premium Care",
      blurb: ["Enjoy all the benefits of Essential Care, together with an annual professional service at your home.", "Our technician will inspect, clean and optimise your dispensing system to help ensure consistently excellent draught beer."],
    },
  ],
  features: [
    ["Telephone technical support", true, true],
    ["Video troubleshooting", true, true],
    ["Annual cleaning and maintenance kit", true, true],
    ["Replacement seals and O-rings", true, true],
    ["Annual maintenance reminders", true, true],
    ["Annual on-site service visit", false, true],
    ["Professional beer line deep clean", false, true],
    ["Tap dismantling and cleaning", false, true],
    ["Gas connection and pressure checks", false, true],
    ["Temperature accuracy check", false, true],
    ["Refrigeration performance inspection", false, true],
    ["Beer flow and foam adjustment", false, true],
    ["Annual service report", false, true],
  ] as [string, boolean, boolean][],
  conditions: [
    "One standard maintenance kit per year.",
    "Premium Care includes one annual service visit of up to 90 minutes.",
    "Covers systems with up to three taps.",
    "Additional taps charged at £20 each per service.",
    "Routine beer line cleaning remains the customer's responsibility.",
    "Replacement gas cylinders and additional consumables are charged separately.",
    "Service plans are independent of the complimentary five-year warranty.",
  ],
};

/** The plan choice on the order (no plan by default; one-off payment for the period; Premium only for eligible postcodes). */
export const PLAN_CHOICES = [
  { id: "none", label: "No service plan", price: 0, premium: false },
  { id: "essential-1", label: "Essential Care – 1 year", price: 89, premium: false },
  { id: "essential-3", label: "Essential Care – 3 years", price: 239, premium: false },
  { id: "premium-1", label: "Premium Care – 1 year", price: 199, premium: true },
  { id: "premium-3", label: "Premium Care – 3 years", price: 549, premium: true },
];
/** Shown to customers. Michael's document also asks for an automated renewal reminder 30 days before expiry and annual service reminders
 * for Premium Care customers: those are not built yet (the website cannot read Shopify orders), so the page does not promise them. */
export const PLAN_RULES = [
  "No service plan selected by default.",
  "Premium Care restricted to eligible postcodes.",
  "One-off payment for the selected period.",
  "Automated renewal reminder 30 days before expiry.",
  "Annual service reminders for Premium Care customers.",
  "Service plans also available to purchase separately by existing customers.",
];
export const VAT_NOTE = "All prices include VAT.";

export const SERVICES = [
  { id: "one-off", label: "One-off professional keezer service", price: "£249" },
  { id: "callout", label: "Non-warranty call-out, including first hour", price: "£99" },
  { id: "labour", label: "Additional labour per hour", price: "£60" },
  { id: "tap", label: "Additional tap servicing", price: "£20" },
  { id: "lines", label: "Professional beer line cleaning", price: "From £99" },
  { id: "relocation", label: "Keezer relocation and reinstallation", price: "From £149" },
  { id: "co2", label: "Replacement CO₂ cylinder", price: "Enquire" },
];
export const SERVICES_NOTE = "On-site services are available within 30 miles of Milngavie. Other locations are subject to availability and individual quotation.";

export const KEEZER_PAGES = [
  { href: "/keezers", label: "Shop Keezers" },
  { href: "/keezers/delivery-installation", label: "Delivery & Installation" },
  { href: "/keezers/warranty", label: "Five-Year Warranty" },
  { href: "/keezers/care-plans", label: "Keezer Care Plans" },
  { href: "/keezers/book-a-service", label: "Book a Service" },
  { href: "/keezers/faq", label: "Frequently Asked Questions" },
];

export const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/**
 * The extras on a keezer order, as variants of one Shopify product typed "Keezer Extra". Each is priced at the deposit share of its price
 * (50% unless the owners change the deposit), so the whole order is paid on the same terms: the deposit now, the rest before delivery.
 * Free collection has no extra. The labels are the Shopify variant names, so they must not change without changing the product.
 */
export const EXTRA_TYPE = "Keezer Extra";
export const EXTRA_TITLE = "Keezer order extras (deposit)";
export type Extra = { label: string; price: number };
export const EXTRAS: Extra[] = [
  ...DELIVERY.filter((d) => d.price > 0).map((d) => ({ label: `Delivery: ${d.label}`, price: d.price })),
  { label: "Professional installation", price: INSTALL.price },
  ...PLAN_CHOICES.filter((p) => p.price > 0).map((p) => ({ label: p.label, price: p.price })),
];
export const shareOf = (price: number, percent: number) => Math.round(price * percent) / 100;

export type KeezerChoice = { delivery: string; install: boolean; plan: string };
/** The extras a set of choices needs, by variant label. */
export function extrasFor(c: KeezerChoice): string[] {
  const d = DELIVERY.find((x) => x.id === c.delivery);
  const p = PLAN_CHOICES.find((x) => x.id === c.plan);
  const out: string[] = [];
  if (d && d.price > 0) out.push(`Delivery: ${d.label}`);
  if (c.install && d && d.local && !d.collect) out.push("Professional installation");
  if (p && p.price > 0) out.push(p.label);
  return out;
}
/** Reads the choices back from the order lines the keezer carries (see KeezerOrder). */
export function choiceFromPicks(pairs: [string, string][]): KeezerChoice & { postcode: string } {
  const get = (k: string) => pairs.find(([a]) => a === k)?.[1] || "";
  const del = get("Delivery");
  const d = DELIVERY.find((x) => del === x.label || del.startsWith(`${x.label},`));
  const pl = get("Service plan");
  const p = PLAN_CHOICES.find((x) => pl === x.label || pl.startsWith(`${x.label},`));
  return { postcode: get("Delivery postcode"), delivery: d ? d.id : "", install: get("Installation").startsWith("Yes"), plan: p ? p.id : "" };
}
