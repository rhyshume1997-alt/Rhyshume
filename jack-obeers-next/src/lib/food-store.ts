import { admin, hireBackend } from "@/lib/hire-store";
import { itemById, money, totalPence, type FoodLine } from "@/lib/food";

/**
 * Food orders. Same pattern as the meal deal and the keezer: a Shopify DRAFT ORDER tagged food-order, or memory when Shopify is off. Server only.
 * Pay when I arrive: the draft stays a draft and nothing is charged. Pay online: the customer is sent to the draft order's own Shopify payment page,
 * and when they pay, Shopify turns it into a real order. UNTESTED against a real store (no real payment has been made).
 */
const TAG = "food-order";

/** Online payment for food has its own switch, FOOD_PAY_ONLINE=true, because it has not been tested with a real payment. It also needs checkout on and Shopify connected. */
export const onlinePaymentOn = (): boolean => process.env.FOOD_PAY_ONLINE === "true" && process.env.CHECKOUT_ENABLED === "true" && hireBackend() === "shopify";
export type FoodOrder = { name: string; email: string; phone: string; mode: string; pay: string; date: string; time: string; notes: string; lines: FoodLine[] };

const g = globalThis as unknown as { __joFood?: (FoodOrder & { id: string })[] };
const mock = () => (g.__joFood ||= []);

export const foodRef = (id: string): string => (id.startsWith("food-") ? id.slice(5).toUpperCase() : id.split("/").pop() || id);

export async function createFood(o: FoodOrder): Promise<{ id: string; payUrl: string | null }> {
  if (hireBackend() === "shopify") {
    const lineItems = o.lines.map((l) => {
      const it = itemById(l.id)!;
      return { title: it.option ? `${it.name} (${it.option})` : it.name, quantity: l.qty, originalUnitPrice: (it.pence / 100).toFixed(2), requiresShipping: false };
    });
    const note = `Food order for ${o.mode === "sit-in" ? "SITTING IN" : "COLLECTION"} on ${o.date} at ${o.time}. ${o.pay === "online" ? "Customer is paying online: check it shows as paid before making it." : "Customer will pay on arrival. Nothing has been charged."}`;
    const d = await admin<{ draftOrderCreate: { draftOrder: { id: string; invoiceUrl: string | null } | null; userErrors: { message: string }[] } }>(
      `mutation($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id invoiceUrl } userErrors { message } } }`,
      { input: { email: o.email, tags: [TAG, o.mode], note, lineItems, customAttributes: [
        { key: "food_name", value: o.name }, { key: "food_phone", value: o.phone }, { key: "food_mode", value: o.mode }, { key: "food_pay", value: o.pay },
        { key: "food_date", value: o.date }, { key: "food_time", value: o.time }, { key: "food_notes", value: o.notes },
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
export function describeLines(lines: FoodLine[]): string {
  return lines.map((l) => { const it = itemById(l.id)!; return `${l.qty} x ${it.name}${it.option ? ` (${it.option})` : ""}  ${money(it.pence * l.qty)}`; }).concat(`Total ${money(totalPence(lines))}`).join("\n");
}
