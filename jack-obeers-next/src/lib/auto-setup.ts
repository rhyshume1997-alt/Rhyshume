import { revalidatePath } from "next/cache";
import { categoryOf } from "@/lib/categories";
import { depositOf } from "@/lib/keezer-sale";
import { createShopProduct, createVoucherProduct, listProducts, priceEditorReady, setNoShipping } from "@/lib/product-prices";
import { getKeezerSale } from "@/lib/settings-store";

/**
 * Puts the keezer deposit and the gift vouchers on sale by themselves, so nobody has to press a set-up button. It runs only while the product
 * is missing from Shopify, checks Shopify again right before creating anything (so it never makes a second one), and tries at most once every
 * ten minutes per kind. A failure (for example a Shopify plan without gift cards) is logged and the page simply shows "call or email to order".
 */
const lastTry: Record<string, number> = {};
const running: Record<string, Promise<void> | undefined> = {};

export function ensureOnSale(kind: "keezers" | "vouchers"): Promise<void> {
  if (!priceEditorReady()) return Promise.resolve();
  if (running[kind]) return running[kind]!;
  if (Date.now() - (lastTry[kind] || 0) < 10 * 60_000) return Promise.resolve();
  lastTry[kind] = Date.now();
  running[kind] = (async () => {
    try {
      const rows = await listProducts();
      if (rows.some((r) => categoryOf(r.type) === kind)) return; // already there: nothing to do
      if (kind === "keezers") {
        const s = await getKeezerSale();
        await createShopProduct({ title: `${s.name} (deposit)`, type: "Keezer", price: depositOf(s).toFixed(2), description: `${s.depositPercent}% deposit on a ${s.name}. The rest, and delivery, are due before delivery.`, image: null, stock: null });
        const made = (await listProducts()).find((r) => categoryOf(r.type) === "keezers");
        if (made?.variants[0]) await setNoShipping(made.id, made.variants[0].id).catch((e) => console.error("[auto-setup] keezer no-shipping failed", e));
      } else {
        await createVoucherProduct();
      }
      console.log(`[auto-setup] ${kind} put on sale in Shopify`);
      try { revalidatePath("/", "layout"); } catch { /* not allowed while building; the page refreshes within 5 minutes anyway */ }
    } catch (e) {
      console.error(`[auto-setup] ${kind} could not be put on sale:`, e instanceof Error ? e.message : e);
    } finally {
      running[kind] = undefined;
    }
  })();
  return running[kind]!;
}
