"use server";

import { revalidatePath } from "next/cache";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { addDays, londonDate, prettyDate } from "@/lib/london";
import { MEAL, availability, checkMeal, slotLabel } from "@/lib/meal";
import { createMeal, listMeals, mealRef } from "@/lib/meal-store";
import { getSpecial, getWeeklyHours } from "@/lib/settings-store";
import { notifyOwners, sendMail } from "@/lib/notify";
import { SHOP } from "@/lib/brand";

export type DaySlots = { closed: boolean; slots: { slot: string; label: string; left: number }[] };

/** Times and seats left for one day, read fresh each time so the form never shows a seat that has gone. */
export async function mealDay(date: string): Promise<DaySlots> {
  const today = londonDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > addDays(today, MEAL.horizonDays)) return { closed: true, slots: [] };
  try {
    const slots = availability(date, await getWeeklyHours(), await getSpecial().catch(() => []), await listMeals());
    return { closed: !slots.length, slots };
  } catch {
    return { closed: false, slots: [] };
  }
}

export type MealState = { ok?: boolean; error?: string; ref?: string } | undefined;

/** Books seats straight away (up to 8 inside per window). Nothing is charged on the website. */
export async function bookMeal(_prev: MealState, form: FormData): Promise<MealState> {
  const guard = await guardForm(form, await visitorIp(), "meal", { limit: 5, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, ref: "OK" } : { error: guard.message };
  const date = String(form.get("date") || "");
  const slot = String(form.get("slot") || "");
  const people = Number(form.get("people"));
  const name = cleanName(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const phone = oneLine(form.get("phone"), 30);
  if (!name || !email || !phone) return { error: "Please fill in your name, email and phone." };
  if (tooManyLinks(String(form.get("notes") || ""))) return { error: "Please leave links out of the notes." };
  const xmas = form.get("occasion") === "christmas";
  const notes = (xmas ? "CHRISTMAS FUNCTION. " : "") + stripLinks(multiLine(form.get("notes"), 300));
  try {
    const today = londonDate();
    const problem = checkMeal({ date, slot, people }, today, addDays(today, MEAL.horizonDays), await getWeeklyHours(), await getSpecial().catch(() => []), await listMeals());
    if (problem) return { error: problem };
    const id = await createMeal({ name, email, phone, date, slot, people, notes });
    const when = `${prettyDate(date)}, ${slotLabel(slot)}`;
    await notifyOwners(`${xmas ? "Christmas function" : "Meal deal table"} ${mealRef(id)}: ${when}, ${people} people`, [name, `${email}  ${phone}`, `${when}`, `${people} people, ${xmas ? "Christmas function" : "meal deal"} at £${MEAL.price} each`, notes ? `Notes: ${notes}` : ""].filter(Boolean).join("\n"), email);
    await sendMail(email, xmas ? `Your Christmas function, ${when}` : `Your meal deal table, ${when}`, [`Hi ${name.trim().split(/\s+/)[0] || "there"},`, "", `Your table is booked: ${when}, ${people} ${people === 1 ? "person" : "people"}.`, xmas ? `A Christmas function is a charcuterie board, a Christmas pie and any 3 drinks, £${MEAL.price} each.` : `The meal deal is a pie, charcuterie and any 3 drinks from the wall or fridge, £${MEAL.price} each.`, `Your reference is ${mealRef(id)}.`, "", `Need to change it? Call ${SHOP.phone} or reply to this email.`, "", `Jack O'Beers and Deli\n${SHOP.address.join(", ")}`].join("\n"));
    revalidatePath("/owners");
    return { ok: true, ref: mealRef(id) };
  } catch (e) {
    console.error("meal booking failed", e);
    return { error: `Sorry, that did not go through. Nothing was booked. Please call the shop on ${SHOP.phone}.` };
  }
}
