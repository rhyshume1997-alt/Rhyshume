"use server";

import { deleteSanta, listSanta } from "@/lib/santa-store";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { hasOwnPassword, checkLogin, ownerExists, endSession, getOwner, makeResetToken, ownerEmail, readResetToken, setOwnPassword, startSession } from "@/lib/auth";
import { headers } from "next/headers";
import { mailReady, maxPerSend, sendMail, sendMany } from "@/lib/notify";
import { cleanKeezerSale, depositOf } from "@/lib/keezer-sale";
import { listProducts, replaceProductPhoto, setNoShipping, syncKeezerExtras } from "@/lib/product-prices";
import { categoryOf } from "@/lib/categories";
import { addVoucherAmount, createVoucherProduct, removeVoucherAmount, setVoucherAmount, voucherLabel } from "@/lib/product-prices";
import { checkImage, cleanPrice, createShopProduct, deleteShopProduct, PRODUCT_TYPES, setProductActive, setShopState, setVariantPrice, updateShopProduct, type ShopState } from "@/lib/product-prices";
import { deleteLogo, logoFromWebsite, makeLogo, OwnerError, saveLogo } from "@/lib/logo-store";
import { guardForm, minutes, rateLimit, visitorIp } from "@/lib/antispam";
import { cleanEmail, cleanName, multiLine, oneLine, stripLinks, tooManyLinks, LIMITS } from "@/lib/sanitize";
import { createMember, getOffers, newClaimCode, removeMember, saveOffers, setMemberTier } from "@/lib/member-store";
import { AUDIENCES, type Audience } from "@/lib/offers";
import { listSubscribers, unsubscribeLink } from "@/lib/newsletter-store";
import { pingIndexNow } from "@/lib/indexnow";
import { listFood } from "@/lib/food-store";
import { sendReady } from "@/lib/automations";
import { createOwnerEvent, deleteOwnerEvent, updateOwnerEvent } from "@/lib/events-store";

export type FormState = { ok?: boolean; error?: string; message?: string } | undefined;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") || "").slice(0, 80);
  const guard = await guardForm(form, await visitorIp(), "login", { limit: 5, windowMs: 10 * 60_000 });
  if (!guard.ok) {
    if (guard.kind === "bot") {
      console.warn("[owners] sign-in refused: looked like a robot (hidden box filled, or sent in under 3 seconds)", { name: name.toLowerCase() });
      await wait(900);
      return { error: "That name or password is not right." }; // the same reply a real wrong password gets
    }
    console.warn("[owners] sign-in refused by the form guard", { kind: guard.kind, name: name.toLowerCase() });
    return { error: guard.message };
  }
  // Also slow down one account being attacked from many addresses.
  const byName = rateLimit(`login:name:${name.toLowerCase()}`, 6, 15 * 60_000);
  if (!byName.ok) return { error: `Too many attempts. Please wait ${minutes(byName.retryAfterMs)} minutes and try again.` };
  const owner = await checkLogin(name, String(form.get("password") || ""));
  if (!owner) {
    // For the developer to read in the logs: whether the name was real. Never the password.
    console.warn("[owners] sign-in refused: wrong name or password", { name: name.toLowerCase(), knownName: await ownerExists(name) });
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
  await logChange(owner.name, `Added event ${title}`);
  await pingIndexNow(["/events"]);
  revalidatePath("/events");
  revalidatePath("/owners");
  return { ok: true, message: `Added “${title}”.` };
}

export async function updateEvent(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  if (!rateLimit(`event:${o.name}`, 30, 60_000).ok) return { error: "Too many changes at once. Wait a minute." };
  const id = String(form.get("id") || "");
  const title = stripLinks(oneLine(form.get("title"), LIMITS.title * 2)).slice(0, LIMITS.title);
  const description = multiLine(form.get("description"), LIMITS.message + 1);
  if (tooManyLinks(description)) return { error: "Please keep to two links or fewer in the description." };
  const date = String(form.get("date") || "");
  const time = String(form.get("time") || "");
  const price = Number(String(form.get("price") || "").replace(",", "."));
  if (!id) return { error: "Which event? Please reload the page." };
  if (title.length < 3 || title.length > 100) return { error: "Give the event a name (3 to 100 characters)." };
  if (!isDateKey(date)) return { error: "Choose a date." };
  if (time && !/^\d{2}:\d{2}$/.test(time)) return { error: "The time should look like 19:00." };
  if (description.length > 1000) return { error: "Keep the description under 1000 characters." };
  if (!Number.isFinite(price) || price < 0 || price > 500) return { error: "The ticket price should be between 0 and 500 pounds." };
  try {
    await updateOwnerEvent(id, { title, description, date, time, price: Math.round(price * 100) / 100 });
  } catch (e) {
    console.error("update event failed", e);
    return { error: "Shopify did not accept that. Nothing was changed." };
  }
  await logChange(o.name, `Changed event ${title}`);
  await pingIndexNow(["/events"]);
  revalidatePath("/events");
  revalidatePath("/owners");
  return { ok: true, message: "Saved." };
}

export async function deleteEvent(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`event:${owner.name}`, 20, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  if (id) {
    try { await deleteOwnerEvent(id); await pingIndexNow(["/events"]); } catch (e) { console.error("delete event failed", e); }
  }
  revalidatePath("/events");
  revalidatePath("/owners");
  redirect("/owners");
}

/* ---------- keezer hire ---------- */
import { createBooking, deleteBooking, listBookings, updateBooking } from "@/lib/hire-store";
import { deleteMeal, listMeals } from "@/lib/meal-store";
import { clubWelcome, hireCancelled, hireConfirmed, hireDatesChanged } from "@/lib/emails";
import { blockedDays, daysBetween, eachDay, HOLDING, isDateKey, type HireBooking, type HireStatus } from "@/lib/hire";
import { addDays, londonDate } from "@/lib/london";

const NEXT: Record<string, HireStatus[]> = {
  requested: ["confirmed", "declined", "cancelled"],
  confirmed: ["collected", "cancelled"],
  collected: ["completed"],
};

export async function setHireStatus(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`hire:${owner.name}`, 30, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  const from = String(form.get("from") || "");
  const to = String(form.get("to") || "") as HireStatus;
  if (id && (NEXT[from] || []).includes(to)) {
    try {
      await updateBooking(id, { status: to });
      if (to === "confirmed") {
        const b = (await listBookings()).find((x) => x.id === id);
        if (b && b.email) await hireConfirmed(b);
      }
      if (to === "declined" || to === "cancelled") {
        const b = (await listBookings()).find((x) => x.id === id);
        if (b && b.email) await hireCancelled(b, to);
      }
    } catch (e) { console.error("hire status failed", e); }
  }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function logPints(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  const id = String(form.get("id") || "");
  const pints = Number(String(form.get("pints") || ""));
  if (id && Number.isInteger(pints) && pints >= 0 && pints < 5000) {
    try { await updateBooking(id, { pints }); } catch (e) { console.error("hire pints failed", e); }
  }
  revalidatePath("/owners");
  redirect("/owners");
}

import { cleanDelivery, cleanZones, logChange } from "@/lib/settings-store";
import { cleanHours } from "@/lib/hours";
import { isTapKind } from "@/lib/tap-kind";
import { clean, cleanTaps, getSettings, getTaps, saveSettings, type Tap } from "@/lib/settings-store";

const money = (v: FormDataEntryValue | null): number | null => {
  const t = String(v ?? "").replace(/[£,\s]/g, "");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? n : null;
};

export async function savePrices(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  const cur = await getSettings();
  const note = oneLine(form.get("commissionNote"), 300);
  try {
    await saveSettings({ ...cur, hire: { pricePerDay: money(form.get("pricePerDay")), deposit: money(form.get("deposit")), pricePerPint: money(form.get("pricePerPint")), deliveryFee: money(form.get("deliveryFee")), commissionNote: note || null } });
    await logChange(owner.name, "Changed keezer hire prices");
  } catch (e) { console.error("save prices failed", e); }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

export async function saveSponsor(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  if (!rateLimit(`sponsor:${o.name}`, 20, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  const intent = String(form.get("intent") || "save");
  const oldName = oneLine(form.get("oldName"), 80);
  const cur = await getSettings();
  const existing = cur.sponsors.find((x) => x.name === oldName);
  const fresh = () => { revalidatePath("/sponsors"); revalidatePath("/about"); revalidatePath("/owners"); };
  if (intent === "remove") {
    if (!existing) return { error: "Could not find that sponsor." };
    try { await saveSettings({ ...cur, sponsors: cur.sponsors.filter((x) => x.name !== oldName) }); } catch (e) { console.error("remove sponsor failed", e); return { error: "Could not remove it. Nothing changed." }; }
    await deleteLogo(existing.logo);
    await logChange(o.name, `Removed sponsor ${oldName}`);
    fresh();
    return { ok: true, message: "Removed." };
  }
  const name = stripLinks(oneLine(form.get("name"), 80));
  const note = stripLinks(oneLine(form.get("note"), 140));
  const urlRaw = String(form.get("url") || "").trim();
  if (name.length < 2) return { error: "Type the sponsor's name." };
  if (name !== oldName && cur.sponsors.some((x) => x.name === name)) return { error: "There is already a sponsor with that name." };
  let url: string | undefined;
  if (urlRaw) {
    try { const u = new URL(urlRaw); if (u.protocol !== "https:") throw new Error("x"); url = u.toString(); } catch { return { error: "Their website must start with https://" }; }
  }
  const file = form.get("logo");
  const upload = file instanceof File && file.size > 0 ? file : null;
  const fromSite = form.get("fromSite") === "on";
  const dropLogo = form.get("removeLogo") === "on";
  let logo = existing?.logo;
  let newLogo: string | undefined;
  if (upload || fromSite) {
    if (form.get("permission") !== "on") return { error: "Tick the box to say the sponsor is happy for their logo to be shown." };
    try {
      let webp: Buffer;
      if (upload) webp = await makeLogo(Buffer.from(await upload.arrayBuffer()));
      else { if (!url) return { error: "Type their website first, then we can look for the logo there." }; webp = await logoFromWebsite(url); }
      newLogo = await saveLogo(webp);
    } catch (e) {
      if (!(e instanceof OwnerError)) console.error("sponsor logo failed", e);
      return { error: e instanceof OwnerError ? e.message : "Could not save the logo. Nothing changed." };
    }
  }
  const dropped = newLogo ? existing?.logo : dropLogo ? existing?.logo : undefined;
  logo = newLogo ?? (dropLogo ? undefined : logo);
  const entry = { name, note: note || undefined, url, logo, logoAlt: undefined };
  const sponsors = existing ? cur.sponsors.map((x) => (x.name === oldName ? entry : x)) : [...cur.sponsors, entry];
  try { await saveSettings({ ...cur, sponsors }); } catch (e) { console.error("save sponsor failed", e); await deleteLogo(newLogo); return { error: "Could not save. Nothing changed." }; }
  await deleteLogo(dropped);
  await logChange(o.name, `${existing ? "Changed" : "Added"} sponsor ${name}`);
  fresh();
  return { ok: true, message: existing ? "Saved." : `Added ${name}.` };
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
  await logChange(owner.name, `Changed a product price to £${price}`);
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
  await logChange(owner.name, `Added product ${title}`);
  revalidatePath("/owners");
  revalidatePath("/", "layout");
  return { ok: true, message: `Added "${title}". It shows on the site within about 5 minutes.` };
}

export async function saveProduct(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  if (!rateLimit(`prodedit:${o.name}`, 40, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  const id = String(form.get("id") || "");
  if (!id.startsWith("gid://shopify/Product/")) return { error: "Could not find that product." };
  const intent = String(form.get("intent") || "save");
  const label = oneLine(form.get("title"), 140) || "a product";
  try {
    if (intent === "delete") {
      await deleteShopProduct(id);
      await logChange(o.name, `Deleted product ${label}`);
      revalidatePath("/owners"); revalidatePath("/", "layout");
      return { ok: true, message: "Deleted." };
    }
    if (intent === "hide" || intent === "show") {
      await setProductActive(id, intent === "show");
      await logChange(o.name, `${intent === "show" ? "Showed" : "Hid"} product ${label}`);
      revalidatePath("/owners"); revalidatePath("/", "layout");
      return { ok: true, message: intent === "show" ? "Back on the shop." : "Hidden from the shop." };
    }
    if (intent === "live" || intent === "soon" || intent === "out" || intent === "off") {
      const message = await setShopState(id, intent as ShopState);
      const said = { live: "Put a product on sale", soon: "Marked a product coming soon", out: "Marked a product out of stock", off: "Took a product off the shop" }[intent];
      await logChange(o.name, `${said}: ${label}`);
      revalidatePath("/owners"); revalidatePath("/", "layout");
      return { ok: true, message };
    }
    const title = stripLinks(oneLine(form.get("title"), 140)).slice(0, 140);
    const type = String(form.get("type") || "");
    const variantId = String(form.get("variantId") || "");
    const priceRaw = String(form.get("price") || "");
    const price = variantId && priceRaw ? cleanPrice(priceRaw) : null;
    const descNow = stripLinks(multiLine(form.get("description"), 1500)).slice(0, 1500);
    const descWas = multiLine(form.get("descWas"), 1500);
    const stockRaw = String(form.get("stock") || "").trim();
    const stock = variantId && /^\d{1,5}$/.test(stockRaw) ? Number(stockRaw) : null;
    const file = form.get("photo");
    const image = file instanceof File ? file : null;
    const shelf = String(form.get("shelf") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    if (title.length < 3) return { error: "Give the product a name (3 characters or more)." };
    if (type !== "__keep" && !(PRODUCT_TYPES as readonly string[]).includes(type)) return { error: "Pick what kind of product it is." };
    if (variantId && priceRaw && !price) return { error: "Type a price in pounds, like 4.50." };
    if (stockRaw && variantId && stock === null) return { error: "Stock must be a number with no decimals, like 12." };
    const bad = checkImage(image);
    if (bad) return { error: bad };
    await updateShopProduct({ id, title, type, description: descNow === stripLinks(descWas).trim() ? null : descNow, variantId: variantId || null, price, stock, image, shelf });
    await logChange(o.name, `Edited product ${title}`);
    revalidatePath("/owners"); revalidatePath("/", "layout");
    return { ok: true, message: "Saved. It shows on the site within about 5 minutes." };
  } catch (e) {
    console.error("save product failed", e);
    return { error: "Shopify did not accept that. Check it in the list and try again." };
  }
}

/* ---------------- Draught Club members and offers ---------------- */

async function memberOwner(): Promise<{ name: string } | { error: string }> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  if (owner.demo) return { error: "The demo login cannot change members." };
  if (!(await hasOwnPassword(owner.name))) return { error: "Choose your own password first." };
  return { name: owner.name };
}

export async function addMember(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await memberOwner();
  if ("error" in o) return o;
  const guard = await guardForm(form, await visitorIp(), "member-add", { limit: 20, windowMs: 15 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: "Added." } : { error: guard.message };
  const name = cleanName(form.get("name")).slice(0, 80);
  const email = cleanEmail(form.get("email"));
  const tier = String(form.get("tier"));
  if (name.length < 2) return { error: "Type the member's name." };
  if (!email) return { error: "Type a real email address for them." };
  if (tier !== "regular" && tier !== "legend") return { error: "Pick The Regular or The Legend." };
  try {
    const { code } = await createMember({ name, email, tier });
    console.log(`[owners] ${o.name} added a ${tier} member`);
    revalidatePath("/owners");
    const emailed = mailReady() && (await clubWelcome(name, email, tier as "regular" | "legend", code));
    return { ok: true, message: emailed
      ? `Added ${name}. We have emailed them a welcome with their sign-up code. The code is ${code} in case you want to tell them too, it is not shown again. It works for 14 days.`
      : `Added ${name}. Their sign-up code is ${code}. Give it to them now, it is not shown again. It works for 14 days at jackobeers.com/members.` };
  } catch (e) {
    console.error("add member failed", e);
    return { error: "Could not add them. Nothing was saved." };
  }
}

export async function changeMember(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await memberOwner();
  if ("error" in o) return o;
  const id = String(form.get("id") || "");
  const intent = String(form.get("intent") || "");
  if (!id.startsWith("gid://shopify/Customer/")) return { error: "Could not find that member." };
  try {
    if (intent === "code") {
      const code = await newClaimCode(id);
      return { ok: true, message: `New sign-up code: ${code}. Give it to them now, it is not shown again. Their old password stops working.` };
    }
    if (intent === "remove") {
      await removeMember(id);
      revalidatePath("/owners");
      return { ok: true, message: "Removed. They can no longer sign in." };
    }
    if (intent === "regular" || intent === "legend") {
      await setMemberTier(id, intent);
      revalidatePath("/owners");
      return { ok: true, message: `Now ${intent === "legend" ? "The Legend" : "The Regular"}.` };
    }
    return { error: "Nothing to do." };
  } catch (e) {
    console.error("change member failed", e);
    return { error: "Could not do that. Nothing was changed." };
  }
}

export async function saveOffer(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await memberOwner();
  if ("error" in o) return o;
  const id = String(form.get("id") || "").replace(/[^a-z0-9]/gi, "").slice(0, 20);
  const intent = String(form.get("intent") || "save");
  try {
    const list = await getOffers();
    if (intent === "delete") {
      await saveOffers(list.filter((x) => x.id !== id));
      await logChange(o.name, "Deleted a member offer");
      revalidatePath("/owners"); revalidatePath("/members"); revalidatePath("/draught-club");
      return { ok: true, message: "Offer removed." };
    }
    const title = stripLinks(oneLine(form.get("title"), 80));
    const text = stripLinks(oneLine(form.get("text"), 240));
    const how = stripLinks(oneLine(form.get("how"), 160));
    const who = form.getAll("for").map(String).filter((a): a is Audience => (AUDIENCES as string[]).includes(a));
    const audience = AUDIENCES.filter((a) => who.includes(a));
    const min: "regular" | "legend" = audience.includes("regular") ? "regular" : "legend";
    const on = form.get("on") === "on";
    if (title.length < 3) return { error: "Give the offer a title." };
    if (text.length < 3) return { error: "Say what the offer is." };
    if (!audience.length) return { error: "Tick at least one place or group that gets this offer." };
    const next = id
      ? list.map((x) => (x.id === id ? { ...x, title, text, how, min, on, for: audience } : x))
      : [...list, { id: `o${Date.now().toString(36)}`, title, text, how, min, on, for: audience } as typeof list[number]];
    await saveOffers(next);
    await logChange(o.name, id ? `Changed offer ${title}` : `Added offer ${title}`);
    revalidatePath("/owners"); revalidatePath("/members"); revalidatePath("/draught-club");
    return { ok: true, message: id ? "Saved." : `Added "${title}".` };
  } catch (e) {
    console.error("save offer failed", e);
    return { error: "Could not save that. Nothing was changed." };
  }
}

export async function sendNewsletter(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await memberOwner();
  if ("error" in o) return o;
  if (!mailReady()) return { error: "Email is not switched on yet. It needs the shop mailbox details." };
  const guard = await guardForm(form, await visitorIp(), "newsletter-send", { limit: 5, windowMs: 60 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: "Sent." } : { error: guard.message };
  const subject = oneLine(form.get("subject"), 120);
  const text = multiLine(form.get("body"), 3000);
  if (subject.length < 3) return { error: "Type a subject." };
  if (text.length < 10) return { error: "Type your message." };
  const test = String(form.get("intent")) === "test";
  try {
    const to = test ? [{ id: "", email: ownerEmail(o.name) || "" }].filter((x) => x.email) : await listSubscribers();
    if (!to.length) return { error: test ? "No email set for your login." : "Nobody is signed up yet." };
    if (to.length > maxPerSend()) return { error: `${to.length} people is more than can go in one send (${maxPerSend()}). Use Shopify Email for this one.` };
    const sent = await sendMany(to.map((s) => ({ to: s.email, subject, body: text + (test ? "" : `\n\n--\nJack O'Beers & Deli, 13 Station Road, Milngavie G62 8PG\nDon't want these? Unsubscribe: ${unsubscribeLink(s.email)}`) })));
    console.log(`[owners] ${o.name} sent a ${test ? "test" : "newsletter"} to ${sent}`);
    await logChange(o.name, `Sent a ${test ? "test newsletter" : "newsletter"} to ${sent} of ${to.length}`);
    return { ok: true, message: test ? `Test sent to your own email.` : `Sent to ${sent} of ${to.length} people.` };
  } catch (e) {
    console.error("newsletter send failed", e);
    return { error: "Could not send. Nothing may have gone out, check before trying again." };
  }
}

export async function saveContact(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const cur = await getSettings();
  const g = (k: string) => String(form.get(k) || "").trim();
  const simple = { email: g("email") || null, phone: g("phone") || null, street: g("street") || null, town: g("town") || null, postcode: g("postcode") || null, instagram: g("instagram") || null, facebook: g("facebook") || null, alertEmail: g("alertEmail") || null };
  const bad = (Object.keys(simple) as (keyof typeof simple)[]).find((k) => simple[k] && !clean({ contact: { [k]: simple[k] } }).contact[k]);
  if (bad) return { error: bad === "instagram" || bad === "facebook" ? "Links must start with https://" : bad === "phone" ? "Phone numbers can only have digits and spaces." : bad === "postcode" ? "The postcode can only have letters, numbers and a space." : "That email address does not look right." };
  const socials: { label: string; url: string }[] = [];
  for (let i = 1; i <= 8; i++) {
    const url = g(`socialUrl${i}`);
    if (!url) continue;
    let host = "";
    try { const u = new URL(url); if (u.protocol !== "https:") throw new Error("x"); host = u.hostname.replace(/^www\./, ""); } catch { return { error: `Link ${i} in "More links" must start with https://` }; }
    const label = stripLinks(oneLine(form.get(`socialLabel${i}`), 30)) || host.slice(0, 30);
    socials.push({ label, url });
  }
  try { await saveSettings({ ...cur, contact: { ...simple, socials } }); } catch (e) { console.error("save contact failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, "Changed contact details and links");
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  return { ok: true, message: "Saved. The website now shows these." };
}

const priceOrNull = (v: FormDataEntryValue | null): number | null => { const n = Number(String(v || "").replace(/[£\s]/g, "")); return Number.isFinite(n) && n > 0 ? n : null; };

export async function saveTap(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const intent = String(form.get("intent") || "save");
  const idx = Number(form.get("index"));
  try {
    const list: Tap[] = await getTaps();
    if (intent === "remove") {
      if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) return { error: "Could not find that tap." };
      list.splice(idx, 1);
    } else {
      const name = oneLine(form.get("name"), 80);
      if (name.length < 2) return { error: "Type the name." };
      const abv = Number(String(form.get("abv") || "0").replace("%", ""));
      const prev = Number.isInteger(idx) && idx >= 0 && idx < list.length ? list[idx] : undefined;
      const kindRaw = String(form.get("kind") || "");
      if (!isTapKind(kindRaw)) return { error: "Pick the type: beer, cider or wine." };
      const tap: Tap = { name, brewery: oneLine(form.get("brewery"), 80), style: oneLine(form.get("style"), 80), abv: Number.isFinite(abv) ? abv : 0, p250: priceOrNull(form.get("p250")), p500: priceOrNull(form.get("p500")), p1000: priceOrNull(form.get("p1000")) ?? prev?.p1000 ?? null, kind: kindRaw, desc: oneLine(form.get("desc"), 300), deliver: form.get("deliver") === "on", takeaway: form.get("takeaway") === "on" };
      if (intent === "add") list.push(tap);
      else { if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) return { error: "Could not find that tap." }; list[idx] = tap; }
    }
    const cur = await getSettings();
    await saveSettings({ ...cur, taps: cleanTaps(list) ?? [] });
  } catch (e) { console.error("save tap failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, intent === "remove" ? "Removed a tap" : intent === "add" ? "Added a tap" : "Changed a tap");
  revalidatePath("/on-tap");
  for (const p of ["/beers", "/ciders", "/wines"]) revalidatePath(p); // every tap is also listed on its range page
  revalidatePath("/owners");
  return { ok: true, message: intent === "remove" ? "Removed." : intent === "add" ? "Added." : "Saved." };
}

export async function saveHours(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const hours = days.map((day) => ({ day, from: form.get(`${day}-closed`) ? null : String(form.get(`${day}-from`) || ""), to: form.get(`${day}-closed`) ? null : String(form.get(`${day}-to`) || "") }));
  const bad = days.find((d, i) => !form.get(`${d}-closed`) && !cleanHours(hours)?.[i].from);
  if (bad) return { error: `Check ${bad}: opening time must be before closing time. Tick Closed if the shop is shut.` };
  try { await saveSettings({ ...(await getSettings()), hours: cleanHours(hours) }); } catch (e) { console.error("save hours failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, "Changed opening hours");
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. The website now shows these hours." };
}

export async function saveZones(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const n = (v: FormDataEntryValue | null) => { const t = String(v ?? "").replace(/[£,\s]/g, ""); return t === "" ? null : Number(t); };
  const raw: { name: string; postcodes: string[]; price: number | null; freeOver: number | null }[] = [];
  for (let i = 1; i <= 4; i++) {
    const name = String(form.get(`name${i}`) || "").trim();
    const lines = String(form.get(`postcodes${i}`) || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
    if (!name && !lines.length) continue;
    if (!name) return { error: `Zone ${i} has postcodes but no name.` };
    if (!lines.length) return { error: `Zone ${i} (${name}) has no postcodes.` };
    const good = cleanDelivery(lines) ?? [];
    if (good.length !== lines.length) return { error: `A postcode in zone ${i} (${name}) does not look right. Use things like G62, G62 8 or G62 8PG, one per line.` };
    const price = n(form.get(`price${i}`));
    const freeOver = n(form.get(`free${i}`));
    if ((price !== null && !(price >= 0 && price <= 500)) || (freeOver !== null && !(freeOver >= 0 && freeOver <= 500))) return { error: `Check the prices in zone ${i} (${name}).` };
    raw.push({ name, postcodes: good, price, freeOver });
  }
  const zones = cleanZones(raw);
  try { await saveSettings({ ...(await getSettings()), zones }); } catch (e) { console.error("save zones failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, zones.length ? `Changed delivery zones and charges (${zones.map((z) => `${z.name} ${z.price === null ? "no price" : "£" + z.price.toFixed(2)}`).join(", ")})` : "Cleared delivery zones");
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  return { ok: true, message: zones.length ? `Saved ${zones.length} ${zones.length === 1 ? "zone" : "zones"}. The basket now tells customers the charge for their postcode.` : "Saved. No zones, so the website uses the plain postcode list." };
}

export async function saveDelivery(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const lines = String(form.get("postcodes") || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const good = cleanDelivery(lines) ?? [];
  if (good.length !== lines.length) return { error: "One of those does not look like a postcode area. Use things like G62, G62 8 or G62 8PG, one per line." };
  try { await saveSettings({ ...(await getSettings()), delivery: good }); } catch (e) { console.error("save delivery failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, "Changed delivery areas");
  revalidatePath("/owners");
  return { ok: true, message: good.length ? `Saved ${good.length} areas.` : "Saved. With an empty list the website will not say anything about delivery areas." };
}


/** For the older buttons that redirect instead of showing a message: a real login past the first password change, or back to the sign-in page. */
async function ownerOrLeave(): Promise<{ name: string }> {
  const o = await liveOwner();
  if ("error" in o) redirect("/owners");
  return o;
}

/** Signed in with a real login, not the demo, and past the first-time password change. Used by every setting that changes the live site. */
async function liveOwner(): Promise<{ name: string } | { error: string }> {
  const owner = await getOwner();
  if (!owner) return { error: "Please sign in again." };
  if (owner.demo) return { error: "The demo login cannot change this." };
  if (!(await hasOwnPassword(owner.name))) return { error: "Choose your own password first." };
  return { name: owner.name };
}

const SECTIONS = { taps: "the tap list", hours: "opening hours", delivery: "delivery areas", contact: "contact details and links" } as const;

export async function resetSection(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const section = String(form.get("section")) as keyof typeof SECTIONS;
  if (!(section in SECTIONS)) return { error: "Unknown section." };
  try {
    const cur = await getSettings();
    const blank = { email: null, phone: null, street: null, town: null, postcode: null, instagram: null, facebook: null, alertEmail: null, socials: [] };
    await saveSettings({ ...cur, ...(section === "contact" ? { contact: blank } : section === "delivery" ? { delivery: null, zones: [] } : { [section]: null }) });
    await logChange(o.name, `Put ${SECTIONS[section]} back to the original`);
  } catch (e) { console.error("reset failed", e); return { error: "Could not reset. Nothing changed." }; }
  revalidatePath("/", "layout");
  return { ok: true, message: `Put back to the original. Reload the page to see it.` };
}

export async function saveBanner(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const text = oneLine(form.get("text"), 160);
  const on = !!form.get("on") && !!text;
  const untilRaw = String(form.get("until") || "");
  const until = /^\d{4}-\d{2}-\d{2}$/.test(untilRaw) ? untilRaw : null;
  try {
    await saveSettings({ ...(await getSettings()), banner: text ? { text, on, until, saved: londonDate() } : null });
    await logChange(o.name, on ? "Switched the banner on" : "Switched the banner off");
  } catch (e) { console.error("save banner failed", e); return { error: "Could not save. Nothing changed." }; }
  revalidatePath("/", "layout");
  return { ok: true, message: on ? "The banner is showing on the whole site." : "The banner is off." };
}

export async function askRhys(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  if (!mailReady()) return { error: "Email is not switched on yet. Please ring or text Rhys." };
  const guard = await guardForm(form, await visitorIp(), "ask-rhys", { limit: 6, windowMs: 60 * 60_000 });
  if (!guard.ok) return guard.kind === "bot" ? { ok: true, message: "Sent." } : { error: guard.message };
  const msg = multiLine(form.get("message"), 2000);
  if (msg.length < 10) return { error: "Tell Rhys what you would like changed." };
  const to = process.env.DEVELOPER_EMAIL || "rhyshume1997@gmail.com";
  const ok = await sendMail(to, `Jack O'Beers website change request from ${o.name}`, `${o.name} wrote this on the owners page at ${new Date().toLocaleString("en-GB", { timeZone: "Europe/London" })}:\n\n${msg}`, ownerEmail(o.name) || undefined);
  if (!ok) return { error: "Could not send. Please ring or text Rhys." };
  await logChange(o.name, "Sent Rhys a change request");
  return { ok: true, message: "Sent to Rhys. He will reply to you by email." };
}


/* ---------- days we cannot hire the keezer ---------- */
import type { Blocked } from "@/lib/settings-store";
import { cleanSpecial, type Special } from "@/lib/hours";

export async function addBlocked(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const from = String(form.get("from") || "");
  const to = String(form.get("to") || "") || from;
  const note = oneLine(form.get("note"), 80);
  if (!isDateKey(from) || !isDateKey(to)) return { error: "Choose the first day (and the last day if it is more than one)." };
  if (to < from) return { error: "The last day cannot be before the first day." };
  if (to < londonDate()) return { error: "That is already in the past." };
  if (daysBetween(from, to) > 120) return { error: "That is more than 4 months. Add it in two parts." };
  const cur = await getSettings();
  const next: Blocked[] = [...cur.blocked, { from, to, note }];
  try { await saveSettings({ ...cur, blocked: next }); } catch (e) { console.error("save blocked failed", e); return { error: "Could not save. Nothing changed." }; }
  const held = (await listBookings().catch(() => [])).filter((b) => HOLDING.includes(b.status) && eachDay(b.start, b.end).some((d) => d >= from && d <= to));
  await logChange(o.name, `Blocked keezer hire ${from}${to !== from ? ` to ${to}` : ""}${note ? ` (${note})` : ""}`);
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  return { ok: true, message: held.length ? `Blocked. Careful: ${held.length} existing ${held.length === 1 ? "booking is" : "bookings are"} inside those days. They are not changed, so sort them out in the list below.` : "Blocked. Those days are now crossed out on the booking calendar." };
}

export async function removeBlocked(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  const from = String(form.get("from") || "");
  const to = String(form.get("to") || "");
  const cur = await getSettings();
  const next = cur.blocked.filter((b) => !(b.from === from && b.to === to));
  if (next.length !== cur.blocked.length) {
    try { await saveSettings({ ...cur, blocked: next }); await logChange(owner.name, `Opened keezer hire again ${from}${to !== from ? ` to ${to}` : ""}`); } catch (e) { console.error("remove blocked failed", e); }
  }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

/* ---------- special opening days (Christmas, bank holidays) ---------- */
export async function addSpecial(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const date = String(form.get("date") || "");
  const closed = !!form.get("closed");
  const from = closed ? null : String(form.get("from") || "");
  const to = closed ? null : String(form.get("to") || "");
  const note = oneLine(form.get("note"), 60);
  if (!isDateKey(date)) return { error: "Choose the date." };
  if (date < londonDate()) return { error: "That date has already passed." };
  if (date > addDays(londonDate(), 400)) return { error: "That is too far ahead." };
  const one = cleanSpecial([{ date, from, to, note }]);
  if (!closed && !one[0]?.from) return { error: "The opening time must be before the closing time. Tick Closed if the shop is shut that day." };
  const cur = await getSettings();
  const next: Special[] = cleanSpecial([...cur.special.filter((x) => x.date !== date), ...one]);
  try { await saveSettings({ ...cur, special: next }); } catch (e) { console.error("save special failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, `Special hours for ${date}: ${closed ? "closed" : `${from} to ${to}`}${note ? ` (${note})` : ""}`);
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  return { ok: true, message: "Saved. It shows on the website in the 7 days before, and drops off by itself afterwards." };
}

export async function removeSpecial(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  const date = String(form.get("date") || "");
  const cur = await getSettings();
  const next = cur.special.filter((x) => x.date !== date);
  if (next.length !== cur.special.length) {
    try { await saveSettings({ ...cur, special: next }); await logChange(owner.name, `Removed special hours for ${date}`); } catch (e) { console.error("remove special failed", e); }
  }
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  redirect("/owners");
}

/* ---------- keezer bookings: change dates, add by phone, delete ---------- */
const clashWith = (bookings: HireBooking[], skip: string, start: string, end: string): boolean => {
  const taken = new Set(bookings.filter((b) => b.id !== skip && HOLDING.includes(b.status)).flatMap((b) => eachDay(b.start, b.end)));
  return eachDay(start, end).some((d) => taken.has(d));
};

export async function changeHireDates(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const id = String(form.get("id") || "");
  const start = String(form.get("start") || "");
  const end = String(form.get("end") || "") || start;
  if (!isDateKey(start) || !isDateKey(end)) return { error: "Choose the first and last day." };
  if (end < start) return { error: "The last day cannot be before the first day." };
  if (daysBetween(start, end) > 30) return { error: "That is more than 31 days. Please check the dates." };
  const all = await listBookings();
  const b = all.find((x) => x.id === id);
  if (!b) return { error: "That booking is not there any more. Reload the page." };
  if (!["requested", "confirmed"].includes(b.status)) return { error: "Only a booking that has not gone out yet can be moved." };
  if (clashWith(all, id, start, end)) return { error: "The keezer is already booked on one of those days." };
  const off = new Set(blockedDays(await getSettings().then((s) => s.blocked)));
  if (eachDay(start, end).some((d) => off.has(d))) return { error: "One of those days is blocked. Remove the block first if you really want it." };
  try { await updateBooking(id, { start, end }); } catch (e) { console.error("change dates failed", e); return { error: "Shopify did not accept that. Nothing was changed." }; }
  await logChange(o.name, `Moved a keezer hire from ${b.start} to ${b.end}, to ${start} to ${end}`);
  let sent = false;
  if (b.email && form.get("tell")) sent = await hireDatesChanged({ ...b, start, end });
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  return { ok: true, message: sent ? "Dates changed. The customer has been emailed." : "Dates changed." };
}

export async function addPhoneBooking(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  if (!rateLimit(`phone-hire:${o.name}`, 20, 10 * 60_000).ok) return { error: "Too many at once. Wait a few minutes." };
  const name = cleanName(form.get("name"));
  const emailRaw = String(form.get("email") || "").trim();
  const email = emailRaw ? cleanEmail(emailRaw) : "";
  if (emailRaw && !email) return { error: "That email address does not look right. Leave it empty if you do not have one." };
  const phone = oneLine(form.get("phone"), 30);
  const start = String(form.get("start") || "");
  const end = String(form.get("end") || "") || start;
  const mode = String(form.get("mode") || "") === "deliver" ? "deliver" : "collect";
  const address = stripLinks(multiLine(form.get("address"), 200));
  const notes = stripLinks(multiLine(form.get("notes"), 500));
  if (name.trim().length < 2) return { error: "Please add the customer's name." };
  if (!isDateKey(start) || !isDateKey(end) || end < start) return { error: "Check the dates." };
  if (daysBetween(start, end) > 30) return { error: "That is more than 31 days. Please check the dates." };
  if (mode === "deliver" && address.trim().length < 8) return { error: "Add the address to deliver to." };
  const all = await listBookings();
  if (clashWith(all, "", start, end)) return { error: "The keezer is already booked on one of those days." };
  try {
    const id = await createBooking({ name, email: email || "", phone, start, end, mode, address: mode === "deliver" ? address : "", notes: notes ? `By phone. ${notes}` : "By phone.", pints: null, settled: null }, "confirmed");
    await logChange(o.name, `Added a phone booking ${start}${end !== start ? ` to ${end}` : ""} for ${name}`);
    let sent = false;
    if (email && form.get("tell")) sent = await hireConfirmed({ id, name, email, phone, start, end, mode, address: mode === "deliver" ? address : "", notes, status: "confirmed", createdAt: new Date().toISOString() });
    revalidatePath("/keezer-hire");
    revalidatePath("/owners");
    return { ok: true, message: sent ? "Added and confirmed. The customer has been emailed." : "Added and confirmed. The dates are now held." };
  } catch (e) {
    console.error("phone booking failed", e);
    return { error: "Shopify did not accept that. Nothing was added." };
  }
}

export async function deleteHire(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`hire:${owner.name}`, 30, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  if (id) {
    try {
      const b = (await listBookings()).find((x) => x.id === id);
      await deleteBooking(id);
      await logChange(owner.name, `Deleted a keezer booking${b ? ` (${b.start}${b.end !== b.start ? ` to ${b.end}` : ""}, ${b.name})` : ""}`);
    } catch (e) { console.error("delete hire failed", e); }
  }
  revalidatePath("/keezer-hire");
  revalidatePath("/owners");
  redirect("/owners");
}

/** Cancels a meal deal table. The customer is not told by the site, so ring or email them. */
export async function deleteMealBooking(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`meal:${owner.name}`, 30, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  if (id) {
    try {
      const b = (await listMeals()).find((x) => x.id === id);
      await deleteMeal(id);
      await logChange(owner.name, `Cancelled a meal deal table${b ? ` (${b.date} ${b.slot}, ${b.people} people, ${b.name})` : ""}`);
    } catch (e) { console.error("delete meal failed", e); }
  }
  revalidatePath("/owners");
  redirect("/owners");
}

export async function deleteSantaBooking(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`santa:${owner.name}`, 30, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  if (id) {
    try {
      const b = (await listSanta()).find((x) => x.id === id);
      await deleteSanta(id);
      await logChange(owner.name, `Cancelled a Santa lunch booking${b ? ` (${b.date} ${b.slot}, ${b.name})` : ""}`);
    } catch (e) { console.error("delete santa failed", e); }
  }
  revalidatePath("/owners");
  redirect("/owners");
}

/** The "Food is ready" button: emails the customer once and marks the order. */
export async function markFoodReady(form: FormData): Promise<void> {
  const owner = await ownerOrLeave();
  if (!rateLimit(`food:${owner.name}`, 60, 60_000).ok) redirect("/owners");
  const id = String(form.get("id") || "");
  try {
    const f = id ? (await listFood()).find((x) => x.id === id) : undefined;
    if (f && (await sendReady(f))) await logChange(owner.name, `Told ${f.name} their food is ready`);
  } catch (e) { console.error("ready email failed", e); }
  revalidatePath("/owners");
  redirect("/owners");
}

/** "Email this week's taps": builds a short list from the taps on the site. The test button sends only to the owner's own email. */
export async function sendTapsEmail(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await memberOwner();
  if ("error" in o) return o;
  if (!mailReady()) return { error: "Email is not switched on yet." };
  if (!rateLimit(`taps-email:${o.name}`, 6, 60 * 60_000).ok) return { error: "Too many sends. Please wait an hour." };
  const test = String(form.get("intent")) === "test";
  try {
    const taps = await getTaps();
    if (!taps.length) return { error: "There are no taps listed to send." };
    const price = (t: Tap) => [t.p250 ? `250ml £${t.p250.toFixed(2)}` : "", t.p500 ? `500ml £${t.p500.toFixed(2)}` : "", t.p1000 ? `1 litre £${t.p1000.toFixed(2)}` : ""].filter(Boolean).join(", ");
    const text = ["Here is what is on the wall at Jack O'Beers this week:", "", ...taps.map((t) => `${t.name}${t.brewery ? `, ${t.brewery}` : ""}${t.style ? `, ${t.style}` : ""}${t.abv ? `, ${t.abv}%` : ""}${price(t) ? `. ${price(t)}` : ""}`), "", "Full list: https://jackobeers.com/on-tap", "Open Wednesday to Monday, 11am to 7pm. 13 Station Road, Milngavie."].join("\n");
    const subject = "On tap this week at Jack O'Beers";
    const to = test ? [{ id: "", email: ownerEmail(o.name) || "" }].filter((x) => x.email) : await listSubscribers();
    if (!to.length) return { error: test ? "No email set for your login." : "Nobody is signed up yet." };
    if (to.length > maxPerSend()) return { error: `${to.length} people is more than can go in one send (${maxPerSend()}).` };
    const sent = await sendMany(to.map((s) => ({ to: s.email, subject, body: text + (test ? "" : `\n\n--\nJack O'Beers & Deli, 13 Station Road, Milngavie G62 8PG\nDon't want these? Unsubscribe: ${unsubscribeLink(s.email)}`) })));
    await logChange(o.name, `Sent the taps email ${test ? "as a test" : "to the list"} (${sent})`);
    return { ok: true, message: test ? "Test sent to your own email." : `Sent to ${sent} of ${to.length} people.` };
  } catch (e) {
    console.error("taps email failed", e);
    return { error: "Could not send. Nothing may have gone out, check before trying again." };
  }
}

/** Gift vouchers: set them up (starting at £16, £32, £48, £64 and £80), or add, change or remove an amount. Writes to Shopify. */
export async function saveVoucher(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const intent = String(form.get("intent") || "");
  const productId = String(form.get("productId") || "");
  const variantId = String(form.get("variantId") || "");
  try {
    if (intent === "setup") {
      await createVoucherProduct();
      await logChange(o.name, "Set up gift vouchers");
    } else if (intent === "remove") {
      await removeVoucherAmount(productId, variantId);
      await logChange(o.name, "Removed a gift voucher amount");
    } else {
      const price = cleanPrice(form.get("price"));
      if (!price) return { error: "Type an amount in pounds, for example 16 or 25.50." };
      if (intent === "add") await addVoucherAmount(productId, price);
      else await setVoucherAmount(productId, variantId, price);
      await logChange(o.name, `${intent === "add" ? "Added" : "Changed"} a gift voucher amount: ${voucherLabel(price)}`);
    }
  } catch (e) {
    console.error("gift voucher save failed", e);
    const why = e instanceof Error ? e.message : "";
    return { error: /gift ?card/i.test(why) ? `Shopify said: ${why.slice(0, 160)}` : "Could not save. Nothing changed. Try again, or use Shopify." };
  }
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  return { ok: true, message: intent === "setup" ? "Gift vouchers are set up." : intent === "remove" ? "Removed." : intent === "add" ? "Added." : "Saved." };
}

/** Keezer sales: the details customers see, and the Shopify deposit product kept at the right price. "setup" also puts the deposit on sale. */
export async function saveKeezerSale(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await liveOwner();
  if ("error" in o) return o;
  const n = (k: string) => { const t = String(form.get(k) ?? "").trim().replace(/^£/, ""); return t === "" ? NaN : Number(t); };
  const next = cleanKeezerSale({
    name: oneLine(form.get("name"), 60), price: n("price"), depositPercent: n("depositPercent"), leadWeeks: n("leadWeeks"), warrantyYears: n("warrantyYears"),
    servicePlanFrom: null, membership: oneLine(form.get("membership"), 300), delivery: oneLine(form.get("delivery"), 300), description: oneLine(form.get("description"), 600),
  });
  if (!next || !(n("price") > 0)) return { error: "Type the full price in pounds, for example 1495." };
  if (!(n("depositPercent") >= 1 && n("depositPercent") <= 100)) return { error: "The deposit is a percentage from 1 to 100, for example 50." };
  const deposit = depositOf(next).toFixed(2);
  const photo = form.get("photo") instanceof File ? (form.get("photo") as File) : null;
  const bad = checkImage(photo);
  if (bad) return { error: bad };
  try {
    await saveSettings({ ...(await getSettings()), keezerSale: next });
    const rows = await listProducts().catch(() => []);
    const existing = rows.find((r) => categoryOf(r.type) === "keezers");
    const extras = rows.find((r) => categoryOf(r.type) === "keezer-extras");
    if (extras) await syncKeezerExtras(extras.id, next.depositPercent).catch((e) => console.error("keezer extras sync failed", e));
    if (existing && existing.variants[0]) {
      await setVariantPrice(existing.id, existing.variants[0].id, deposit);
      await setNoShipping(existing.id, existing.variants[0].id).catch((e) => console.error("keezer no-shipping failed", e));
      if (photo && photo.size > 0) await replaceProductPhoto(existing.id, photo, next.name);
    } else if (String(form.get("intent")) === "setup") {
      await createShopProduct({ title: `${next.name} (deposit)`, type: "Keezer", price: deposit, description: `${next.depositPercent}% deposit on a ${next.name}. The rest, and delivery, are due before delivery.`, image: photo && photo.size > 0 ? photo : null, stock: null });
    }
  } catch (e) { console.error("keezer sale save failed", e); return { error: "Could not save. Nothing changed. Try again, or use Shopify." }; }
  await logChange(o.name, "Changed the keezer sale details");
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  return { ok: true, message: String(form.get("intent")) === "setup" ? "Saved, and the keezer is on sale on the website." : "Saved. The website shows these within a few minutes." };
}
