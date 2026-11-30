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

/**
 * Which sales channels a new product is published to. SHOPIFY_PUBLICATION_ID wins if set; otherwise every channel whose name contains
 * "Headless" (the one the website's Storefront token reads) or "Online Store" is used.
 */
let pubCache: string[] | null = null;
export async function publicationIds(): Promise<string[]> {
  if (process.env.SHOPIFY_PUBLICATION_ID) return [process.env.SHOPIFY_PUBLICATION_ID];
  if (pubCache) return pubCache;
  const d = await admin<{ publications: { nodes: { id: string; name: string }[] } }>(`query { publications(first: 20) { nodes { id name } } }`, {});
  const ids = d.publications.nodes.filter((p) => /headless|online store/i.test(p.name)).map((p) => p.id);
  if (ids.length) pubCache = ids;
  return ids;
}

export const PRODUCT_TYPES = ["Beer", "Cider", "Wine", "Deli", "Hamper", "Artwork", "Merchandise"] as const;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE = 4 * 1024 * 1024;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type NewProduct = { title: string; type: string; price: string; description: string; image: File | null; stock: number | null };

export function checkImage(f: File | null): string | null {
  if (!f || f.size === 0) return null;
  if (!IMAGE_TYPES.includes(f.type)) return "The photo must be a JPG, PNG or WebP picture.";
  if (f.size > MAX_IMAGE) return "That photo is over 4 MB. Please use a smaller one.";
  return null;
}

async function attachImage(productId: string, f: File, alt: string): Promise<void> {
  const staged = await admin<{ stagedUploadsCreate: { stagedTargets: { url: string; resourceUrl: string; parameters: { name: string; value: string }[] }[]; userErrors: { message: string }[] } }>(
    `mutation($input: [StagedUploadInput!]!) { stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { message } } }`,
    { input: [{ resource: "IMAGE", filename: f.name.replace(/[^\w.\-]+/g, "_").slice(0, 80) || "photo.jpg", mimeType: f.type, fileSize: String(f.size), httpMethod: "POST" }] },
  );
  const t = staged.stagedUploadsCreate.stagedTargets[0];
  if (!t || staged.stagedUploadsCreate.userErrors.length) throw new Error("Shopify would not take the photo");
  const body = new FormData();
  for (const p of t.parameters) body.append(p.name, p.value);
  body.append("file", f);
  const up = await fetch(t.url, { method: "POST", body });
  if (!up.ok) throw new Error(`photo upload ${up.status}`);
  const m = await admin<{ productCreateMedia: { mediaUserErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $media: [CreateMediaInput!]!) { productCreateMedia(productId: $productId, media: $media) { mediaUserErrors { message } } }`,
    { productId, media: [{ originalSource: t.resourceUrl, alt: alt.slice(0, 120), mediaContentType: "IMAGE" }] },
  );
  if (m.productCreateMedia.mediaUserErrors.length) throw new Error("Shopify would not attach the photo");
}

/** Turns on stock counting for the item and sets how many are in. */
async function setStock(inventoryItemId: string, qty: number): Promise<void> {
  const q = Math.max(0, Math.min(100000, Math.floor(qty)));
  await admin(`mutation($id: ID!) { inventoryItemUpdate(id: $id, input: { tracked: true }) { userErrors { message } } }`, { id: inventoryItemId });
  const loc = await admin<{ locations: { nodes: { id: string }[] } }>(`{ locations(first: 1) { nodes { id } } }`, {});
  const locationId = loc.locations.nodes[0]?.id;
  if (!locationId) throw new Error("no location");
  const r = await admin<{ inventorySetQuantities: { userErrors: { message: string }[] } }>(
    `mutation($input: InventorySetQuantitiesInput!) { inventorySetQuantities(input: $input) { userErrors { message } } }`,
    { input: { name: "available", reason: "correction", ignoreCompareQuantity: true, quantities: [{ inventoryItemId, locationId, quantity: q }] } },
  );
  if (r.inventorySetQuantities.userErrors.length) throw new Error(r.inventorySetQuantities.userErrors.map((x) => x.message).join("; "));
}

/** Makes an active product with one price, publishes it to the shop's channels and attaches the photo. Returns the product id. */
export async function createShopProduct(p: NewProduct): Promise<string> {
  if (!(PRODUCT_TYPES as readonly string[]).includes(p.type)) throw new Error("bad type");
  const made = await admin<{ productCreate: { product: { id: string; variants: { nodes: { id: string; inventoryItem: { id: string } }[] } } | null; userErrors: { message: string }[] } }>(
    `mutation($product: ProductCreateInput!) { productCreate(product: $product) { product { id variants(first: 1) { nodes { id inventoryItem { id } } } } userErrors { message } } }`,
    { product: { title: p.title, descriptionHtml: p.description ? `<p>${esc(p.description).replace(/\n+/g, "</p><p>")}</p>` : "", productType: p.type, status: "ACTIVE" } },
  );
  const prod = made.productCreate.product;
  if (!prod || made.productCreate.userErrors.length) throw new Error("Shopify would not create the product");
  const variant = prod.variants.nodes[0];
  if (variant) await setVariantPrice(prod.id, variant.id, p.price);
  if (variant && p.stock !== null) {
    try { await setStock(variant.inventoryItem.id, p.stock); } catch (e) { console.error("stock failed", e); }
  }
  const pubs = await publicationIds();
  if (pubs.length) {
    await admin(`mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { message } } }`, { id: prod.id, input: pubs.map((publicationId) => ({ publicationId })) });
  }
  if (p.image && p.image.size > 0) {
    try { await attachImage(prod.id, p.image, p.title); } catch (e) { console.error("photo failed", e); }
  }
  return prod.id;
}

/** Takes a product off the shop (archived, not deleted), or puts it back on. */
export async function setProductActive(productId: string, active: boolean): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  const d = await admin<{ productUpdate: { userErrors: { message: string }[] } }>(
    `mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { userErrors { message } } }`,
    { product: { id: productId, status: active ? "ACTIVE" : "ARCHIVED" } },
  );
  if (d.productUpdate.userErrors.length) throw new Error(d.productUpdate.userErrors.map((x) => x.message).join("; "));
}

/* ---------- editing and deleting products ---------- */

export type ProductRow = {
  id: string; title: string; type: string; status: string; description: string;
  stock: number | null; image: string | null;
  variants: { id: string; title: string; price: string }[];
};

type RawProduct = { id: string; title: string; productType: string; status: string; description: string; tracksInventory?: boolean; totalInventory?: number; featuredMedia?: { preview: { image: { url: string } | null } | null } | null; variants: { nodes: { id: string; title: string; price: string }[] } };

async function fetchProducts(rich: boolean): Promise<ProductRow[]> {
  const out: ProductRow[] = [];
  let after: string | null = null;
  const extra = rich ? "tracksInventory totalInventory featuredMedia { preview { image { url(transform: { maxWidth: 120, maxHeight: 120 }) } } }" : "";
  for (let page = 0; page < 5; page++) {
    const d: { products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: RawProduct[] } } =
      await admin(`query($after: String) { products(first: 50, after: $after, sortKey: TITLE) { pageInfo { hasNextPage endCursor } nodes { id title productType status description ${extra} variants(first: 20) { nodes { id title price } } } } }`, { after });
    for (const p of d.products.nodes) {
      out.push({
        id: p.id, title: p.title, type: p.productType, status: p.status, description: (p.description || "").slice(0, 1500),
        stock: p.tracksInventory && p.variants.nodes.length === 1 && typeof p.totalInventory === "number" ? p.totalInventory : null,
        image: p.featuredMedia?.preview?.image?.url ?? null,
        variants: p.variants.nodes.map((v) => ({ id: v.id, title: v.title === "Default Title" ? "" : v.title, price: v.price })),
      });
    }
    if (!d.products.pageInfo.hasNextPage) break;
    after = d.products.pageInfo.endCursor;
  }
  return out;
}

/** Every product with its sizes, for the edit list. Stock and the small photo are a bonus: if Shopify refuses those fields the list still loads without them. */
export async function listProducts(): Promise<ProductRow[]> {
  try { return await fetchProducts(true); } catch (e) { console.error("rich product list failed, trying the plain one", e); return fetchProducts(false); }
}

export type ProductEdit = { id: string; title: string; type: string; description: string | null; variantId: string | null; price: string | null; stock: number | null; image: File | null };

/** Saves the name, kind, description, price (single size products), stock and a replacement photo. Description is only sent when it changed so Shopify's own formatting is not flattened. */
export async function updateShopProduct(p: ProductEdit): Promise<void> {
  if (!p.id.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  if (p.type && !(PRODUCT_TYPES as readonly string[]).includes(p.type) && p.type !== "__keep") throw new Error("bad type");
  const product: Record<string, unknown> = { id: p.id, title: p.title };
  if (p.type && p.type !== "__keep") product.productType = p.type;
  if (p.description !== null) product.descriptionHtml = p.description ? `<p>${esc(p.description).replace(/\n+/g, "</p><p>")}</p>` : "";
  const d = await admin<{ productUpdate: { userErrors: { message: string }[] } }>(
    `mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { userErrors { message } } }`,
    { product },
  );
  if (d.productUpdate.userErrors.length) throw new Error(d.productUpdate.userErrors.map((x) => x.message).join("; "));
  if (p.variantId && p.price) await setVariantPrice(p.id, p.variantId, p.price);
  if (p.variantId && p.stock !== null) {
    // Only trust the variant if it really belongs to this product.
    const v = await admin<{ productVariant: { product: { id: string }; inventoryItem: { id: string } } | null }>(`query($id: ID!) { productVariant(id: $id) { product { id } inventoryItem { id } } }`, { id: p.variantId });
    if (v.productVariant && v.productVariant.product.id === p.id) await setStock(v.productVariant.inventoryItem.id, p.stock);
  }
  if (p.image && p.image.size > 0) {
    const before = await admin<{ product: { media: { nodes: { id: string }[] } } | null }>(`query($id: ID!) { product(id: $id) { media(first: 20) { nodes { id } } } }`, { id: p.id });
    await attachImage(p.id, p.image, p.title);
    const old = before.product?.media.nodes.map((m) => m.id) ?? [];
    if (old.length) {
      try { await admin(`mutation($id: ID!, $m: [ID!]!) { productDeleteMedia(productId: $id, mediaIds: $m) { mediaUserErrors { message } } }`, { id: p.id, m: old }); } catch (e) { console.error("old photo remove failed", e); }
    }
  }
}

/** Deletes the product for good. Hiding it (see setProductActive) is the safe choice. */
export async function deleteShopProduct(productId: string): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  const d = await admin<{ productDelete: { deletedProductId: string | null; userErrors: { message: string }[] } }>(
    `mutation($input: ProductDeleteInput!) { productDelete(input: $input) { deletedProductId userErrors { message } } }`,
    { input: { id: productId } },
  );
  if (d.productDelete.userErrors.length || !d.productDelete.deletedProductId) throw new Error(d.productDelete.userErrors.map((x) => x.message).join("; ") || "not deleted");
}
