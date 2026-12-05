"use server";

import { revalidatePath } from "next/cache";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { londonDate, prettyDate } from "@/lib/london";
import { SANTA, checkSanta, santaSlotLabel, santaTotal, type SantaQty } from "@/lib/santa";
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
