"use server";

import { revalidatePath } from "next/cache";
import { guardForm, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks } from "@/lib/sanitize";
import { londonDate } from "@/lib/london";
import { blockedDays, checkRequest, eachDay } from "@/lib/hire";
import { getBlocked } from "@/lib/settings-store";
import { createBooking, listBookings, refOf } from "@/lib/hire-store";
import { notifyOwners } from "@/lib/notify";
import { hireReceived } from "@/lib/emails";

export type HireState = { ok?: boolean; error?: string; ref?: string } | undefined;

/** A request only. Nothing is charged and nothing is promised: the shop answers by phone or email. */
export async function requestHire(_prev: HireState, form: FormData): Promise<HireState> {
  const guard = await guardForm(form, await visitorIp(), "hire", { limit: 4, windowMs: 30 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, ref: "OK" } : { error: guard.message };
  const input = {
    start: String(form.get("start") || ""),
    end: String(form.get("end") || ""),
    mode: String(form.get("mode") || ""),
    name: cleanName(form.get("name")),
    email: cleanEmail(form.get("email")),
    phone: oneLine(form.get("phone"), 30),
    address: stripLinks(multiLine(form.get("address"), 200)),
  };
  const notes = stripLinks(multiLine(form.get("notes"), 500));
  if (tooManyLinks(String(form.get("notes") || ""))) return { error: "Please leave links out of the notes." };
  const existing = await listBookings();
  const problem = checkRequest(input, londonDate(), existing);
  if (problem) return { error: problem };
  const off = new Set(blockedDays(await getBlocked().catch(() => [])));
  if (eachDay(input.start, input.end).some((d) => off.has(d))) return { error: "Sorry, we cannot hire the keezer out on one of those days. Please choose different dates, or call the shop." };
  try {
    const id = await createBooking({
      name: input.name, email: input.email as string, phone: input.phone, start: input.start, end: input.end,
      mode: input.mode as "deliver" | "collect", address: input.mode === "deliver" ? input.address : "", notes, pints: null, settled: null,
    });
    await notifyOwners(`Keezer hire request ${refOf(id)}: ${input.start} to ${input.end}`, [`${input.name}`, `${input.email}  ${input.phone}`, `${input.start} to ${input.end}`, input.mode === "deliver" ? `Deliver to: ${input.address}` : "Collects from the shop", notes ? `Notes: ${notes}` : "", "", "Confirm or decline it on the owners page: /owners"].filter(Boolean).join("\n"), input.email as string);
    await hireReceived({ id, name: input.name, email: input.email as string, phone: input.phone, start: input.start, end: input.end, mode: input.mode as "deliver" | "collect", address: input.mode === "deliver" ? input.address : "", notes, status: "requested", createdAt: new Date().toISOString() }, id);
    revalidatePath("/keezer-hire");
    revalidatePath("/owners");
    return { ok: true, ref: refOf(id) };
  } catch (e) {
    console.error("keezer request failed", e);
    return { error: "Sorry, that did not go through. Nothing was booked. Please call the shop on 07405 480950." };
  }
}
