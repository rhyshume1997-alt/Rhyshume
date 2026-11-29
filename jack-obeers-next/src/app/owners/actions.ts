"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { hasOwnPassword, checkLogin, endSession, getOwner, makeResetToken, ownerEmail, readResetToken, setOwnPassword, startSession } from "@/lib/auth";
import { headers } from "next/headers";
import { sendMail } from "@/lib/notify";
import { checkImage, cleanPrice, createShopProduct, PRODUCT_TYPES, setProductActive, setVariantPrice } from "@/lib/product-prices";
import { guardForm, minutes, rateLimit, visitorIp } from "@/lib/antispam";
import { multiLine, oneLine, stripLinks, tooManyLinks, LIMITS } from "@/lib/sanitize";
import { createOwnerEvent, deleteOwnerEvent } from "@/lib/events-store";

export type FormState = { ok?: boolean; error?: string; message?: string } | undefined;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") || "").slice(0, 80);
  const guard = await guardForm(form, await visitorIp(), "login", { limit: 5, windowMs: 10 * 60_000 });
  if (!guard.ok) {
    if (guard.kind === "bot") {
      await wait(900);
      return { error: "That name or password is not right." }; // the same reply a real wrong password gets
    }
    return { error: guard.message };
  }
  // Also slow down one account being attacked from many addresses.
  const byName = rateLimit(`login:name:${name.toLowerCase()}`, 6, 15 * 60_000);
  if (!byName.ok) return { error: `Too many attempts. Please wait ${minutes(byName.retryAfterMs)} minutes and try again.` };
  const owner = await checkLogin(name, String(form.get("password") || ""));
  if (!owner) {
    await wait(700); // slows down guessing
    return { error: "That name or password is not right." };
  }
  await startSession(owner);
  redirect("/owners");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/owners");
}

export async function createEvent(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  const guard = await guardForm(form, await visitorIp(), "event", { limit: 10, windowMs: 10 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: "Added." } : { error: guard.message };
  const title = stripLinks(oneLine(form.get("title"), LIMITS.title * 2)).slice(0, LIMITS.title);
  const description = multiLine(form.get("description"), LIMITS.message + 1);
  if (tooManyLinks(description)) return { error: "Please keep to two links or fewer in the description." };
  const date = String(form.get("date") || "");
  const time = String(form.get("time") || "");
  const price = Number(String(form.get("price") || "").replace(",", "."));
  if (title.length < 3 || title.length > 100) return { error: "Give the event a name (3 to 100 characters)." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date + "T12:00:00").getTime())) return { error: "Choose a date." };
  if (date < new Date().toISOString().slice(0, 10)) return { error: "That date has already passed." };
  if (time && !/^\d{2}:\d{2}$/.test(time)) return { error: "The time should look like 19:00." };
  if (description.length > 1000) return { error: "Keep the description under 1000 characters." };
  if (!Number.isFinite(price) || price < 0 || price > 500) return { error: "The ticket price should be between 0 and 500 pounds." };
  try {
    await createOwnerEvent({ title, description, date, time, price: Math.round(price * 100) / 100 }, owner.name);
  } catch (e) {
    console.error("create event failed", e);
    return { error: "Shopify did not accept that. Nothing was added." };
  }
  revalidatePath("/events");
  revalidatePath("/owners");
  return { ok: true, message: `Added “${title}”.` };
}

export async function deleteEvent(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  if (!rateLimit(`event:${owner.name}`, 20, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  if (id) {
    try { await deleteOwnerEvent(id); } catch (e) { console.error("delete event failed", e); }
  }
  revalidatePath("/events");
  revalidatePath("/owners");
  redirect("/owners");
}

/* ---------- keezer hire ---------- */
import { updateBooking } from "@/lib/hire-store";
import type { HireStatus } from "@/lib/hire";

const NEXT: Record<string, HireStatus[]> = {
  requested: ["confirmed", "declined", "cancelled"],
  confirmed: ["collected", "cancelled"],
  collected: ["completed"],
};

export async function setHireStatus(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  if (!rateLimit(`hire:${owner.name}`, 30, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  const from = String(form.get("from") || "");
  const to = String(form.get("to") || "") as HireStatus;
  if (id && (NEXT[from] || []).includes(to)) {
    try { await updateBooking(id, { status: to }); } catch (e) { console.error("hire status failed", e); }
  }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function logPints(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  const id = String(form.get("id") || "");
  const pints = Number(String(form.get("pints") || ""));
  if (id && Number.isInteger(pints) && pints >= 0 && pints < 5000) {
    try { await updateBooking(id, { pints }); } catch (e) { console.error("hire pints failed", e); }
  }
  revalidatePath("/owners");
  redirect("/owners");
}

import { getSettings, saveSettings } from "@/lib/settings-store";

const money = (v: FormDataEntryValue | null): number | null => {
  const t = String(v ?? "").replace(/[£,\s]/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? n : null;
};

export async function savePrices(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  const cur = await getSettings();
  const note = oneLine(form.get("commissionNote"), 300);
  try {
    await saveSettings({ ...cur, hire: { pricePerDay: money(form.get("pricePerDay")), deposit: money(form.get("deposit")), pricePerPint: money(form.get("pricePerPint")), deliveryFee: money(form.get("deliveryFee")), commissionNote: note || null } });
  } catch (e) { console.error("save prices failed", e); }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function addSponsor(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  const name = stripLinks(oneLine(form.get("name"), 80));
  const note = stripLinks(oneLine(form.get("note"), 140));
  const url = String(form.get("url") || "").trim();
  if (name) {
    const cur = await getSettings();
    try { await saveSettings({ ...cur, sponsors: [...cur.sponsors.filter((s) => s.name !== name), { name, note: note || undefined, url: /^https:\/\//.test(url) ? url : undefined }] }); } catch (e) { console.error("add sponsor failed", e); }
  }
  revalidatePath("/sponsors");
  revalidatePath("/about");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function removeSponsor(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner) redirect("/owners");
  const name = String(form.get("name") || "");
  const cur = await getSettings();
  try { await saveSettings({ ...cur, sponsors: cur.sponsors.filter((s) => s.name !== name) }); } catch (e) { console.error("remove sponsor failed", e); }
  revalidatePath("/sponsors");
  revalidatePath("/about");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  if (owner.demo) return { error: "The demo login cannot change its password." };
  if (!rateLimit(`pw:${owner.name}`, 6, 15 * 60_000).ok) return { error: "Too many tries. Please wait a few minutes." };
  const now = String(form.get("current") || "");
  const next = String(form.get("next") || "");
  const again = String(form.get("again") || "");
  if (!(await checkLogin(owner.name, now))) { await wait(700); return { error: "Your current password is not right." }; }
  if (next.length < 10) return { error: "Choose a password of at least 10 characters." };
  if (next.length > 200) return { error: "That password is too long." };
  if (next !== again) return { error: "The two new passwords do not match." };
  if (next === now) return { error: "Choose a different password from the one you have now." };
  try { await setOwnPassword(owner.name, next); } catch (e) { console.error("password save failed", e); return { error: "Could not save it. Nothing has changed." }; }
  revalidatePath("/owners");
  return { ok: true, message: "Password changed. Use it next time you sign in." };
}

const RESET_REPLY = "If that name has an email address on file, we have sent a link to reset the password. It works for 30 minutes.";

export async function requestReset(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") || "").slice(0, 80).trim().toLowerCase();
  const guard = await guardForm(form, await visitorIp(), "reset", { limit: 4, windowMs: 15 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: RESET_REPLY } : { error: guard.message };
  if (!rateLimit(`reset:name:${name}`, 3, 30 * 60_000).ok) return { ok: true, message: RESET_REPLY };
  const to = ownerEmail(name);
  const token = to ? await makeResetToken(name) : null;
  if (to && token) {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host") || "";
    const link = `https://${host}/owners/reset?t=${encodeURIComponent(token)}`;
    await sendMail(to, "Reset your Jack O'Beers owners password", `Someone asked to reset the owners password for ${name}.\n\nOpen this link within 30 minutes to choose a new one:\n${link}\n\nIf it was not you, ignore this email and nothing changes.`);
  }
  await wait(500);
  return { ok: true, message: RESET_REPLY }; // the same answer whether or not the name exists
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const name = await readResetToken(String(form.get("t") || ""));
  if (!name) return { error: "This link has expired or was already used. Ask for a new one." };
  if (!rateLimit(`resetpw:${name}`, 6, 15 * 60_000).ok) return { error: "Too many tries. Please wait a few minutes." };
  const next = String(form.get("next") || "");
  const again = String(form.get("again") || "");
  if (next.length < 10) return { error: "Choose a password of at least 10 characters." };
  if (next.length > 200) return { error: "That password is too long." };
  if (next !== again) return { error: "The two passwords do not match." };
  try { await setOwnPassword(name, next); } catch (e) { console.error("reset save failed", e); return { error: "Could not save it. Nothing has changed." }; }
  return { ok: true, message: "Password changed. You can sign in with it now." };
}

export async function saveProductPrice(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  if (owner.demo) return { error: "The demo login cannot change prices." };
  if (!(await hasOwnPassword(owner.name))) return { error: "Choose your own password first." };
  if (!rateLimit(`price:${owner.name}`, 40, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  const price = cleanPrice(form.get("price"));
  if (!price) return { error: "Type a price in pounds, like 4.50." };
  try {
    await setVariantPrice(String(form.get("productId") || ""), String(form.get("variantId") || ""), price);
  } catch (e) {
    console.error("price save failed", e);
    return { error: "Could not save it. Nothing has changed." };
  }
  console.log(`[owners] ${owner.name} set ${String(form.get("variantId")).split("/").pop()} to ${price}`);
  revalidatePath("/", "layout");
  return { ok: true, message: `Saved £${price}. It shows on the site within about 5 minutes.` };
}

export async function addProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  if (owner.demo) return { error: "The demo login cannot add products." };
  if (!(await hasOwnPassword(owner.name))) return { error: "Choose your own password first." };
  const guard = await guardForm(form, await visitorIp(), "product", { limit: 15, windowMs: 15 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: "Added." } : { error: guard.message };
  const title = stripLinks(oneLine(form.get("title"), 140)).slice(0, 140);
  const type = String(form.get("type") || "");
  const price = cleanPrice(form.get("price"));
  const description = stripLinks(multiLine(form.get("description"), 1500)).slice(0, 1500);
  const file = form.get("photo");
  const image = file instanceof File ? file : null;
  const stockRaw = String(form.get("stock") || "").trim();
  const stock = /^\d{1,5}$/.test(stockRaw) ? Number(stockRaw) : null;
  if (stockRaw && stock === null) return { error: "Stock must be a number with no decimals, like 12." };
  if (title.length < 3) return { error: "Give the product a name (3 characters or more)." };
  if (!(PRODUCT_TYPES as readonly string[]).includes(type)) return { error: "Pick what kind of product it is." };
  if (!price) return { error: "Type a price in pounds, like 4.50." };
  const bad = checkImage(image);
  if (bad) return { error: bad };
  try {
    await createShopProduct({ title, type, price, description, image, stock });
  } catch (e) {
    console.error("add product failed", e);
    return { error: "Could not add it. Nothing was saved." };
  }
  console.log(`[owners] ${owner.name} added product "${title}" (${type}) at ${price}`);
  revalidatePath("/owners");
  revalidatePath("/", "layout");
  return { ok: true, message: `Added "${title}". It shows on the site within about 5 minutes.` };
}

export async function toggleProduct(form: FormData): Promise<void> {
  const owner = await getOwner();
  if (!owner || owner.demo || !(await hasOwnPassword(owner.name))) redirect("/owners");
  const on = String(form.get("active")) === "1";
  try { await setProductActive(String(form.get("productId") || ""), on); console.log(`[owners] ${owner.name} ${on ? "restored" : "hid"} a product`); } catch (e) { console.error("toggle product failed", e); }
  revalidatePath("/owners");
  revalidatePath("/", "layout");
  redirect("/owners");
}
