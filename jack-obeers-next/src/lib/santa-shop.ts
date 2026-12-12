import { getCatalogue } from "@/lib/catalogue";
import { SANTA, SANTA_HANDLES } from "@/lib/santa";

/** The three Santa ticket products as Shopify has them, or null when any is missing (then the page keeps the request form). Server only. */
export async function santaProducts() {
  if (process.env.CHECKOUT_ENABLED !== "true") return null;
  const cat = await getCatalogue();
  if (!cat.live) return null;
  const found = SANTA.tickets.map((t) => cat.all.find((p) => p.handle === SANTA_HANDLES[t.key]));
  return found.every(Boolean) ? found : null;
}

