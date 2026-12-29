import { revalidatePath } from "next/cache";
import { categoryOf } from "@/lib/categories";
import { depositOf } from "@/lib/keezer-sale";
import { createKeezerExtras, createShopProduct, createVoucherProduct, listProducts, priceEditorReady, setNoShipping, syncKeezerExtras } from "@/lib/product-prices";
import { getKeezerSale } from "@/lib/settings-store";

/**
 * Puts the keezer (its deposit and its extras) and the gift vouchers on sale by themselves, so nobody has to press a set-up button.
 * Only on the live site: previews never change Shopify. It checks Shopify right before creating anything (so it never makes a second one),
 * makes sure keezer products never take the shop's normal delivery at checkout, and runs at most once every ten minutes per kind per server.
 * A failure is logged and the page simply shows "call or email to order".
 */
const lastTry: Record<string, number> = {};
const running: Record<string, Promise<void> | undefined> = {};

export function ensureOnSale(kind: "keezers" | "vouchers"): Promise<void> {
  if (!priceEditorReady() || process.env.VERCEL_ENV !== "production") return Promise.resolve();
  if (running[kind]) return running[kind]!;
  if (Date.now() - (lastTry[kind] || 0) < 10 * 60_000) return Promise.resolve();
  lastTry[kind] = Date.now();
  running[kind] = (async () => {
    try {
      let rows = await listProducts();
      let changed = false;
      if (kind === "vouchers") {
        if (rows.some((r) => categoryOf(r.type) === "vouchers")) return;
        await createVoucherProduct();
        changed = true;
      } else {
        const s = await getKeezerSale();
        if (!rows.some((r) => categoryOf(r.type) === "keezers")) {
          await createShopProduct({ title: `${s.name} (deposit)`, type: "Keezer", price: depositOf(s).toFixed(2), description: `${s.depositPercent}% deposit on a ${s.name}. The rest is due before delivery.`, image: null, stock: null });
          changed = true;
        }
        if (!rows.some((r) => categoryOf(r.type) === "keezer-extras")) {
          await createKeezerExtras(s.depositPercent);
          changed = true;
        }
        if (changed) rows = await listProducts();
        const kz = rows.find((r) => categoryOf(r.type) === "keezers");
        if (kz?.variants[0]) await setNoShipping(kz.id, kz.variants[0].id);
        const ex = rows.find((r) => categoryOf(r.type) === "keezer-extras");
        if (ex) await syncKeezerExtras(ex.id, s.depositPercent);
      }
      if (changed) console.log(`[auto-setup] ${kind} put on sale in Shopify`);
      lastTry[kind] = Date.now() + 23 * 3600_000; // done: check again tomorrow
      if (changed) { try { revalidatePath("/", "layout"); } catch { /* not allowed while building; pages refresh within 5 minutes anyway */ } }
    } catch (e) {
      console.error(`[auto-setup] ${kind} could not be put on sale:`, e instanceof Error ? e.message : e);
    } finally {
      running[kind] = undefined;
    }
  })();
  return running[kind]!;
}
