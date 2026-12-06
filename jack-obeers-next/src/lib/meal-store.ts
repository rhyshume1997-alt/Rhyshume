import { admin, hireBackend } from "@/lib/hire-store";
import { MEAL, type MealBooking } from "@/lib/meal";

/** Meal deal table bookings. Same pattern as the keezer: a Shopify DRAFT ORDER tagged meal-deal (never a sale, nothing charged), or memory when Shopify is off. Server only. */
const TAG = "meal-deal";
const g = globalThis as unknown as { __joMeal?: MealBooking[] };
const mock = (): MealBooking[] => (g.__joMeal ||= []);

type Attr = { key: string; value: string };
type Node = { id: string; email: string | null; createdAt: string; tags?: string[]; customAttributes: Attr[] };
const attrs = (b: Omit<MealBooking, "id" | "createdAt" | "email">): Attr[] => [
  { key: "meal_name", value: b.name }, { key: "meal_phone", value: b.phone }, { key: "meal_date", value: b.date },
  { key: "meal_slot", value: b.slot }, { key: "meal_people", value: String(b.people) }, { key: "meal_notes", value: b.notes },
];
function fromNode(n: Node): MealBooking {
  const a = (k: string) => n.customAttributes.find((x) => x.key === k)?.value || "";
  return { id: n.id, name: a("meal_name"), email: n.email || "", phone: a("meal_phone"), date: a("meal_date"), slot: a("meal_slot"), people: Number(a("meal_people")) || 0, notes: a("meal_notes"), createdAt: n.createdAt, reminded: !!n.tags?.includes("reminded") };
}

export async function listMeals(): Promise<MealBooking[]> {
  const list = hireBackend() === "shopify"
    ? (await admin<{ draftOrders: { nodes: Node[] } }>(`query($q: String!) { draftOrders(first: 100, query: $q, sortKey: UPDATED_AT, reverse: true) { nodes { id email createdAt tags customAttributes { key value } } } }`, { q: `tag:${TAG}` })).draftOrders.nodes.map(fromNode)
    : [...mock()];
  return list.filter((b) => b.date).sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
}

export async function createMeal(b: Omit<MealBooking, "id" | "createdAt">): Promise<string> {
  if (hireBackend() === "shopify") {
    const d = await admin<{ draftOrderCreate: { draftOrder: { id: string } | null; userErrors: { message: string }[] } }>(
      `mutation($input: DraftOrderInput!) { draftOrderCreate(input: $input) { draftOrder { id } userErrors { message } } }`,
      { input: { ...(b.email ? { email: b.email } : {}), tags: [TAG], note: `Meal deal table ${b.date} ${b.slot}, ${b.people} people. Booked on the website. Nothing has been charged.`, customAttributes: attrs(b), lineItems: [{ title: `Meal deal ${b.date} ${b.slot}`, quantity: b.people, originalUnitPrice: MEAL.price.toFixed(2), requiresShipping: false }] } },
    );
    const o = d.draftOrderCreate.draftOrder;
    if (!o || d.draftOrderCreate.userErrors.length) throw new Error("Shopify would not save the booking");
    return o.id;
  }
  const id = "meal-" + Math.random().toString(36).slice(2, 10);
  mock().push({ ...b, id, createdAt: new Date().toISOString() });
  return id;
}

/** Removes a meal booking (a cancellation or a test). Only ever a meal-deal draft order. */
export async function deleteMeal(id: string): Promise<void> {
  if (hireBackend() === "shopify") {
    if (!id.startsWith("gid://shopify/DraftOrder/")) throw new Error("Not a draft order id");
    const c = await admin<{ draftOrder: { tags: string[] } | null }>(`query($id: ID!) { draftOrder(id: $id) { tags } }`, { id });
    if (!c.draftOrder || !c.draftOrder.tags.includes(TAG)) throw new Error("Not a meal booking");
    const d = await admin<{ draftOrderDelete: { userErrors: { message: string }[] } }>(`mutation($input: DraftOrderDeleteInput!) { draftOrderDelete(input: $input) { userErrors { message } } }`, { input: { id } });
    if (d.draftOrderDelete.userErrors.length) throw new Error("Shopify would not delete the booking");
    return;
  }
  const i = mock().findIndex((x) => x.id === id);
  if (i >= 0) mock().splice(i, 1);
}

export const mealRef = (id: string): string => (id.startsWith("meal-") ? id.slice(5).toUpperCase() : id.split("/").pop() || id);
