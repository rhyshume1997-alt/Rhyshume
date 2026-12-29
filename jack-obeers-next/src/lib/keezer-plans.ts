import { admin } from "@/lib/hire-store";
import { addDays, londonDate, prettyDate } from "@/lib/london";
import { notifyOwners, sendMail } from "@/lib/notify";
import { getSettings, saveSettings } from "@/lib/settings-store";
import { PLAN_CHOICES } from "@/lib/keezer-info";

/**
 * Keezer Care reminders, from Michael's document: a renewal reminder 30 days before a plan ends, and an annual service reminder for Premium
 * Care customers. Runs once a day with the morning job. It reads paid keezer orders from Shopify, which needs the app's read_orders permission:
 * without it nothing is sent and the job says so in the logs. A plan starts on the day the keezer order is marked fulfilled (delivery or
 * collection). Every reminder is recorded so it can never go twice.
 */
type Order = { id: string; name: string; email: string | null; customer: { firstName: string | null } | null; fulfillments: { createdAt: string }[]; lineItems: { nodes: { title: string; customAttributes: { key: string; value: string }[] }[] } };

export type PlanDue = { key: string; kind: "renewal" | "service"; order: string; email: string; first: string; plan: string; ends: string; on: string };

/** Which reminders are due today. Pure, so it can be tested. */
export function dueReminders(orders: Order[], today: string): PlanDue[] {
  const out: PlanDue[] = [];
  for (const o of orders) {
    const kz = o.lineItems.nodes.find((l) => l.customAttributes.some((a) => a.key === "Service plan"));
    const planText = kz?.customAttributes.find((a) => a.key === "Service plan")?.value || "";
    const plan = PLAN_CHOICES.find((p) => p.price > 0 && planText.startsWith(p.label));
    const start = o.fulfillments.map((f) => f.createdAt.slice(0, 10)).sort()[0];
    if (!plan || !start || !o.email) continue;
    const years = plan.id.endsWith("-3") ? 3 : 1;
    const ends = `${Number(start.slice(0, 4)) + years}${start.slice(4)}`;
    const base = { order: o.name, email: o.email, first: o.customer?.firstName || "there", plan: plan.label, ends };
    if (addDays(ends, -30) === today) out.push({ ...base, key: `${o.id}:renewal:${ends}`, kind: "renewal", on: today });
    if (plan.premium) {
      for (let y = 1; y <= years; y++) {
        const anniv = `${Number(start.slice(0, 4)) + y}${start.slice(4)}`;
        if (addDays(anniv, -30) === today) out.push({ ...base, key: `${o.id}:service:${anniv}`, kind: "service", on: today });
      }
    }
  }
  return out;
}

export async function keezerPlanReminders(): Promise<{ sent: number; note?: string }> {
  let orders: Order[] = [];
  try {
    const since = addDays(londonDate(), -4 * 366);
    const r = await admin<{ orders: { nodes: Order[] } }>(
      `query($q: String!) { orders(first: 100, query: $q, sortKey: CREATED_AT, reverse: true) { nodes { id name email customer { firstName } fulfillments(first: 5) { createdAt } lineItems(first: 20) { nodes { title customAttributes { key value } } } } } }`,
      { q: `created_at:>=${since} financial_status:paid,partially_paid` },
    );
    orders = r.orders.nodes;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[keezer plans] could not read orders (the Shopify app needs read_orders):", msg.slice(0, 200));
    return { sent: 0, note: "no order access" };
  }
  const today = londonDate();
  const s = await getSettings();
  const done = new Set(s.kzSent || []);
  let sent = 0;
  for (const d of dueReminders(orders, today)) {
    if (done.has(d.key)) continue;
    const body = d.kind === "renewal"
      ? [`Hi ${d.first},`, "", `Your ${d.plan} plan for your keezer (order ${d.order}) ends on ${prettyDate(d.ends)}.`, "To renew, book online at https://jackobeers.com/keezers/book-a-service or reply to this email.", "", "Jack O’Beers and Deli"]
      : [`Hi ${d.first},`, "", `Your annual Premium Care service for your keezer (order ${d.order}) is due. Book a time at https://jackobeers.com/keezers/book-a-service or reply to this email.`, "", "Jack O’Beers and Deli"];
    const ok = await sendMail(d.email, d.kind === "renewal" ? "Your Keezer Care plan is ending soon" : "Time for your annual keezer service", body.join("\n"), "sales@jackobeers.com");
    if (!ok) continue;
    done.add(d.key);
    sent++;
    await notifyOwners(`Keezer Care ${d.kind === "renewal" ? "renewal" : "service"} reminder sent: ${d.order}`, `${d.plan}, ends ${prettyDate(d.ends)}. Sent to the customer on ${prettyDate(d.on)}.`).catch(() => false);
  }
  if (sent) await saveSettings({ ...(await getSettings()), kzSent: [...done].slice(-500) });
  return { sent };
}
