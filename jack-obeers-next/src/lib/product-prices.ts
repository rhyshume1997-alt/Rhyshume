import { admin, hireBackend } from "@/lib/hire-store";
import { EXTRAS, EXTRA_TITLE, EXTRA_TYPE, shareOf } from "@/lib/keezer-info";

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

export const PRODUCT_TYPES = ["Beer", "Cider", "Wine", "Deli", "Hamper", "Artwork", "Merchandise", "Keezer"] as const;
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

export type ShopState = "live" | "soon" | "out" | "off";

export type ProductRow = {
  id: string; title: string; type: string; status: string; description: string;
  stock: number | null; image: string | null; tags: string[];
  variants: { id: string; title: string; price: string }[];
};

const SOON = "jo:soon";
const OUT = "jo:out";
const HELD_KEY = "held_stock";

/** What the four shop buttons mean, from the product's status, tags and stock count. */
export function shopStateOf(status: string, tags: string[], stock: number | null): ShopState {
  if (status !== "ACTIVE") return "off";
  const t = tags.map((x) => x.toLowerCase());
  if (t.includes(SOON) || t.includes("coming-soon")) return "soon";
  if (t.includes(OUT) || stock === 0) return "out";
  return "live";
}

export function shelfTagOf(tags: string[]): string {
  const t = tags.find((x) => x.toLowerCase().startsWith("jo:shelf:"));
  return t ? t.slice("jo:shelf:".length).toLowerCase() : "";
}

type RawProduct = { id: string; title: string; productType: string; status: string; description: string; tags?: string[]; tracksInventory?: boolean; totalInventory?: number; featuredMedia?: { preview: { image: { url: string } | null } | null } | null; variants: { nodes: { id: string; title: string; price: string }[] } };

async function fetchProducts(rich: boolean): Promise<ProductRow[]> {
  const out: ProductRow[] = [];
  let after: string | null = null;
  const extra = rich ? "tracksInventory totalInventory featuredMedia { preview { image { url(transform: { maxWidth: 120, maxHeight: 120 }) } } }" : "";
  for (let page = 0; page < 5; page++) {
    const d: { products: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: RawProduct[] } } =
      await admin(`query($after: String) { products(first: 50, after: $after, sortKey: TITLE) { pageInfo { hasNextPage endCursor } nodes { id title productType status description tags ${extra} variants(first: 20) { nodes { id title price } } } } }`, { after });
    for (const p of d.products.nodes) {
      out.push({
        id: p.id, title: p.title, type: p.productType, status: p.status, description: (p.description || "").slice(0, 1500), tags: p.tags || [],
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

export type ProductEdit = { id: string; title: string; type: string; description: string | null; variantId: string | null; price: string | null; stock: number | null; image: File | null; shelf?: string };

/** Saves the name, kind, description, price (single size products), stock and a replacement photo. Description is only sent when it changed so Shopify's own formatting is not flattened. */
export async function updateShopProduct(p: ProductEdit): Promise<void> {
  if (!p.id.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  if (p.type && !(PRODUCT_TYPES as readonly string[]).includes(p.type) && p.type !== "__keep") throw new Error("bad type");
  const product: Record<string, unknown> = { id: p.id, title: p.title };
  if (p.type && p.type !== "__keep") product.productType = p.type;
  if (p.shelf !== undefined) {
    const cur = await admin<{ product: { tags: string[] } | null }>(`query($id: ID!) { product(id: $id) { tags } }`, { id: p.id });
    const tags = (cur.product?.tags || []).filter((t) => !t.toLowerCase().startsWith("jo:shelf:"));
    if (/^[a-z0-9-]{1,40}$/.test(p.shelf)) tags.push(`jo:shelf:${p.shelf}`);
    product.tags = tags;
  }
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

type Held = Record<string, number | null>;

function parseHeld(raw: string | null | undefined): Held | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const out: Held = {};
    for (const [k, n] of Object.entries(v || {})) {
      if (!k.startsWith("gid://shopify/InventoryItem/")) continue;
      if (n === null) out[k] = null;
      else if (typeof n === "number" && n >= 0 && n <= 100000) out[k] = Math.floor(n);
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

async function writeHeld(productId: string, held: Held | null): Promise<void> {
  if (!held) {
    const d = await admin<{ metafieldsDelete: { userErrors: { message: string }[] } }>(
      `mutation($m: [MetafieldIdentifierInput!]!) { metafieldsDelete(metafields: $m) { userErrors { message } } }`,
      { m: [{ ownerId: productId, namespace: "$app:jackobeers", key: HELD_KEY }] },
    );
    if (d.metafieldsDelete.userErrors.length) throw new Error(d.metafieldsDelete.userErrors.map((x) => x.message).join("; "));
    return;
  }
  const d = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
    `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
    { m: [{ ownerId: productId, namespace: "$app:jackobeers", key: HELD_KEY, type: "json", value: JSON.stringify(held) }] },
  );
  if (d.metafieldsSet.userErrors.length) throw new Error(d.metafieldsSet.userErrors.map((x) => x.message).join("; "));
}

async function setTracked(inventoryItemId: string, tracked: boolean): Promise<void> {
  const d = await admin<{ inventoryItemUpdate: { userErrors: { message: string }[] } }>(
    `mutation($id: ID!, $tracked: Boolean!) { inventoryItemUpdate(id: $id, input: { tracked: $tracked }) { userErrors { message } } }`,
    { id: inventoryItemId, tracked },
  );
  if (d.inventoryItemUpdate.userErrors.length) throw new Error(d.inventoryItemUpdate.userErrors.map((x) => x.message).join("; "));
}

/**
 * The four shop buttons. Live puts it on sale and puts the old stock count back. Coming soon and Out of stock stay on the
 * website but cannot be bought, and the count is remembered. Not live takes it off the website.
 */
export async function setShopState(productId: string, state: ShopState): Promise<string> {
  if (!productId.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  const d = await admin<{ product: { tags: string[]; metafield: { value: string } | null; variants: { nodes: { inventoryItem: { id: string; tracked: boolean }; inventoryQuantity: number | null }[] } } | null }>(
    `query($id: ID!, $ns: String!, $k: String!) { product(id: $id) { tags metafield(namespace: $ns, key: $k) { value } variants(first: 20) { nodes { inventoryItem { id tracked } inventoryQuantity } } } }`,
    { id: productId, ns: "$app:jackobeers", k: HELD_KEY },
  );
  const p = d.product;
  if (!p) throw new Error("Shopify could not find that product");
  const tags = p.tags.filter((t) => !/^jo:(soon|out)$/i.test(t) && t.trim().toLowerCase() !== "coming-soon");
  if (state === "soon") tags.push(SOON);
  if (state === "out") tags.push(OUT);
  const status = state === "off" ? "DRAFT" : "ACTIVE";
  let held = parseHeld(p.metafield?.value);
  const variants = p.variants.nodes.filter((v) => v.inventoryItem?.id);
  if (state === "soon" || state === "out") {
    const next: Held = { ...(held || {}) };
    for (const v of variants) if (next[v.inventoryItem.id] === undefined) next[v.inventoryItem.id] = v.inventoryItem.tracked ? (v.inventoryQuantity ?? 0) : null;
    if (Object.keys(next).length) {
      await writeHeld(productId, next);
      held = next;
    }
    for (const v of variants) await setStock(v.inventoryItem.id, 0);
  }
  if (state === "live" && held) {
    for (const [id, qty] of Object.entries(held)) {
      if (qty === null) await setTracked(id, false);
      else await setStock(id, qty);
    }
    await writeHeld(productId, null);
  }
  const saved = await admin<{ productUpdate: { userErrors: { message: string }[] } }>(
    `mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { userErrors { message } } }`,
    { product: { id: productId, status, tags } },
  );
  if (saved.productUpdate.userErrors.length) throw new Error(saved.productUpdate.userErrors.map((x) => x.message).join("; "));
  const wait = " It can take about 5 minutes to show on the website.";
  if (state === "off") return "Taken off the shop. Press Live when you want it back." + wait;
  if (state === "soon") return "On the shop as coming soon. Customers can see it, and they cannot buy it yet." + wait;
  if (state === "out") return "On the shop as out of stock. Press Live when it is back, and the old count is put back." + wait;
  const sellable = held ? Object.values(held).some((n) => n === null || (typeof n === "number" && n > 0)) : variants.some((v) => !v.inventoryItem.tracked || (v.inventoryQuantity ?? 0) > 0);
  return (sellable ? "On the shop, and customers can buy it." : "On the shop, but the count is 0, so it shows as sold out. Type how many you have and press Save.") + wait;
}

/* ---------- gift vouchers (a Shopify gift card product, one variant per amount) ---------- */

export const VOUCHER_TYPE = "Gift Voucher";
/** The amounts the vouchers start with. The owners change, add and remove amounts after that. */
export const STARTER_VOUCHER_AMOUNTS = ["16.00", "32.00", "48.00", "64.00", "80.00"];
const OPTION = "Amount";
export const voucherLabel = (price: string): string => { const n = Number(price); return `£${n % 1 ? n.toFixed(2) : n.toFixed(0)}`; };

/**
 * Creates the gift voucher product: a Shopify gift card (so Shopify emails the buyer a code once they have paid), with one amount per variant,
 * published to the website's sales channel. Throws with Shopify's own message if the shop cannot sell gift cards.
 */
export async function createVoucherProduct(amounts: string[] = STARTER_VOUCHER_AMOUNTS): Promise<string> {
  const made = await admin<{ productCreate: { product: { id: string } | null; userErrors: { message: string }[] } }>(
    `mutation($product: ProductCreateInput!) { productCreate(product: $product) { product { id } userErrors { message } } }`,
    { product: { title: "Gift Voucher", productType: VOUCHER_TYPE, giftCard: true, status: "ACTIVE", descriptionHtml: "<p>A Jack O'Beers and Deli gift voucher. Shopify emails the gift card code once it is paid for.</p>" } },
  );
  const prod = made.productCreate.product;
  if (!prod || made.productCreate.userErrors.length) throw new Error(made.productCreate.userErrors.map((e) => e.message).join("; ") || "Shopify would not create the gift voucher");
  const opt = await admin<{ productOptionsCreate: { product: { variants: { nodes: { id: string; selectedOptions: { name: string; value: string }[] }[] } } | null; userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $options: [OptionCreateInput!]!) { productOptionsCreate(productId: $productId, options: $options, variantStrategy: CREATE) { product { variants(first: 50) { nodes { id selectedOptions { name value } } } } userErrors { message } } }`,
    { productId: prod.id, options: [{ name: OPTION, values: amounts.map((a) => ({ name: voucherLabel(a) })) }] },
  );
  if (!opt.productOptionsCreate.product || opt.productOptionsCreate.userErrors.length) throw new Error(opt.productOptionsCreate.userErrors.map((e) => e.message).join("; ") || "Shopify would not add the amounts");
  const byLabel = new Map(amounts.map((a) => [voucherLabel(a), a]));
  const variants = opt.productOptionsCreate.product.variants.nodes
    .map((v) => ({ id: v.id, price: byLabel.get(v.selectedOptions.find((o) => o.name === OPTION)?.value || "") }))
    .filter((v): v is { id: string; price: string } => !!v.price);
  if (variants.length) {
    const up = await admin<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(
      `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } } }`,
      { productId: prod.id, variants },
    );
    if (up.productVariantsBulkUpdate.userErrors.length) throw new Error(up.productVariantsBulkUpdate.userErrors.map((e) => e.message).join("; "));
  }
  const pubs = await publicationIds();
  if (pubs.length) {
    await admin(`mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { message } } }`, { id: prod.id, input: pubs.map((publicationId) => ({ publicationId })) });
  }
  return prod.id;
}

/** Adds an amount to the gift voucher. */
export async function addVoucherAmount(productId: string, price: string): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/")) throw new Error("bad id");
  const d = await admin<{ productVariantsBulkCreate: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkCreate(productId: $productId, variants: $variants) { userErrors { message } } }`,
    { productId, variants: [{ price, optionValues: [{ optionName: OPTION, name: voucherLabel(price) }] }] },
  );
  if (d.productVariantsBulkCreate.userErrors.length) throw new Error(d.productVariantsBulkCreate.userErrors.map((e) => e.message).join("; "));
}

/** Changes an amount: the price and its label move together, so a £16 voucher never shows as £20. */
export async function setVoucherAmount(productId: string, variantId: string, price: string): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/") || !variantId.startsWith("gid://shopify/ProductVariant/")) throw new Error("bad id");
  const d = await admin<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } } }`,
    { productId, variants: [{ id: variantId, price, optionValues: [{ optionName: OPTION, name: voucherLabel(price) }] }] },
  );
  if (d.productVariantsBulkUpdate.userErrors.length) throw new Error(d.productVariantsBulkUpdate.userErrors.map((e) => e.message).join("; "));
}

/** Removes an amount. Shopify will not remove the last one, so take the whole voucher off with Not live instead. */
export async function removeVoucherAmount(productId: string, variantId: string): Promise<void> {
  if (!productId.startsWith("gid://shopify/Product/") || !variantId.startsWith("gid://shopify/ProductVariant/")) throw new Error("bad id");
  const d = await admin<{ productVariantsBulkDelete: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $variantsIds: [ID!]!) { productVariantsBulkDelete(productId: $productId, variantsIds: $variantsIds) { userErrors { message } } }`,
    { productId, variantsIds: [variantId] },
  );
  if (d.productVariantsBulkDelete.userErrors.length) throw new Error(d.productVariantsBulkDelete.userErrors.map((e) => e.message).join("; "));
}

/** Replaces a product's photo (the new one goes on, then the old ones come off). */
export async function replaceProductPhoto(productId: string, f: File, alt: string): Promise<void> {
  const before = await admin<{ product: { media: { nodes: { id: string }[] } } | null }>(`query($id: ID!) { product(id: $id) { media(first: 20) { nodes { id } } } }`, { id: productId });
  await attachImage(productId, f, alt);
  const old = before.product?.media.nodes.map((m) => m.id) ?? [];
  if (old.length) {
    try { await admin(`mutation($id: ID!, $m: [ID!]!) { productDeleteMedia(productId: $id, mediaIds: $m) { mediaUserErrors { message } } }`, { id: productId, m: old }); } catch (e) { console.error("old photo remove failed", e); }
  }
}

/** Marks a product's variant as not needing Shopify shipping, so checkout never adds the shop's normal delivery to it. Used for the keezer deposit. */
export async function setNoShipping(productId: string, variantId: string): Promise<void> {
  const r = await admin<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(
    `mutation($id: ID!, $v: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $id, variants: $v) { userErrors { message } } }`,
    { id: productId, v: [{ id: variantId, inventoryItem: { requiresShipping: false } }] },
  );
  if (r.productVariantsBulkUpdate.userErrors.length) throw new Error(r.productVariantsBulkUpdate.userErrors[0].message);
}

/** Creates the "Keezer order extras" product: one variant per delivery band, installation and care plan, each at the deposit share of its price,
 * none needing Shopify shipping (keezer delivery is priced on the keezer pages). */
export async function createKeezerExtras(depositPercent: number): Promise<string> {
  const made = await admin<{ productCreate: { product: { id: string } | null; userErrors: { message: string }[] } }>(
    `mutation($product: ProductCreateInput!) { productCreate(product: $product) { product { id } userErrors { message } } }`,
    { product: { title: EXTRA_TITLE, productType: EXTRA_TYPE, status: "ACTIVE", descriptionHtml: "<p>Delivery, installation and Keezer Care plans chosen with a keezer. The deposit share is paid now and the rest before delivery.</p>" } },
  );
  const prod = made.productCreate.product;
  if (!prod || made.productCreate.userErrors.length) throw new Error(made.productCreate.userErrors.map((e) => e.message).join("; ") || "Shopify would not create the keezer extras");
  const opt = await admin<{ productOptionsCreate: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $options: [OptionCreateInput!]!) { productOptionsCreate(productId: $productId, options: $options, variantStrategy: CREATE) { userErrors { message } } }`,
    { productId: prod.id, options: [{ name: "Extra", values: EXTRAS.map((e) => ({ name: e.label })) }] },
  );
  if (opt.productOptionsCreate.userErrors.length) throw new Error(opt.productOptionsCreate.userErrors.map((e) => e.message).join("; "));
  await syncKeezerExtras(prod.id, depositPercent);
  const pubs = await publicationIds();
  if (pubs.length) {
    await admin(`mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { message } } }`, { id: prod.id, input: pubs.map((publicationId) => ({ publicationId })) });
  }
  return prod.id;
}

/** Sets every extra to its deposit share and to need no Shopify shipping. Run on creation and whenever the owners change the deposit. */
export async function syncKeezerExtras(productId: string, depositPercent: number): Promise<void> {
  const got = await admin<{ product: { variants: { nodes: { id: string; selectedOptions: { name: string; value: string }[] }[] } } | null }>(
    `query($id: ID!) { product(id: $id) { variants(first: 50) { nodes { id selectedOptions { name value } } } } }`, { id: productId },
  );
  const byLabel = new Map(EXTRAS.map((e) => [e.label, e.price]));
  const variants = (got.product?.variants.nodes || []).flatMap((v) => {
    const price = byLabel.get(v.selectedOptions.find((o) => o.name === "Extra")?.value || "");
    return price === undefined ? [] : [{ id: v.id, price: shareOf(price, depositPercent).toFixed(2), inventoryItem: { requiresShipping: false, tracked: false } }];
  });
  if (!variants.length) return;
  const up = await admin<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(
    `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } } }`,
    { productId, variants },
  );
  if (up.productVariantsBulkUpdate.userErrors.length) throw new Error(up.productVariantsBulkUpdate.userErrors.map((e) => e.message).join("; "));
}
