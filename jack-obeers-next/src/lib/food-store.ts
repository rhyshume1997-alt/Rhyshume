import { admin, hireBackend } from "@/lib/hire-store";
import { FOOD_ITEMS, itemById, money, totalPence, type FoodItem, type FoodLine } from "@/lib/food";

/**
 * Food orders. Same pattern as the meal deal and the keezer: a Shopify DRAFT ORDER tagged food-order, or memory when Shopify is off. Server only.
 * Pay when I arrive: the draft stays a draft and nothing is charged. Pay online: the customer is sent to the draft order's own Shopify payment page,
 * and when they pay, Shopify turns it into a real order. UNTESTED against a real store (no real payment has been made).
 */
const TAG = "food-order";

/** Online payment for food has its own switch, FOOD_PAY_ONLINE=true, because it has not been tested with a real payment. It also needs checkout on and Shopify connected. */
export const onlinePaymentOn = (): boolean => process.env.FOOD_PAY_ONLINE === "true" && process.env.CHECKOUT_ENABLED === "true" && hireBackend() === "shopify";
export type FoodOrder = { name: string; email: string; phone: string; mode: string; pay: string; date: string; time: string; notes: string; lines: FoodLine[]; address?: string; postcode?: string; deliveryPence?: number };

const g = globalThis as unknown as { __joFood?: (FoodOrder & { id: string })[] };
const mock = () => (g.__joFood ||= []);

export const foodRef = (id: string): string => (id.startsWith("food-") ? id.slice(5).toUpperCase() : id.split("/").pop() || id);

export async function createFood(o: FoodOrder, items: FoodItem[] = FOOD_ITEMS): Promise<{ id: string; payUrl: string | null }> {
  if (hireBackend() === "shopify") {
    const lineItems = o.lines.map((l) => {
      const it = itemById(l.id, items)!;
      return { title: it.option ? `${it.name} (${it.option})` : it.name, quantity: l.qty, originalUnitPrice: (it.pence / 100).toFixed(2), requiresShipping: o.mode === "deliver" };
    });
    if (o.deliveryPence) lineItems.push({ title: "Local delivery", quantity: 1, originalUnitPrice: (o.deliveryPence / 100).toFixed(2), requiresShipping: false });
    const how = o.mode === "sit-in" ? "SITTING IN" : o.mode === "deliver" ? `DELIVERY to ${o.address || ""}, ${o.postcode || ""}` : "COLLECTION";
    const note = `Order for ${how} on ${o.date} at ${o.time}. ${o.pay === "online" ? "Customer is paying online: check it shows as paid before making it." : "Customer will pay on arrival. Nothing has been charged."}`;
    const d = await admin<{ draftOrderCreate: { draftOrder: { id: string; invoiceUrl: string | null } | null; userErrors: { message: string }[] } }>(
      `mutation($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id invoiceUrl } userErrors { message } } }`,
      { input: { email: o.email, tags: [TAG, o.mode], note, lineItems, customAttributes: [
        { key: "food_name", value: o.name }, { key: "food_phone", value: o.phone }, { key: "food_mode", value: o.mode }, { key: "food_pay", value: o.pay },
        { key: "food_date", value: o.date }, { key: "food_time", value: o.time }, { key: "food_notes", value: o.notes },
        { key: "food_address", value: o.address || "" }, { key: "food_postcode", value: o.postcode || "" },
      ] } },
    );
    const x = d.draftOrderCreate.draftOrder;
    if (!x || d.draftOrderCreate.userErrors.length) throw new Error("Shopify would not save the order");
    if (o.pay === "online" && !x.invoiceUrl) throw new Error("Shopify gave no payment page");
    return { id: x.id, payUrl: o.pay === "online" ? x.invoiceUrl : null };
  }
  const id = "food-" + Math.random().toString(36).slice(2, 10);
  mock().push({ ...o, id });
  return { id, payUrl: null };
}

/** The order as plain text lines, for emails. */
export function describeLines(lines: FoodLine[], items: FoodItem[] = FOOD_ITEMS, deliveryPence = 0): string {
  const rows = lines.map((l) => { const it = itemById(l.id, items); return it ? `${l.qty} x ${it.name}${it.option ? ` (${it.option})` : ""}  ${money(it.pence * l.qty)}` : `${l.qty} x ${l.id}`; });
  if (deliveryPence) rows.push(`Local delivery  ${money(deliveryPence)}`);
  return rows.concat(`Total ${money(totalPence(lines, items) + deliveryPence)}`).join("\n");
}

export type FoodRow = FoodOrder & { id: string; paid: boolean; total: string; items: string; tags: string[]; payUrl: string | null };
type ListNode = { id: string; email: string | null; status: string; tags: string[]; invoiceUrl: string | null; totalPriceSet: { shopMoney: { amount: string } }; customAttributes: { key: string; value: string }[]; lineItems: { nodes: { title: string; quantity: number }[] } };

/** Food orders for the owners page, newest day first. A paid online order shows as paid because Shopify completes the draft when it is paid. */
export async function listFood(): Promise<FoodRow[]> {
  if (hireBackend() !== "shopify") {
    return mock().map((o) => ({ ...o, tags: [] as string[], payUrl: null, paid: false, total: money(totalPence(o.lines)), items: o.lines.map((l) => `${l.qty} x ${itemById(l.id)?.name || l.id}`).join(", ") }));
  }
  const d = await admin<{ draftOrders: { nodes: ListNode[] } }>(
    `query($q: String!) { draftOrders(first: 100, query: $q, sortKey: UPDATED_AT, reverse: true) { nodes { id email status tags invoiceUrl totalPriceSet { shopMoney { amount } } customAttributes { key value } lineItems(first: 30) { nodes { title quantity } } } } }`,
    { q: `tag:${TAG}` },
  );
  return d.draftOrders.nodes.map((n) => {
    const a = (k: string) => n.customAttributes.find((x) => x.key === k)?.value || "";
    return { id: n.id, name: a("food_name"), email: n.email || "", phone: a("food_phone"), mode: a("food_mode"), pay: a("food_pay"), date: a("food_date"), time: a("food_time"), notes: a("food_notes"), address: a("food_address"), postcode: a("food_postcode"), lines: [], paid: n.status === "COMPLETED", tags: n.tags, payUrl: n.invoiceUrl, total: `£${Number(n.totalPriceSet.shopMoney.amount).toFixed(2)}`, items: n.lineItems.nodes.map((l) => `${l.quantity} x ${l.title}`).join(", ") };
  }).filter((o) => o.date).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** Marks a draft order with a tag, so an automatic email can never be sent twice for it. */
export async function addDraftTag(id: string, tag: string): Promise<void> {
  if (hireBackend() !== "shopify") return;
  if (!id.startsWith("gid://shopify/DraftOrder/")) throw new Error("Not a draft order id");
  const r = await admin<{ tagsAdd: { userErrors: { message: string }[] } }>(`mutation($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { userErrors { message } } }`, { id, tags: [tag] });
  if (r.tagsAdd.userErrors.length) throw new Error("Shopify would not tag the order");
}
