import { admin, hireBackend } from "@/lib/hire-store";
import { SANTA, santaTotal, type SantaBooking, type SantaKey, type SantaQty } from "@/lib/santa";

/** Santa lunch bookings. Same pattern as the meal deal: a Shopify DRAFT ORDER tagged santa-lunch (never a sale, nothing charged), or memory when Shopify is off. Server only. */
const TAG = "santa-lunch";
const g = globalThis as unknown as { __joSanta?: SantaBooking[] };
const mock = (): SantaBooking[] => (g.__joSanta ||= []);

type Attr = { key: string; value: string };
type Node = { id: string; email: string | null; createdAt: string; customAttributes: Attr[] };
const attrs = (b: Omit<SantaBooking, "id" | "createdAt" | "email">): Attr[] => [
  { key: "santa_name", value: b.name }, { key: "santa_phone", value: b.phone }, { key: "santa_date", value: b.date }, { key: "santa_slot", value: b.slot },
  ...SANTA.tickets.map((t) => ({ key: `santa_${t.key}`, value: String(b.qty[t.key] || 0) })),
  { key: "santa_notes", value: b.notes },
];
function fromNode(n: Node): SantaBooking {
  const a = (k: string) => n.customAttributes.find((x) => x.key === k)?.value || "";
  const qty = Object.fromEntries(SANTA.tickets.map((t) => [t.key, Number(a(`santa_${t.key}`)) || 0])) as SantaQty;
  return { id: n.id, name: a("santa_name"), email: n.email || "", phone: a("santa_phone"), date: a("santa_date"), slot: a("santa_slot"), qty, notes: a("santa_notes"), createdAt: n.createdAt };
}

export async function listSanta(): Promise<SantaBooking[]> {
  const list = hireBackend() === "shopify"
    ? (await admin<{ draftOrders: { nodes: Node[] } }>(`query($q: String!) { draftOrders(first: 100, query: $q, sortKey: UPDATED_AT, reverse: true) { nodes { id email createdAt customAttributes { key value } } } }`, { q: `tag:${TAG}` })).draftOrders.nodes.map(fromNode)
    : [...mock()];
  return list.filter((b) => b.date).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
}

export async function createSanta(b: Omit<SantaBooking, "id" | "createdAt">): Promise<string> {
  if (hireBackend() === "shopify") {
    const lineItems = SANTA.tickets.filter((t) => b.qty[t.key as SantaKey] > 0).map((t) => ({ title: `Santa lunch ${b.date} ${b.slot}: ${t.name}`, quantity: b.qty[t.key as SantaKey], originalUnitPrice: t.price.toFixed(2), requiresShipping: false }));
    const d = await admin<{ draftOrderCreate: { draftOrder: { id: string } | null; userErrors: { message: string }[] } }>(
      `mutation($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id } userErrors { message } } }`,
      { input: { ...(b.email ? { email: b.email } : {}), tags: [TAG], note: `Christmas lunch with Santa ${b.date} ${b.slot}, total £${santaTotal(b.qty).toFixed(2)}. Requested on the website. NOTHING HAS BEEN CHARGED: full payment is still to be taken to secure the places.`, customAttributes: attrs(b), lineItems } },
    );
    const o = d.draftOrderCreate.draftOrder;
    if (!o || d.draftOrderCreate.userErrors.length) throw new Error("Shopify would not save the booking");
    return o.id;
  }
  const id = "santa-" + Math.random().toString(36).slice(2, 10);
  mock().push({ ...b, id, createdAt: new Date().toISOString() });
  return id;
}

/** Removes a Santa booking (a cancellation or a test). Only ever a santa-lunch draft order. */
export async function deleteSanta(id: string): Promise<void> {
  if (hireBackend() === "shopify") {
    if (!id.startsWith("gid://shopify/DraftOrder/")) throw new Error("Not a draft order id");
    const c = await admin<{ draftOrder: { tags: string[] } | null }>(`query($id: ID!) { draftOrder(id: $id) { tags } }`, { id });
    if (!c.draftOrder || !c.draftOrder.tags.includes(TAG)) throw new Error("Not a Santa booking");
    const d = await admin<{ draftOrderDelete: { userErrors: { message: string }[] } }>(`mutation($input: DraftOrderDeleteInput!) { draftOrderDelete(input: $input) { userErrors { message } } }`, { input: { id } });
    if (d.draftOrderDelete.userErrors.length) throw new Error("Shopify would not delete the booking");
    return;
  }
  const i = mock().findIndex((x) => x.id === id);
  if (i >= 0) mock().splice(i, 1);
}

export const santaRef = (id: string): string => (id.startsWith("santa-") ? id.slice(6).toUpperCase() : id.split("/").pop() || id);
