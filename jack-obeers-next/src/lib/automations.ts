import { addDays, londonDate, prettyDate } from "@/lib/london";
import { clock, MODES } from "@/lib/food";
import { addDraftTag, listFood, type FoodRow } from "@/lib/food-store";
import { listMeals } from "@/lib/meal-store";
import { slotLabel } from "@/lib/meal";
import { mailReady, notifyOwners, sendMail } from "@/lib/notify";
import { GOOGLE_WRITE_REVIEW_URL } from "@/lib/site";
import { SHOP } from "@/lib/brand";

/**
 * The shop's automatic emails. Each one is sent at most once per order: after sending, the order is tagged in Shopify
 * (reminded, review-asked, nudged, ready), and an order with the tag is skipped. Plain text, short, no tracking.
 * Called by the daily cron jobs and by the owners page buttons. A failure is logged and never stops the rest.
 */
const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const sign = `Jack O'Beers and Deli\n${SHOP.address.join(", ")}\n${SHOP.phone}`;
const when = (f: FoodRow) => `${prettyDate(f.date)} at ${clock(f.time)}`;
const modeWord = (f: FoodRow) => (f.mode === "sit-in" ? "sitting in" : "collection");

async function once(f: FoodRow, tag: string, subject: string, body: string): Promise<boolean> {
  if (!f.email || f.tags.includes(tag)) return false;
  if (!(await sendMail(f.email, subject, body))) return false;
  try { await addDraftTag(f.id, tag); } catch (e) { console.error("tag failed", tag, e); }
  return true;
}

/** Morning job: day before reminders, review requests for yesterday, and one nudge for unpaid online orders. */
export async function runMorning(): Promise<{ reminders: number; reviews: number; nudges: number }> {
  const out = { reminders: 0, reviews: 0, nudges: 0 };
  if (!mailReady()) return out;
  const today = londonDate();
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);

  const foods = await listFood().catch(() => [] as FoodRow[]);
  for (const f of foods) {
    const unpaidOnline = f.pay === "online" && !f.paid;
    if (f.date === tomorrow && !unpaidOnline && await once(f, "reminded", `Your food order tomorrow, ${when(f)}`, [`Hi ${first(f.name)},`, "", `A reminder that your food order is for ${modeWord(f)} tomorrow, ${when(f)}.`, f.items, `Total ${f.total}${f.pay === "online" ? ", paid online" : ", to pay when you arrive"}.`, "", `Need to change it? Call ${SHOP.phone} or reply to this email.`, "", sign].join("\n"))) out.reminders++;
    if (unpaidOnline && f.payUrl && (f.date === today || f.date === tomorrow) && await once(f, "nudged", `Your food order is not paid yet, ${when(f)}`, [`Hi ${first(f.name)},`, "", `You started an online food order for ${modeWord(f)} on ${when(f)}, but it has not been paid yet, so we have not made it.`, "", `You can finish paying here: ${f.payUrl}`, "", `If you would rather pay when you arrive, just reply to this email or call ${SHOP.phone}.`, "", sign].join("\n"))) out.nudges++;
    if (f.date === yesterday && !unpaidOnline && await once(f, "review-asked", "How was your food at Jack O'Beers?", [`Hi ${first(f.name)},`, "", "Thank you for your order yesterday. We hope you enjoyed it.", "", `If you have a minute, a Google review helps a small shop like ours more than you would think: ${GOOGLE_WRITE_REVIEW_URL}`, "", "If anything was not right, reply to this email and we will sort it.", "", sign, "", "This is a one off email about your order. You will not get another unless you order again."].join("\n"))) out.reviews++;
  }

  const meals = await listMeals().catch(() => []);
  for (const m of meals) {
    if (m.date !== tomorrow || m.reminded || !m.email) continue;
    if (await sendMail(m.email, `Your table tomorrow, ${prettyDate(m.date)}, ${slotLabel(m.slot)}`, [`Hi ${first(m.name)},`, "", `A reminder that your meal deal table is booked for tomorrow, ${prettyDate(m.date)}, ${slotLabel(m.slot)}, for ${m.people} ${m.people === 1 ? "person" : "people"}.`, "", `Need to change it? Call ${SHOP.phone} or reply to this email.`, "", sign].join("\n"))) {
      try { await addDraftTag(m.id, "reminded"); } catch (e) { console.error("meal tag failed", e); }
      out.reminders++;
    }
  }
  return out;
}

/** Evening job: one email to the shop listing today's and tomorrow's food orders, with anything unpaid flagged. Skipped when there are none. */
export async function runEvening(): Promise<{ sent: boolean; orders: number }> {
  const today = londonDate();
  const tomorrow = addDays(today, 1);
  const list = (await listFood().catch(() => [] as FoodRow[])).filter((f) => f.date === today || f.date === tomorrow);
  if (!list.length) return { sent: false, orders: 0 };
  const block = (day: string, label: string) => {
    const rows = list.filter((f) => f.date === day);
    if (!rows.length) return `${label}: no food orders.`;
    return `${label} (${prettyDate(day)}), ${rows.length} ${rows.length === 1 ? "order" : "orders"}:\n` + rows.map((f) => `- ${clock(f.time)}  ${MODES.find((m) => m.id === f.mode)?.label || f.mode}  ${f.total}  ${f.pay === "online" ? (f.paid ? "PAID ONLINE" : "ONLINE, NOT PAID YET") : "pays on arrival"}\n  ${f.items}\n  ${f.name}  ${f.phone}${f.notes ? `\n  Notes: ${f.notes}` : ""}`).join("\n");
  };
  const unpaid = list.filter((f) => f.pay === "online" && !f.paid).length;
  const sent = await notifyOwners(`Food orders: ${list.filter((f) => f.date === today).length} today, ${list.filter((f) => f.date === tomorrow).length} tomorrow${unpaid ? `, ${unpaid} not paid yet` : ""}`, [block(today, "Today"), "", block(tomorrow, "Tomorrow"), "", "Full list: jackobeers.com/owners"].join("\n"));
  return { sent, orders: list.length };
}

/** "Your order is ready", from the button on the owners page. */
export async function sendReady(f: FoodRow): Promise<boolean> {
  return once(f, "ready", `Your food is ready, ${clock(f.time)}`, [`Hi ${first(f.name)},`, "", f.mode === "sit-in" ? "Your food is ready. Come on in and we will bring it to you." : "Your food is ready to collect from the counter.", f.items, "", sign].join("\n"));
}
