import { ADDRESS, EMAIL, GEO, NAME, OPENING, PHONE, SAME_AS, SITE_URL, STORE_ID, abs } from "@/lib/site";
import { LINKS } from "@/lib/brand";
import { clock12, label as hoursLabel, type DayHours } from "@/lib/hours";
import type { Product } from "@/lib/catalogue";
import { isAvailable, pickVariant } from "@/lib/variants";
import { DELIVERY_AREAS_TEXT, DELIVERY_WINDOW, SHIPPING } from "@/lib/shipping";
import { DELIVERY_POSTCODES } from "@/lib/delivery-areas";

/** Structured data, built on the server and written into the page as JSON-LD. Only facts the shop has confirmed. */

export function storeSchema(hours?: DayHours[], contact?: { phone: string; email: string; instagram?: string; facebook?: string; socials?: { url: string }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": ["LiquorStore", "Store"],
    "@id": STORE_ID,
    name: NAME,
    url: SITE_URL,
    description: "Independent craft beer, cider and wine shop and deli in Milngavie, near the start of the West Highland Way. Fresh draught beer to take away in 500ml bottles.",
    image: abs("/media/photos/shopfront-street-1200.webp"),
    logo: abs("/media/jack-logo.png"),
    telephone: contact?.phone ?? PHONE,
    email: contact?.email ?? EMAIL,
    address: {
      "@type": "PostalAddress",
      streetAddress: ADDRESS.street,
      addressLocality: ADDRESS.town,
      postalCode: ADDRESS.postcode,
      addressCountry: ADDRESS.country,
    },
    openingHoursSpecification: hours
      ? hours.filter((h) => h.from && h.to).map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.day, opens: h.from, closes: h.to }))
      : [{ "@type": "OpeningHoursSpecification", dayOfWeek: OPENING.days, opens: OPENING.opens, closes: OPENING.closes }],
    hasMap: LINKS.google,
    sameAs: contact ? [...new Set([contact.instagram, contact.facebook, ...SAME_AS, ...(contact.socials || []).map((x) => x.url)].filter((x): x is string => !!x))] : SAME_AS,
    ...(GEO ? { geo: { "@type": "GeoCoordinates", latitude: GEO.lat, longitude: GEO.lng } } : {}),
  };
}

export function websiteSchema() {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: NAME, publisher: { "@id": STORE_ID }, inLanguage: "en-GB" };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqSchema(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })),
  };
}

export function productDescription(p: Product): string {
  if (p.profile?.blurb) return p.profile.blurb;
  const bits = [p.brewery ? `${p.name} from ${p.brewery}.` : `${p.name}.`];
  if (p.style) bits.push(`${p.style}.`);
  if (p.abvNum !== null) bits.push(`${p.abvNum}% ABV.`);
  return bits.join(" ");
}

export function productPrice(p: Product): { price: number; available: boolean } {
  const v = pickVariant(p.variants);
  return { price: v ? v.price : 0, available: isAvailable(p.variants) };
}

/** The shop's own hamper photo, already on the site. Used only for a hamper that has no photo in Shopify. */
const HAMPER_PHOTO = "/media/photos/christmas-hamper-918.webp";

const CATEGORY_LABEL: Record<string, string> = { beer: "Beer", cider: "Cider", wine: "Wine", hampers: "Hamper", deli: "Deli", art: "Art", merch: "Merchandise" };

/** Own-brand lines (hampers and deli) are sold under the shop's name. */
const OWN_BRAND = new Set(["hampers", "deli"]);

/**
 * The image to publish: the Shopify photo if there is one, otherwise the shop's own hamper photo for a hamper (but not the wrapping
 * service, which is not a box). Always an absolute address. null means there is no real photo, so none is invented.
 */
export function productImage(p: Product): string | null {
  if (p.image) return p.image.startsWith("http") ? p.image : abs(p.image);
  if (p.category === "hampers" && !/wrapping/i.test(p.title)) return abs(HAMPER_PHOTO);
  return null;
}

/**
 * The brand: the shop for its own hampers and deli, otherwise the brewery or vendor when known. For a beer or cider with no vendor, the
 * Shopify title is "Brewery - Beer - Style", so the part before the first " - " is the brewery. Nothing is guessed beyond that.
 */
export function productBrand(p: Product): string | null {
  if (OWN_BRAND.has(p.category)) return NAME;
  if (p.brewery) return p.brewery;
  if (p.category === "beer" || p.category === "cider") {
    const parts = p.title.split(" - ");
    if (parts.length >= 3 && parts[0].trim().length > 0 && parts[0].trim().length <= 40) return parts[0].trim();
  }
  return null;
}

/**
 * Delivery as the shop really offers it: local only. £3.50, or £5 for a £30 hamper on its own (a basket of £30 to £34.99), minimum order
 * £35 apart from that hamper, to Milngavie, Baljaffray and Strathblane, Wednesday to Monday, 2pm to 9pm. The destination is the
 * proposed postcode list (see src/lib/shipping.ts), not the whole UK. Click and collect is free, said with OnSitePickup.
 * Returns are NOT described here: the shop has not confirmed its returns policy.
 */
export function shippingDetails(p: Product, price: number) {
  const hamperTier = p.category === "hampers" && price >= SHIPPING.hamper && price < SHIPPING.minimum;
  const rate = hamperTier ? SHIPPING.hamper : SHIPPING.standard;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: rate.toFixed(2), currency: "GBP" },
    shippingDestination: {
      "@type": "DefinedRegion",
      name: DELIVERY_AREAS_TEXT,
      addressCountry: "GB",
      postalCodePrefix: DELIVERY_POSTCODES.filter((x) => x.length <= 5),
      postalCode: DELIVERY_POSTCODES.filter((x) => x.length > 5),
    },
    description: `Local delivery only to ${DELIVERY_AREAS_TEXT}, Wednesday to Monday, ${DELIVERY_WINDOW}. £${SHIPPING.standard.toFixed(2)}, or £${SHIPPING.hamper} for a £30 hamper. Minimum order £${SHIPPING.minimum} (except the £30 hamper). Click and collect is free.`,
  };
}

/** Product with one Offer. Price, currency and availability come from Shopify. Nothing about reviews or ratings, and no returns policy yet. */
export function productSchema(p: Product, path: string) {
  const { price, available } = productPrice(p);
  const category = CATEGORY_LABEL[p.category] || "Beer";
  const image = productImage(p);
  const brand = productBrand(p);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: productDescription(p),
    category,
    ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    ...(image ? { image: [image] } : {}),
    ...(p.abvNum !== null ? { additionalProperty: [{ "@type": "PropertyValue", name: "Alcohol by volume", value: p.abvNum, unitText: "percent" }] } : {}),
    offers: {
      "@type": "Offer",
      url: abs(path),
      priceCurrency: "GBP",
      price: price.toFixed(2),
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      availableDeliveryMethod: "https://schema.org/OnSitePickup",
      shippingDetails: shippingDetails(p, price),
      seller: { "@id": STORE_ID },
    },
  };
}

/** One upcoming event, for the Events page. Times are shop time (London), so no offset is written. */
export function eventSchema(e: { title: string; description: string; date: string; time: string | null; price: number; available: boolean; image: string | null }) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    startDate: e.time ? `${e.date}T${e.time}` : e.date,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: NAME, address: { "@type": "PostalAddress", streetAddress: ADDRESS.street, addressLocality: ADDRESS.town, postalCode: ADDRESS.postcode, addressCountry: ADDRESS.country } },
    ...(e.description ? { description: e.description } : {}),
    ...(e.image ? { image: [e.image] } : {}),
    organizer: { "@id": STORE_ID },
    offers: { "@type": "Offer", price: e.price.toFixed(2), priceCurrency: "GBP", availability: e.available ? "https://schema.org/InStock" : "https://schema.org/SoldOut", url: abs("/events") },
  };
}
