/** Events Michael has confirmed that are not Shopify products yet. Shown on the Events page and on the home page. */
export type FeaturedEvent = { id: string; title: string; start: string; end: string; when: string; text: string; href: string; cta: string };

export const FEATURED: FeaturedEvent[] = [
  { id: "santa", title: "Christmas lunch with Santa", start: "2026-12-13", end: "2026-12-20", when: "Sunday 13 and Sunday 20 December, 12pm to 1:15pm and 1:45pm to 3pm", text: "Meet Santa, with a kids' lunch and an optional parents' lunch deal. Santa visit only £5.95 (under 3s), kids' lunch £12.95 (ages 3+), parents' deal £10.95. Booking is essential and full payment is needed to secure your places.", href: "/santa", cta: "Book Santa lunch" },
  { id: "wine-tasting", title: "Scottish wine tasting", start: "2026-12-11", end: "2026-12-11", when: "Friday 11 December, 11am to 7pm", text: "It's free, and runs from 11am to 7pm.", href: "", cta: "" },
];
