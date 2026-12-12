"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endpoint } from "@/lib/catalogue";
import { santaProducts } from "@/lib/santa-shop";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { londonDate, prettyDate } from "@/lib/london";
import { SANTA, checkSanta, santaSlotLabel, santaTotal, santaVariantTitle, type SantaQty } from "@/lib/santa";
import { createSanta, santaRef } from "@/lib/santa-store";
import { notifyOwners, sendMail } from "@/lib/notify";
import { SHOP } from "@/lib/brand";

export type SantaState = { ok?: boolean; error?: string; ref?: string; total?: number } | undefined;

/** Takes a Santa lunch booking request. Nothing is charged on the website: the shop takes full payment to confirm. */
export async function bookSanta(_prev: SantaState, form: FormData): Promise<SantaState> {
  const guard = await guardForm(form, await visitorIp(), "santa", { limit: 5, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, ref: "OK" } : { error: guard.message };
  const date = String(form.get("date") || "");
  const slot = String(form.get("slot") || "");
  const qty = Object.fromEntries(SANTA.tickets.map((t) => [t.key, Number(form.get(`q_${t.key}`) || 0)])) as SantaQty;
  const name = cleanName(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const phone = oneLine(form.get("phone"), 30);
  if (!name || !email || !phone) return { error: "Please fill in your name, email and phone." };
  if (tooManyLinks(String(form.get("notes") || ""))) return { error: "Please leave links out of the notes." };
  const notes = stripLinks(multiLine(form.get("notes"), 400));
  try {
    const problem = checkSanta({ date, slot, qty }, londonDate());
    if (problem) return { error: problem };
    const id = await createSanta({ name, email, phone, date, slot, qty, notes });
    const total = santaTotal(qty);
    const when = `${prettyDate(date)}, ${santaSlotLabel(slot)}`;
    const lines = SANTA.tickets.filter((t) => qty[t.key] > 0).map((t) => `${qty[t.key]} x ${t.name}, £${(t.price * qty[t.key]).toFixed(2)}`);
    await notifyOwners(`Santa lunch ${santaRef(id)}: ${when}, £${total.toFixed(2)} to collect`, [name, `${email}  ${phone}`, when, ...lines, `Total £${total.toFixed(2)} (NOT yet paid, take full payment to secure the places)`, notes ? `Notes: ${notes}` : ""].filter(Boolean).join("\n"), email);
    await sendMail(email, `Your Christmas lunch with Santa request, ${when}`, [`Hi ${name.trim().split(/\s+/)[0] || "there"},`, "", `We have your request for Christmas lunch with Santa: ${when}.`, ...lines, `Total: £${total.toFixed(2)}`, "", "Full payment is needed to secure your places. Nothing has been charged on the website yet, we will be in touch about payment.", `Your reference is ${santaRef(id)}.`, "", `Questions? Call ${SHOP.phone} or reply to this email.`, "", `Jack O'Beers and Deli\n${SHOP.address.join(", ")}`].join("\n"));
    revalidatePath("/owners");
    return { ok: true, ref: santaRef(id), total };
  } catch (e) {
    console.error("santa booking failed", e);
    return { error: `Sorry, that did not go through. Nothing was booked. Please call the shop on ${SHOP.phone}.` };
  }
}

const CART_CREATE = `
mutation CartCreate($lines: [CartLineInput!]!, $attributes: [AttributeInput!]) {
  cartCreate(input: { lines: $lines, attributes: $attributes }) {
    cart { checkoutUrl }
    userErrors { message }
  }
}`;

/**
 * Pay online: builds a Shopify cart from the chosen day, time and tickets and sends the customer straight to Shopify checkout. Prices, stock and
 * the variant all come from Shopify, never from the browser. The parents' deal includes a drink, so it needs the 18+ declaration, saved the same
 * way as the main basket (a declaration only, no date of birth). Nothing here is charged; Shopify takes the payment.
 */
export async function paySanta(_prev: SantaState, form: FormData): Promise<SantaState> {
  const guard = await guardForm(form, await visitorIp(), "santa-pay", { limit: 10, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, ref: "OK" } : { error: guard.message };
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_TOKEN;
  const prods = await santaProducts();
  if (!domain || !token || !prods) return { error: `Online booking is not available just now. Please call the shop on ${SHOP.phone}.` };
  const date = String(form.get("date") || "");
  const slot = String(form.get("slot") || "");
  const qty = Object.fromEntries(SANTA.tickets.map((t) => [t.key, Number(form.get(`q_${t.key}`) || 0)])) as SantaQty;
  const problem = checkSanta({ date, slot, qty }, londonDate());
  if (problem) return { error: problem };
  if (qty.parents > 0 && form.get("age") !== "on") return { error: "Please tick the box to confirm you are 18 or over, for the parents' lunch deal." };
  if (tooManyLinks(String(form.get("notes") || ""))) return { error: "Please leave links out of the notes." };
  const notes = stripLinks(multiLine(form.get("notes"), 400));
  const want = santaVariantTitle(date, slot);
  const lines: { merchandiseId: string; quantity: number }[] = [];
  for (let i = 0; i < SANTA.tickets.length; i++) {
    const t = SANTA.tickets[i];
    if (!qty[t.key]) continue;
    const v = prods[i]!.variants.find((x) => x.title === want);
    // A day and time Shopify does not have, or has sold out, is refused: never swapped for another one.
    if (!v) return { error: "Sorry, that day and time is not set up for online booking yet. Please call the shop." };
    if (!v.available) return { error: `Sorry, "${t.name}" is full for that time. Please try another time or call the shop on ${SHOP.phone}.` };
    lines.push({ merchandiseId: v.id, quantity: qty[t.key] });
  }
  const attributes = [{ key: "Santa lunch", value: `${prettyDate(date)}, ${santaSlotLabel(slot)}` }];
  if (notes) attributes.push({ key: "Children's names, ages, allergies", value: notes });
  if (qty.parents > 0) attributes.push({ key: "age_declaration", value: `Customer declared online on ${new Date().toISOString().slice(0, 10)} that they are 18 or over. Declaration only, not verified.` }, { key: "id_check", value: "Photo ID required for the drink. 18+ only." });
  let url: string | undefined;
  try {
    const res = await fetch(endpoint(domain), { method: "POST", headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token }, body: JSON.stringify({ query: CART_CREATE, variables: { lines, attributes } }), cache: "no-store" });
    const json: { data?: { cartCreate?: { cart?: { checkoutUrl?: string } } } } = await res.json();
    url = json.data?.cartCreate?.cart?.checkoutUrl;
  } catch (e) {
    console.error("santa checkout failed", e);
  }
  if (!url || !/^https:\/\//i.test(url)) return { error: `Sorry, that did not go through. Nothing was booked or charged. Please call the shop on ${SHOP.phone}.` };
  redirect(url);
}
