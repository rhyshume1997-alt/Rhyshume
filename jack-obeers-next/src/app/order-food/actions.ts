"use server";

import { revalidatePath } from "next/cache";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { addDays, londonDate, prettyDate } from "@/lib/london";
import { FOOD, MODES, buildOrderItems, checkFood, clock, foodTimes, itemsForMode, londonMinutes, money, readLines, totalPence } from "@/lib/food";
import { createFood, describeLines, foodRef, onlinePaymentOn } from "@/lib/food-store";
import { checkPostcode } from "@/lib/delivery-areas";
import { getDeliveryPostcodes, getMenuContent, getOffer, getSpecial, getTaps, getWeeklyHours } from "@/lib/settings-store";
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
  const offer = await getOffer().catch(() => null);
  if (mode === "deliver" && !offer?.on) return { error: "Delivery is not switched on. Please collect or sit in." };
  const catalogue = buildOrderItems(await getMenuContent(), await getTaps().catch(() => []));
  const allowed = itemsForMode(catalogue, mode);
  const lines = readLines((k) => String(form.get(k) || ""), allowed);
  const address = oneLine(form.get("address"), 200);
  const postcode = oneLine(form.get("postcode"), 12);
  if (lines.some((l) => l.id.startsWith("ontap-")) && form.get("age") !== "yes") return { error: "Tap beer is 18 or over only. Please confirm you are 18 or over." };
  let deliveryPence = 0;
  if (mode === "deliver") {
    if (address.length < 8) return { error: "Add the address to deliver to." };
    const hit = checkPostcode(postcode, await getDeliveryPostcodes().catch(() => []));
    if (hit.status === "invalid") return { error: "Type a full postcode, like G62 8PG." };
    if (hit.status !== "listed") return { error: "We do not deliver to that postcode. You can collect from the shop instead." };
    const goods = totalPence(lines, allowed);
    if (offer?.minimum && goods < Math.round(offer.minimum * 100)) return { error: `Delivery starts at £${offer.minimum.toFixed(2)}. Add a bit more, or collect from the shop.` };
    deliveryPence = offer?.fee ? Math.round(offer.fee * 100) : 0;
  }
  try {
    const today = londonDate();
    const problem = checkFood({ lines, mode, pay, date, time }, today, addDays(today, FOOD.horizonDays), londonMinutes(), await getWeeklyHours(), await getSpecial().catch(() => []), onlinePaymentOn());
    if (problem) return { error: problem };
    const { id, payUrl } = await createFood({ name, email, phone, mode, pay, date, time, notes, lines, address, postcode, deliveryPence }, allowed);
    const ref = foodRef(id);
    const when = `${prettyDate(date)} at ${clock(time)}`;
    const modeLabel = mode === "deliver" ? "Delivery" : MODES.find((m) => m.id === mode)?.label || mode;
    const where = mode === "deliver" ? `deliver to ${address}, ${postcode}` : mode === "sit-in" ? "sit in" : "collect";
    const payLabel = pay === "online" ? "PAYING ONLINE (check it shows as paid in Shopify before making it)" : "PAYING ON ARRIVAL";
    const described = describeLines(lines, allowed, deliveryPence);
    await notifyOwners(`ORDER ${ref}: ${where.toUpperCase()} ${when}, ${money(totalPence(lines, allowed) + deliveryPence)}`, [name, `${email}  ${phone}`, `${modeLabel}, ${when}`, mode === "deliver" ? `${address}, ${postcode}` : "", payLabel, "", described, notes ? `\nNotes: ${notes}` : ""].filter((x) => x !== undefined).join("\n"), email);
    await sendMail(email, `Your order ${ref}, ${when}`, [`Hi ${name.trim().split(/\s+/)[0] || "there"},`, "", `We have your order for ${where} on ${when}.`, "", described, "", pay === "online" ? (payUrl ? `Please finish paying here: ${payUrl}` : "Please finish paying online.") : mode === "deliver" ? "Please pay the driver." : "Please pay when you arrive.", `Your reference is ${ref}.`, "", `Need to change it? Call ${SHOP.phone} or reply to this email.`, "", `Jack O'Beers and Deli\n${SHOP.address.join(", ")}`].join("\n"));
    await alertShop(`ORDER ${ref}: ${where.toUpperCase()} ${when}, ${money(totalPence(lines, allowed) + deliveryPence)}, ${pay === "online" ? "paying online" : "pays on arrival"}. ${name}`);
    revalidatePath("/owners");
    return { ok: true, ref, pay, when, ...(payUrl ? { payUrl } : {}) };
  } catch (e) {
    console.error("food order failed", e);
    return { error: `Sorry, that did not go through. Nothing was ordered. Please call the shop on ${SHOP.phone}.` };
  }
}
