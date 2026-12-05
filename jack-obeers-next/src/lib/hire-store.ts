import type { HireBooking, HireMode, HireStatus } from "@/lib/hire";

/**
 * Where keezer bookings are kept. Server only. Same pattern as the events store.
 *
 * mock     In memory. For trying the page and the owners screen without touching Shopify. Resets when the server restarts.
 * shopify  Each booking is a Shopify DRAFT ORDER tagged keezer-hire. A draft order is never a sale: no payment is taken and nothing ships.
 *          It holds the customer's details and dates (as custom attributes), and Michael can edit the prices and send Shopify's own
 *          invoice from it. Needs SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_TOKEN (an Admin API token, server only) with read_draft_orders and
 *          write_draft_orders. Both are free permissions on a custom app, and need Rhys to create the app and approve them.
 *          THE SHOPIFY CODE BELOW HAS NOT BEEN RUN AGAINST A REAL STORE. Test it on a development store first.
 * Choose with HIRE_BACKEND=shopify. Anything else is mock.
 *
 * Nothing on the public site can read other people's details: the public calendar gets dates only (publicDays), never names.
 */

const ADMIN_VERSION = "2025-07";
const TAG = "keezer-hire";

const haveCreds = () => !!(process.env.SHOPIFY_ADMIN_TOKEN || (process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET));

export function hireBackend(): "mock" | "shopify" {
  return process.env.HIRE_BACKEND === "shopify" && process.env.SHOPIFY_STORE_DOMAIN && haveCreds() ? "shopify" : "mock";
}

/**
 * The key for Shopify's Admin API. Apps made in Shopify's Dev Dashboard (the only kind that can be made now) give a client id and secret,
 * and the website swaps those for a key that lasts about 24 hours; it is kept in memory and renewed shortly before it runs out.
 * An older fixed SHOPIFY_ADMIN_TOKEN still works if one exists. UNTESTED against a real store.
 */
let cached: { token: string; until: number } | null = null;
export async function adminToken(): Promise<string> {
  if (process.env.SHOPIFY_ADMIN_TOKEN) return process.env.SHOPIFY_ADMIN_TOKEN;
  if (cached && cached.until > Date.now() + 120_000) return cached.token;
  const res = await fetch(`https://${process.env.SHOPIFY_ADMIN_DOMAIN || process.env.SHOPIFY_STORE_DOMAIN}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: process.env.SHOPIFY_CLIENT_ID || "", client_secret: process.env.SHOPIFY_CLIENT_SECRET || "" }),
    cache: "no-store",
  });
  if (!res.ok) {
    const why = (await res.text().catch(() => "")).slice(0, 200);
    throw new Error(`Shopify token ${res.status} ${why}`);
  }
  const j = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!j.access_token) throw new Error("Shopify gave no token");
  cached = { token: j.access_token, until: Date.now() + (j.expires_in || 3600) * 1000 };
  return cached.token;
}

/* ---------- mock ---------- */
const g = globalThis as unknown as { __joHire?: HireBooking[] };
const mock = (): HireBooking[] => (g.__joHire ||= []);

/* ---------- shopify ---------- */
export async function admin<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://${process.env.SHOPIFY_ADMIN_DOMAIN || process.env.SHOPIFY_STORE_DOMAIN}/admin/api/${ADMIN_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": await adminToken() },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shopify admin ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (json.errors || !json.data) throw new Error("Shopify admin error");
  return json.data;
}

type Attr = { key: string; value: string };
type DraftNode = { id: string; email: string | null; createdAt: string; customAttributes: Attr[] };

const attrs = (b: Omit<HireBooking, "id" | "createdAt">): Attr[] => [
  { key: "hire_status", value: b.status },
  { key: "hire_start", value: b.start },
  { key: "hire_end", value: b.end },
  { key: "hire_mode", value: b.mode },
  { key: "hire_name", value: b.name },
  { key: "hire_phone", value: b.phone },
  { key: "hire_address", value: b.address },
  { key: "hire_notes", value: b.notes },
  { key: "hire_pints", value: b.pints == null ? "" : String(b.pints) },
  { key: "hire_settled", value: b.settled == null ? "" : String(b.settled) },
  { key: "hire_reminded", value: b.reminded ? "yes" : "" },
];

function fromNode(n: DraftNode): HireBooking {
  const a = (k: string) => n.customAttributes.find((x) => x.key === k)?.value || "";
  const pints = a("hire_pints");
  const settled = a("hire_settled");
  return {
    id: n.id,
    name: a("hire_name"),
    email: n.email || "",
    phone: a("hire_phone"),
    start: a("hire_start"),
    end: a("hire_end"),
    mode: (a("hire_mode") === "collect" ? "collect" : "deliver") as HireMode,
    address: a("hire_address"),
    notes: a("hire_notes"),
    status: (["requested", "confirmed", "collected", "completed", "declined", "cancelled"].includes(a("hire_status")) ? a("hire_status") : "requested") as HireStatus,
    createdAt: n.createdAt,
    pints: pints === "" ? null : Number(pints),
    settled: settled === "" ? null : Number(settled),
    reminded: a("hire_reminded") === "yes",
  };
}

async function listShopify(): Promise<HireBooking[]> {
  const d = await admin<{ draftOrders: { nodes: DraftNode[] } }>(
    `query($q: String!) { draftOrders(first: 100, query: $q, sortKey: UPDATED_AT, reverse: true) { nodes { id email createdAt customAttributes { key value } } } }`,
    { q: `tag:${TAG}` },
  );
  return d.draftOrders.nodes.map(fromNode);
}

async function createShopify(b: Omit<HireBooking, "id" | "createdAt">): Promise<string> {
  const d = await admin<{ draftOrderCreate: { draftOrder: { id: string } | null; userErrors: { message: string }[] } }>(
    `mutation($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id } userErrors { message } } }`,
    {
      input: {
        ...(b.email ? { email: b.email } : {}),
        tags: [TAG],
        note: `Keezer hire ${b.start} to ${b.end}, ${b.mode === "deliver" ? "delivery" : "collection"}. Asked for on the website. Nothing has been charged.`,
        customAttributes: attrs(b),
        lineItems: [{ title: `Keezer hire ${b.start} to ${b.end} (price to be agreed)`, quantity: 1, originalUnitPrice: "0.00", requiresShipping: false }],
      },
    },
  );
  const o = d.draftOrderCreate.draftOrder;
  if (!o || d.draftOrderCreate.userErrors.length) throw new Error("Shopify would not save the booking");
  return o.id;
}

async function updateShopify(id: string, b: HireBooking): Promise<void> {
  if (!id.startsWith("gid://shopify/DraftOrder/")) throw new Error("Not a draft order id");
  const d = await admin<{ draftOrderUpdate: { userErrors: { message: string }[] } }>(
    `mutation($id: ID!, $input: DraftOrderInput!) { draftOrderUpdate(id: $id, input: $input) { userErrors { message } } }`,
    { id, input: { customAttributes: attrs(b), tags: [TAG], note: `Keezer hire ${b.start} to ${b.end}, ${b.mode === "deliver" ? "delivery" : "collection"}. Nothing has been charged on the website.` } },
  );
  if (d.draftOrderUpdate.userErrors.length) throw new Error("Shopify would not update the booking");
}

async function deleteShopify(id: string): Promise<void> {
  if (!id.startsWith("gid://shopify/DraftOrder/")) throw new Error("Not a draft order id");
  // only ever remove a keezer booking, so a wrong id can never delete someone's real order
  const c = await admin<{ draftOrder: { tags: string[] } | null }>(`query($id: ID!) { draftOrder(id: $id) { tags } }`, { id });
  if (!c.draftOrder || !c.draftOrder.tags.includes(TAG)) throw new Error("Not a keezer booking");
  const d = await admin<{ draftOrderDelete: { userErrors: { message: string }[] } }>(
    `mutation($input: DraftOrderDeleteInput!) { draftOrderDelete(input: $input) { userErrors { message } } }`,
    { input: { id } },
  );
  if (d.draftOrderDelete.userErrors.length) throw new Error("Shopify would not delete the booking");
}

/* ---------- what the site uses ---------- */
export async function listBookings(): Promise<HireBooking[]> {
  const list = hireBackend() === "shopify" ? await listShopify() : [...mock()];
  return list.sort((a, b) => a.start.localeCompare(b.start));
}

/** Dates only, safe for the public calendar: which bookings hold the keezer. No names, no contact details. */
export async function publicBookings(): Promise<HireBooking[]> {
  const all = await listBookings();
  return all.map((b) => ({ ...b, name: "", email: "", phone: "", address: "", notes: "" }));
}

export async function createBooking(b: Omit<HireBooking, "id" | "createdAt" | "status">, status: HireStatus = "requested"): Promise<string> {
  const full = { ...b, status };
  if (hireBackend() === "shopify") return createShopify(full);
  const id = "hire-" + Math.random().toString(36).slice(2, 10);
  mock().push({ ...full, id, createdAt: new Date().toISOString() });
  return id;
}

export async function updateBooking(id: string, patch: Partial<Pick<HireBooking, "status" | "pints" | "settled" | "reminded" | "start" | "end">>): Promise<void> {
  const current = (await listBookings()).find((x) => x.id === id);
  if (!current) throw new Error("No such booking");
  const next = { ...current, ...patch };
  if (hireBackend() === "shopify") { await updateShopify(id, next); return; }
  const i = mock().findIndex((x) => x.id === id);
  if (i >= 0) mock()[i] = next;
}

/** Removes a booking for good (a test, or one entered by mistake). Cancel or decline instead when the customer should be told. */
export async function deleteBooking(id: string): Promise<void> {
  if (hireBackend() === "shopify") { await deleteShopify(id); return; }
  const i = mock().findIndex((x) => x.id === id);
  if (i >= 0) mock().splice(i, 1);
}

/** A short reference for the customer. */
export const refOf = (id: string): string => (id.startsWith("hire-") ? id.slice(5).toUpperCase() : id.split("/").pop() || id);
