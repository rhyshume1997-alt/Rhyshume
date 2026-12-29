"use server";

import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { notifyOwners, sendMail } from "@/lib/notify";
import { SHOP } from "@/lib/brand";
import { PLAN_CHOICES, SERVICES } from "@/lib/keezer-info";

export type KzState = { ok?: boolean; error?: string } | undefined;

const first = (n: string) => n.trim().split(/\s+/)[0] || "there";

/** Book a Service: existing customers ask for a service, or buy a care plan separately. The shop replies to arrange it; nothing is charged here. */
export async function bookService(_prev: KzState, form: FormData): Promise<KzState> {
  const guard = await guardForm(form, await visitorIp(), "keezer-service", { limit: 5, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true } : { error: guard.message };
  const name = cleanName(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const phone = oneLine(form.get("phone"), 30);
  const postcode = oneLine(form.get("postcode"), 10).toUpperCase();
  const pick = String(form.get("service") || "");
  const service = SERVICES.find((s) => s.id === pick) ?? PLAN_CHOICES.find((p) => p.id === pick && p.id !== "none");
  const order = oneLine(form.get("order"), 30);
  const raw = String(form.get("notes") || "");
  if (!name || !email || !phone) return { error: "Please fill in your name, email and phone." };
  if (!postcode) return { error: "Please add the postcode where the keezer is." };
  if (!service) return { error: "Please choose a service or plan." };
  if (tooManyLinks(raw)) return { error: "Please leave links out of the notes." };
  const notes = stripLinks(multiLine(raw, 600));
  const price = "price" in service && typeof service.price === "number" ? `£${service.price}` : (service as { price: string }).price;
  try {
    const sent = await notifyOwners(`Keezer service request: ${service.label}`, [name, `${email}  ${phone}`, `Postcode: ${postcode}`, `Wants: ${service.label} (${price})`, order ? `Order number: ${order}` : "", notes ? `Notes: ${notes}` : "", "", "Reply to arrange it. Nothing has been paid."].filter((l, i, a) => l || a[i - 1]).join("\n"), email);
    if (!sent) throw new Error("mail not sent");
    await sendMail(email, "Your keezer service request", [`Hi ${first(name)},`, "", `Thanks, we have your request for: ${service.label} (${price}).`, "We will be in touch to arrange it. Nothing has been charged.", "", `Jack O’Beers and Deli, ${SHOP.phone}`].join("\n"));
    return { ok: true };
  } catch (e) {
    console.error("keezer service request failed", e);
    return { error: `Sorry, that did not go through. Please email sales@jackobeers.com or call ${SHOP.phone}.` };
  }
}

/** Warranty registration: optional, and it does not decide whether the warranty applies. */
export async function registerWarranty(_prev: KzState, form: FormData): Promise<KzState> {
  const guard = await guardForm(form, await visitorIp(), "keezer-warranty", { limit: 5, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true } : { error: guard.message };
  const name = cleanName(form.get("name"));
  const email = cleanEmail(form.get("email"));
  const phone = oneLine(form.get("phone"), 30);
  const address = stripLinks(multiLine(form.get("address"), 300));
  const order = oneLine(form.get("order"), 30);
  const model = oneLine(form.get("model"), 60);
  const serial = oneLine(form.get("serial"), 60);
  const date = String(form.get("date") || "");
  if (!name || !email || !phone || !address || !order || !model || !serial || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Please fill in every box." };
  try {
    const sent = await notifyOwners(`Keezer warranty registration: order ${order}`, [name, `${email}  ${phone}`, `Installation address: ${address}`, `Order number: ${order}`, `Keezer model: ${model}`, `Serial number: ${serial}`, `Delivery or collection date: ${date}`].join("\n"), email);
    if (!sent) throw new Error("mail not sent");
    await sendMail(email, "Your keezer warranty registration", [`Hi ${first(name)},`, "", `Thanks, your keezer (order ${order}, serial ${serial}) is registered with us.`, "Your five-year warranty applies whether or not you register. For help, email sales@jackobeers.com with your order number and a description of the issue.", "", "Jack O’Beers and Deli"].join("\n"));
    return { ok: true };
  } catch (e) {
    console.error("keezer warranty registration failed", e);
    return { error: `Sorry, that did not go through. Please email sales@jackobeers.com or call ${SHOP.phone}.` };
  }
}
