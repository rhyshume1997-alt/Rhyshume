"use server";

import { revalidatePath } from "next/cache";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { addDays, londonDate, prettyDate } from "@/lib/london";
import { FOOD, MODES, checkFood, clock, foodTimes, londonMinutes, money, readLines, totalPence } from "@/lib/food";
import { createFood, describeLines, foodRef, onlinePaymentOn } from "@/lib/food-store";
import { getSpecial, getWeeklyHours } from "@/lib/settings-store";
import { notifyOwners, sendMail } from "@/lib/notify";
import { SHOP } from "@/lib/brand";
import { alertShop } from "@/lib/alert";

export type FoodDay = { closed: boolean; times: { time: string; label: string }[] };

/** The times offered on one day, worked out fresh on the server. */
export async function foodDay(date: string): Promise<FoodDay> {
  const today = londonDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > addDays(today, FOOD.horizonDays)) return { closed: true, times: [] };
  try {
    const t = foodTimes(date, await getWeeklyHours(), await getSpecial().catch(() => []), date === today ? londonMinutes() : null);
    return { closed: !t.length, times: t.map((time) => ({ time, label: clock(time) })) };
  } catch {
    return { closed: false, times: [] };
  }
}

export type FoodState = { ok?: boolean; error?: string; ref?: string; payUrl?: string; pay?: string; when?: string } | undefined;

export async function placeFood(_prev: FoodState, form: FormData): Promise<FoodState> {
  const guard = await guardForm(form, await visitorIp(), "food", { limit: 6, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, ref: "OK", pay: "arrival", when: "" } : { error: guard.message };
  const date = String(form.get("date") || "");
  const time = String(form.get("time") || "");
  const mode = String(form.get("mode") || "");
  const pay = String(form.get("pay") || "");
  const name = cleanName(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const phone = oneLine(form.get("phone"), 30);
  if (!name || !email || !phone) return { error: "Please fill in your name, email and phone." };
  if (tooManyLinks(String(form.get("notes") || ""))) return { error: "Please leave links out of the notes." };
  const notes = stripLinks(multiLine(form.get("notes"), 300));
  const lines = readLines((k) => String(form.get(k) || ""));
  try {
    const today = londonDate();
    const problem = checkFood({ lines, mode, pay, date, time }, today, addDays(today, FOOD.horizonDays), londonMinutes(), await getWeeklyHours(), await getSpecial().catch(() => []), onlinePaymentOn());
    if (problem) return { error: problem };
    const { id, payUrl } = await createFood({ name, email, phone, mode, pay, date, time, notes, lines });
    const ref = foodRef(id);
    const when = `${prettyDate(date)} at ${clock(time)}`;
    const modeLabel = MODES.find((m) => m.id === mode)?.label || mode;
    const payLabel = pay === "online" ? "PAYING ONLINE (check it shows as paid in Shopify before making it)" : "PAYING ON ARRIVAL";
    await notifyOwners(`FOOD ORDER ${ref}: ${mode === "sit-in" ? "SIT IN" : "COLLECT"} ${when}, ${money(totalPence(lines))}`, [name, `${email}  ${phone}`, `${modeLabel}, ${when}`, payLabel, "", describeLines(lines), notes ? `\nNotes: ${notes}` : ""].filter((x) => x !== undefined).join("\n"), email);
    await sendMail(email, `Your food order ${ref}, ${when}`, [`Hi ${name.trim().split(/\s+/)[0] || "there"},`, "", `We have your order for ${mode === "sit-in" ? "sitting in" : "collection"} on ${when}.`, "", describeLines(lines), "", pay === "online" ? (payUrl ? `Please finish paying here: ${payUrl}` : "Please finish paying online.") : "Please pay when you arrive.", `Your reference is ${ref}.`, "", `Need to change it? Call ${SHOP.phone} or reply to this email.`, "", `Jack O'Beers and Deli\n${SHOP.address.join(", ")}`].join("\n"));
    await alertShop(`FOOD ORDER ${ref}: ${mode === "sit-in" ? "SIT IN" : "COLLECT"} ${when}, ${money(totalPence(lines))}, ${pay === "online" ? "paying online" : "pays on arrival"}. ${name}`);
    revalidatePath("/owners");
    return { ok: true, ref, pay, when, ...(payUrl ? { payUrl } : {}) };
  } catch (e) {
    console.error("food order failed", e);
    return { error: `Sorry, that did not go through. Nothing was ordered. Please call the shop on ${SHOP.phone}.` };
  }
}
