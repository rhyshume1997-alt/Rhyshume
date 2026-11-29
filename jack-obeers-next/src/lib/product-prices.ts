import { admin, hireBackend } from "@/lib/hire-store";

/**
 * Lets the owners change a product's price from /owners. Server only. Uses the Shopify Admin API (write_products).
 * Shopify stays the single source of truth: this just writes to the same price field that the Shopify admin edits,
 * and the website picks it up when the catalogue refreshes (within about 5 minutes).
 */
export type PriceRow = { productId: string; variantId: string; title: string; variant: string; price: string; type: string; status: string };

export const priceEditorReady = (): boolean => hireBackend() === "shopify";

export async function listPriceRows(): Promise<PriceRow[]> {
  const out: PriceRow[] = [];
  let after: string | null = null;
  for (let page = 0; page < 5; page++) {
    const d: { products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { id: string; title: string; productType: string; status: string; variants: { nodes: { id: string; title: string; price: string }[] } }[] } } =
      await admin(
        `query($after: String) { products(first: 50, after: $after, sortKey: TITLE) { pageInfo { hasNextPage endCursor } nodes { id title productType status variants(first: 20) { nodes { id title price } } } } }`,
        { after },
      );
    for (const p of d.products.nodes) {
      for (const v of p.variants.nodes) out.push({ productId: p.id, variantId: v.id, title: p.title, variant: v.title === "Default Title" ? "" : v.title, price: v.price, type: p.productType, status: p.status });
    }
    if (!d.products.pageInfo.hasNextPage) break;
    after = d.products.pageInfo.endCursor;
  }
  return out;
}

/** Whole pounds and pence only, more than 0 and under 1000. Returns "12.50" style text, or null. */
export function cleanPrice(input: unknown): string | null {
  const t = String(input ?? "").trim().replace(/^£/, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  if (!(n > 0) || n >= 1000) return null;
  return n.toFixed(2);
}

export async function setVariantPrice(productId: string, variantId: string, price: string): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/") || !variantId.startsWith("gid://shopify/ProductVariant/")) throw new Error("bad id");
  const d = await admin<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } } }`,
    { productId, variants: [{ id: variantId, price }] },
  );
  const e = d.productVariantsBulkUpdate.userErrors;
  if (e.length) throw new Error(e.map((x) => x.message).join("; "));
}
