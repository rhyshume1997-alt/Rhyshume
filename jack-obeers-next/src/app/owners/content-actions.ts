"use server";

import { revalidatePath } from "next/cache";
import { hasOwnPassword, getOwner } from "@/lib/auth";
import { rateLimit } from "@/lib/antispam";
import { multiLine, oneLine, stripLinks } from "@/lib/sanitize";
import { getSettings, logChange, saveSettings } from "@/lib/settings-store";
import { cleanAbout, cleanMenu, cleanOffer, cleanShelves, DEFAULT_OFFER, SHELF_CATEGORIES, type ShelfKind } from "@/lib/site-content";
import type { FormState } from "./actions";

async function owner(): Promise<{ name: string } | { error: string }> {
  const o = await getOwner();
  if (!o) return { error: "Please sign in again." };
  if (o.demo) return { error: "The demo login cannot change this." };
  if (!(await hasOwnPassword(o.name))) return { error: "Choose your own password first." };
  return { name: o.name };
}

function refresh() {
  revalidatePath("/", "layout");
  revalidatePath("/owners");
  revalidatePath("/about");
  revalidatePath("/menu");
  revalidatePath("/order-food");
  revalidatePath("/on-tap");
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export async function saveAbout(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await owner();
  if ("error" in o) return o;
  if (!rateLimit(`about:${o.name}`, 20, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  if (String(form.get("intent") || "") === "reset") {
    try { await saveSettings({ ...(await getSettings()), about: null }); } catch (e) { console.error("reset about failed", e); return { error: "Could not reset. Nothing changed." }; }
    await logChange(o.name, "Put the about us wording back to the original");
    refresh();
    return { ok: true, message: "Put back to the original welcome." };
  }
  const about = cleanAbout({
    lede: stripLinks(multiLine(form.get("lede"), 400)),
    paragraphs: stripLinks(multiLine(form.get("body"), 4000)).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    whyTitle: stripLinks(oneLine(form.get("whyTitle"), 80)),
    why: stripLinks(multiLine(form.get("why"), 1200)),
  });
  if (!about) return { error: "Write the opening line and at least one paragraph. Put a blank line between paragraphs." };
  try { await saveSettings({ ...(await getSettings()), about }); } catch (e) { console.error("save about failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, "Changed the about us wording");
  refresh();
  return { ok: true, message: "Saved. The About page and the home page now use this." };
}

export async function saveMenuContent(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await owner();
  if ("error" in o) return o;
  if (!rateLimit(`menu:${o.name}`, 20, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  if (String(form.get("intent") || "") === "reset") {
    try { await saveSettings({ ...(await getSettings()), menu: null }); } catch (e) { console.error("reset menu failed", e); return { error: "Could not reset. Nothing changed." }; }
    await logChange(o.name, "Put the menu back to the original");
    refresh();
    return { ok: true, message: "Put the menu back to the original. Reload the page to see it." };
  }
  const n = Math.min(16, Math.max(0, Number(form.get("count")) || 0));
  const sections = [];
  for (let i = 0; i < n; i++) {
    const lineCount = Math.min(12, Math.max(0, Number(form.get(`lines${i}`)) || 0));
    const lines = [];
    for (let j = 0; j < lineCount; j++) {
      const prices = [
        { label: form.get(`a${i}_${j}`), price: form.get(`p${i}_${j}`) },
        { label: form.get(`b${i}_${j}`), price: form.get(`q${i}_${j}`) },
      ].filter((p) => String(p.price || "").trim());
      lines.push({ name: form.get(`n${i}_${j}`), note: form.get(`o${i}_${j}`), prices });
    }
    const title = String(form.get(`title${i}`) || "");
    sections.push({
      id: slug(String(form.get(`id${i}`) || title)) || `section-${i + 1}`,
      title,
      intro: form.get(`intro${i}`),
      after: form.get(`after${i}`),
      shelf: form.get(`shelf${i}`),
      orderable: form.get(`order${i}`) === "on",
      lines,
    });
  }
  const menu = cleanMenu({
    lunch: { on: form.get("lunchOn") === "on", price: form.get("lunchPrice"), what: form.get("lunchWhat") },
    sections,
  });
  if (!menu) return { error: "Each section needs a name and at least one dish with a price, like 6.95." };
  try { await saveSettings({ ...(await getSettings()), menu }); } catch (e) { console.error("save menu failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, "Changed the menu");
  refresh();
  return { ok: true, message: "Saved. The menu and the order form now use this." };
}

const KINDS = new Set<ShelfKind>(["products", "menu", "taps", "order", "words"]);

export async function saveShelves(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await owner();
  if ("error" in o) return o;
  if (!rateLimit(`shelves:${o.name}`, 20, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  if (String(form.get("intent") || "") === "reset") {
    try { await saveSettings({ ...(await getSettings()), shelves: null }); } catch (e) { console.error("reset shelves failed", e); return { error: "Could not reset. Nothing changed." }; }
    await logChange(o.name, "Put the shop sections back to the original");
    refresh();
    return { ok: true, message: "Put the sections back to deli, fridge, taps and takeaway. Reload the page to see them." };
  }
  const n = Math.min(12, Math.max(0, Number(form.get("count")) || 0));
  const drop = String(form.get("intent") || "").startsWith("delete:") ? String(form.get("intent")).slice(7) : "";
  const raw = [];
  for (let i = 0; i < n; i++) {
    const id = slug(String(form.get(`id${i}`) || ""));
    if (!id || id === drop) continue;
    const kind = String(form.get(`kind${i}`) || "");
    const categories = SHELF_CATEGORIES.filter((c) => form.get(`cat${i}-${c.id}`) === "on").map((c) => c.id);
    raw.push({ id, title: form.get(`title${i}`), intro: form.get(`intro${i}`), kind: KINDS.has(kind as ShelfKind) ? kind : "words", categories, visible: form.get(`vis${i}`) === "on", delivery: form.get(`del${i}`) === "on" });
  }
  if (String(form.get("intent") || "") === "add") {
    const title = oneLine(form.get("newTitle"), 60);
    const kind = String(form.get("newKind") || "words");
    if (title.length < 2) return { error: "Give the new section a name." };
    let id = slug(title) || "section";
    const used = new Set(raw.map((s) => s.id));
    let guard = 2;
    while (used.has(id)) id = `${slug(title)}-${guard++}`;
    raw.push({ id, title, intro: "", kind: KINDS.has(kind as ShelfKind) ? kind : "words", categories: kind === "products" ? ["beer"] : [], visible: true, delivery: true });
  }
  const shelves = cleanShelves(raw);
  if (!shelves) return { error: "Keep at least one section. Hide a section instead of deleting the last one." };
  try { await saveSettings({ ...(await getSettings()), shelves }); } catch (e) { console.error("save shelves failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, String(form.get("intent")) === "add" ? "Added a shop section" : drop ? "Removed a shop section" : "Changed the shop sections");
  refresh();
  return { ok: true, message: "Saved. The website sections update straight away." };
}

export async function saveOffer(_prev: FormState, form: FormData): Promise<FormState> {
  const o = await owner();
  if ("error" in o) return o;
  if (!rateLimit(`offer:${o.name}`, 20, 15 * 60_000).ok) return { error: "Too many changes at once. Please wait a few minutes." };
  if (String(form.get("intent") || "") === "reset") {
    try { await saveSettings({ ...(await getSettings()), offer: null }); } catch (e) { console.error("reset offer failed", e); return { error: "Could not reset. Nothing changed." }; }
    await logChange(o.name, "Put delivery back to the original");
    refresh();
    return { ok: true, message: "Put delivery back to the original." };
  }
  const money = (key: string) => { const t = String(form.get(key) || "").replace(/[£,\s]/g, ""); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : -1; };
  const minimum = money("minimum");
  const fee = money("fee");
  if (minimum === -1 || fee === -1) return { error: "Delivery charge and minimum must be prices, like 3.50, or left empty." };
  const offer = cleanOffer({ on: form.get("on") === "on", note: stripLinks(multiLine(form.get("note"), 400)), minimum, fee, window: oneLine(form.get("window"), 40), lastOrder: oneLine(form.get("lastOrder"), 40) });
  if (!offer) return { error: "Write a sentence about where you deliver, or switch delivery off." };
  if (offer.on && offer.note === DEFAULT_OFFER.note && !String(form.get("note") || "").trim()) return { error: "Write a sentence about where you deliver." };
  try { await saveSettings({ ...(await getSettings()), offer }); } catch (e) { console.error("save offer failed", e); return { error: "Could not save. Nothing changed." }; }
  await logChange(o.name, offer.on ? "Updated delivery" : "Switched delivery off");
  refresh();
  return { ok: true, message: offer.on ? "Saved. Customers can ask for delivery." : "Saved. Delivery is switched off. Collection still works." };
}
