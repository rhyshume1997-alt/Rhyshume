import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { abs } from "@/lib/site";

export const revalidate = 3600;

/**
 * Built from the routes and from the live Shopify products. Left out on purpose: /api (forms and checkout), /owners,
 * /members, the old /drinks and /product shelf pages, and product pages while the site is on sample data.
 */
const PAGES: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/beers", priority: 0.9, changeFrequency: "daily" },
  { path: "/ciders", priority: 0.8, changeFrequency: "daily" },
  { path: "/wines", priority: 0.8, changeFrequency: "daily" },
  { path: "/on-tap", priority: 0.7, changeFrequency: "weekly" },
  { path: "/craft-beer-milngavie", priority: 0.8, changeFrequency: "monthly" },
  { path: "/bottle-shop-milngavie", priority: 0.8, changeFrequency: "monthly" },
  { path: "/beer-gift-boxes", priority: 0.7, changeFrequency: "weekly" },
  { path: "/west-highland-way", priority: 0.8, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.7, changeFrequency: "monthly" },
  { path: "/events", priority: 0.7, changeFrequency: "weekly" },
  { path: "/draught-club", priority: 0.6, changeFrequency: "monthly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/legal", priority: 0.2, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "monthly" },
  { path: "/sponsors", priority: 0.4, changeFrequency: "monthly" },
  { path: "/art-and-merch", priority: 0.6, changeFrequency: "weekly" },
  { path: "/keezer-hire", priority: 0.6, changeFrequency: "monthly" },
  { path: "/meal-deal", priority: 0.6, changeFrequency: "monthly" },
  { path: "/menu", priority: 0.8, changeFrequency: "weekly" },
  { path: "/order-food", priority: 0.7, changeFrequency: "weekly" },
  { path: "/christmas-functions", priority: 0.7, changeFrequency: "weekly" },
  { path: "/santa", priority: 0.6, changeFrequency: "weekly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const catalogue = await getCatalogue();
  const products = catalogue.live ? catalogue.all.filter((p) => ["beer", "cider", "wine", "hampers", "deli", "art", "merch"].includes(p.category)).map((p) => ({ url: abs(`/product/${p.handle}`), lastModified, changeFrequency: "weekly" as const, priority: 0.5 })) : [];
  return [...PAGES.map((p) => ({ url: abs(p.path), lastModified, changeFrequency: p.changeFrequency, priority: p.priority })), ...products];
}
