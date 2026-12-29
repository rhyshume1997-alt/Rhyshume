import { admin, hireBackend } from "@/lib/hire-store";
import { isTapKind, type TapKind } from "@/lib/tap-kind";
import { SPONSORS, type Sponsor } from "@/lib/sponsors";
import { applySpecial, cleanHours, cleanSpecial, DEFAULT_HOURS, type DayHours, type Special } from "@/lib/hours";
import { londonDate } from "@/lib/london";
import { DELIVERY_POSTCODES } from "@/lib/delivery-areas";
import tapsJson from "@/data/taps.json";
import type { Banner } from "@/lib/banner";
import { cleanKeezerSale, DEFAULT_KEEZER_SALE, type KeezerSale } from "@/lib/keezer-sale";
import { cleanAbout, cleanMenu, cleanOffer, cleanShelves, DEFAULT_ABOUT, DEFAULT_OFFER, defaultMenu, DEFAULT_SHELVES, type AboutCopy, type DeliveryOffer, type MenuContent, type Shelf } from "@/lib/site-content";

/**
 * Things the owners change on the owners screen instead of asking a developer: keezer prices and the sponsors list.
 * Server only.
 *
 * mock     In memory, resets on restart. For trying the screen.
 * shopify  One JSON value on the shop, in this app's own metafield namespace. Needs the same SHOPIFY_STORE_DOMAIN and
 *          SHOPIFY_ADMIN_TOKEN as the hire bookings, with write access to metafields. Free. NOT yet run against a real store.
 */
export type HirePrices = { pricePerDay: number | null; deposit: number | null; pricePerPint: number | null; deliveryFee: number | null; commissionNote: string | null };
export type Social = { label: string; url: string };
export type Contact = { email: string | null; phone: string | null; street: string | null; town: string | null; postcode: string | null; instagram: string | null; facebook: string | null; alertEmail: string | null; socials: Social[] };
export type Tap = { brewery: string; name: string; style: string; abv: number; p250: number | null; p500: number | null; p1000: number | null; desc: string; deliver: boolean; takeaway: boolean; /** Which range page it is also listed on. Older saved taps have none, and are sorted by their wording. */ kind?: TapKind };
/** A run of days the keezer cannot be hired (holiday, away). The note is private to the owners. */
export type Blocked = { from: string; to: string; note: string };
/** A delivery area with its own charge. The website shows the charge as a guide; the shop's checkout settings still decide what is actually charged. */
export type Zone = { name: string; postcodes: string[]; price: number | null; freeOver: number | null };
export type Settings = { hire: HirePrices; sponsors: Sponsor[]; contact: Contact; taps: Tap[] | null; hours: DayHours[] | null; delivery: string[] | null; banner: Banner | null; blocked: Blocked[]; special: Special[]; zones: Zone[]; log: LogEntry[]; about: AboutCopy | null; menu: MenuContent | null; shelves: Shelf[] | null; offer: DeliveryOffer | null; keezerSale: KeezerSale | null; kzSent: string[] };
export type LogEntry = { at: string; who: string; what: string };

const NS = "$app:jackobeers";
const KEY = "settings";

const defaults = (): Settings => ({ hire: { pricePerDay: null, deposit: null, pricePerPint: null, deliveryFee: null, commissionNote: null }, sponsors: SPONSORS.map((s) => ({ ...s })), contact: { email: null, phone: null, street: null, town: null, postcode: null, instagram: null, facebook: null, alertEmail: null, socials: [] }, taps: null, hours: null, delivery: null, banner: null, blocked: [], special: [], zones: [], log: [], about: null, menu: null, shelves: null, offer: null, keezerSale: null, kzSent: [] });

const g = globalThis as unknown as { __joSettings?: Settings };

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 10000 ? Math.round(v * 100) / 100 : null);
const text = (v: unknown, max: number): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

const price = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 500 ? Math.round(v * 100) / 100 : null);
export function cleanTaps(raw: unknown): Tap[] | null {
  if (!Array.isArray(raw)) return null;
  return (raw as Record<string, unknown>[]).flatMap((t) => {
    const name = text(t?.name, 80);
    if (!name) return [];
    const abv = typeof t.abv === "number" && Number.isFinite(t.abv) && t.abv >= 0 && t.abv <= 100 ? Math.round(t.abv * 10) / 10 : 0;
    return [{ brewery: text(t.brewery, 80) ?? "", name, style: text(t.style, 80) ?? "", abv, p250: price(t.p250), p500: price(t.p500), p1000: price(t.p1000), desc: text(t.desc, 300) ?? "", deliver: t.deliver !== false, takeaway: t.takeaway !== false, ...(isTapKind(t.kind) ? { kind: t.kind } : {}) }];
  }).slice(0, 60);
}

export function cleanSocials(raw: unknown): Social[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Record<string, unknown>[]).flatMap((x) => {
    const url = text(x?.url, 200);
    const label = text(x?.label, 30);
    return url && label && /^https:\/\/[^\s<>"']+$/.test(url) ? [{ label, url }] : [];
  }).slice(0, 8);
}

export function cleanDelivery(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  return (raw as unknown[]).flatMap((v) => { const t = typeof v === "string" ? v.trim().toUpperCase().replace(/\s+/g, " ").slice(0, 10) : ""; return /^[A-Z]{1,2}\d[A-Z\d]?( \d([A-Z]{2})?)?$|^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/.test(t) ? [t] : []; }).slice(0, 80);
}
export function cleanBanner(raw: unknown): Banner | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as { text?: unknown; on?: unknown; until?: unknown; saved?: unknown };
  const t = text(b.text, 160);
  const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  return t ? { text: t, on: b.on === true, until: day(b.until), saved: day(b.saved) } : null;
}
export function cleanBlocked(raw: unknown): Blocked[] {
  if (!Array.isArray(raw)) return [];
  const ok = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;
  return (raw as Record<string, unknown>[]).flatMap((b) => (ok(b?.from) && ok(b?.to) && b.to >= b.from ? [{ from: b.from, to: b.to, note: typeof b.note === "string" ? b.note.trim().slice(0, 80) : "" }] : [])).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 40);
}
export function cleanZones(raw: unknown): Zone[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Record<string, unknown>[]).flatMap((z) => {
    const name = text(z?.name, 40);
    const postcodes = cleanDelivery(z?.postcodes) ?? [];
    if (!name || !postcodes.length) return [];
    const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 500 ? Math.round(v * 100) / 100 : null);
    return [{ name, postcodes, price: money(z.price), freeOver: money(z.freeOver) }];
  }).slice(0, 6);
}
export function cleanLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Record<string, unknown>[]).flatMap((e) => (typeof e?.at === "string" && typeof e?.who === "string" && typeof e?.what === "string" ? [{ at: e.at.slice(0, 30), who: e.who.slice(0, 40), what: e.what.slice(0, 160) }] : [])).slice(0, 100);
}
export async function getBanner(): Promise<Banner | null> {
  return (await getSettings()).banner;
}
/** Adds one line to the change log (newest first, last 100 kept). Never throws: a log problem must not stop a change. */
export async function logChange(who: string, what: string): Promise<void> {
  try {
    const cur = await getSettings();
    await saveSettings({ ...cur, log: [{ at: new Date().toISOString(), who, what }, ...cur.log].slice(0, 100) });
  } catch (e) {
    console.error("log failed", e);
  }
}
/** The usual week, as the owners set it. For the owners form only. */
export async function getWeeklyHours(): Promise<DayHours[]> {
  return (await getSettings()).hours ?? DEFAULT_HOURS;
}
/** What the public sees: the usual week with any special day in the next 7 days swapped in. */
export async function getHours(): Promise<DayHours[]> {
  const s = await getSettings();
  return applySpecial(s.hours ?? DEFAULT_HOURS, s.special, londonDate());
}
/** Blocked ranges that have not finished yet. */
export async function getBlocked(): Promise<Blocked[]> {
  const today = londonDate();
  return (await getSettings()).blocked.filter((b) => b.to >= today);
}
/** Special days that have not passed yet. */
export async function getSpecial(): Promise<Special[]> {
  const today = londonDate();
  return (await getSettings()).special.filter((x) => x.date >= today);
}
export async function getZones(): Promise<Zone[]> {
  return (await getSettings()).zones;
}
/** Every postcode area the shop delivers to: the areas in the priced zones if there are any, otherwise the plain list. */
export async function getDeliveryPostcodes(): Promise<string[]> {
  const s = await getSettings();
  if (s.zones.length) return [...new Set(s.zones.flatMap((z) => z.postcodes))];
  return s.delivery ?? DELIVERY_POSTCODES;
}

/** The tap list: the owners' own list once they have saved one, otherwise the supplied tap guide. */
export async function getTaps(): Promise<Tap[]> {
  const t = (await getSettings()).taps;
  return t ?? (tapsJson as { brewery: string; name: string; style: string; abv: number; p250: number | null; p500: number | null; desc: string }[]).map((x) => ({ ...x, p1000: null, deliver: true, takeaway: true }));
}

/** About us wording. The original welcome until the owners save their own. */
export async function getAbout(): Promise<AboutCopy> {
  return (await getSettings()).about ?? DEFAULT_ABOUT;
}
/** The food menu, including the lunch deal. The printed menu until the owners save their own. */
export async function getMenuContent(): Promise<MenuContent> {
  return (await getSettings()).menu ?? defaultMenu();
}
/** Shop sections (deli, fridge, taps, takeaway, and any they add). The original four until they save their own. */
export async function getShelves(): Promise<Shelf[]> {
  return (await getSettings()).shelves ?? DEFAULT_SHELVES.map((s) => ({ ...s, categories: [...s.categories] }));
}
/** The keezer-for-sale details (Owners > Keezer sales), or Michael's starting details until the owners save their own. */
export async function getKeezerSale(): Promise<KeezerSale> {
  return (await getSettings()).keezerSale ?? { ...DEFAULT_KEEZER_SALE };
}
/** Whether delivery is offered, and the charge, minimum and hours shown to customers. */
export async function getOffer(): Promise<DeliveryOffer> {
  return (await getSettings()).offer ?? { ...DEFAULT_OFFER };
}

/** Accepts anything that came out of storage and returns only well-formed settings. */
export function clean(raw: unknown): Settings {
  const d = defaults();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as { kzSent?: unknown; keezerSale?: unknown; about?: unknown; menu?: unknown; shelves?: unknown; offer?: unknown; banner?: unknown; blocked?: unknown; special?: unknown; zones?: unknown; log?: unknown; hours?: unknown; delivery?: unknown; taps?: unknown; hire?: Partial<Record<keyof HirePrices, unknown>>; sponsors?: unknown; contact?: Partial<Record<keyof Contact, unknown>> };
  const c = r.contact || {};
  const mail = (v: unknown) => { const t = text(v, 120); return t && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(t) ? t : null; };
  const link = (v: unknown) => { const t = text(v, 200); return t && /^https:\/\//.test(t) ? t : null; };
  const h = r.hire || {};
  const sponsors = Array.isArray(r.sponsors)
    ? (r.sponsors as Record<string, unknown>[]).flatMap((s) => {
        const name = text(s?.name, 80);
        if (!name) return [];
        const url = text(s.url, 200);
        const logo = text(s.logo, 80);
        return [{ name, note: text(s.note, 140), url: url && /^https:\/\//.test(url) ? url : undefined, logo: logo && /^\/api\/sponsor-logo\/[a-f0-9]{16}$/.test(logo) ? logo : undefined }];
      }).slice(0, 30)
    : d.sponsors;
  return { hire: { pricePerDay: num(h.pricePerDay), deposit: num(h.deposit), pricePerPint: num(h.pricePerPint), deliveryFee: num(h.deliveryFee), commissionNote: text(h.commissionNote, 300) ?? null }, sponsors, contact: { email: mail(c.email), phone: text(c.phone, 20) && /^[0-9 +()]{6,20}$/.test(text(c.phone, 20) as string) ? (text(c.phone, 20) as string) : null, street: text(c.street, 80) ?? null, town: text(c.town, 60) ?? null, postcode: text(c.postcode, 10) && /^[A-Za-z0-9 ]{3,10}$/.test(text(c.postcode, 10) as string) ? (text(c.postcode, 10) as string).toUpperCase() : null, instagram: link(c.instagram), facebook: link(c.facebook), alertEmail: mail(c.alertEmail), socials: cleanSocials(c.socials) }, taps: cleanTaps(r.taps), hours: cleanHours(r.hours), delivery: cleanDelivery(r.delivery), banner: cleanBanner(r.banner), blocked: cleanBlocked(r.blocked), special: cleanSpecial(r.special), zones: cleanZones(r.zones), log: cleanLog(r.log), about: cleanAbout(r.about), menu: cleanMenu(r.menu), shelves: cleanShelves(r.shelves), offer: cleanOffer(r.offer), keezerSale: cleanKeezerSale(r.keezerSale), kzSent: Array.isArray(r.kzSent) ? (r.kzSent as unknown[]).filter((x): x is string => typeof x === "string" && x.length < 120).slice(-500) : [] };
}

const TTL = 60_000;
/** True when the last read from Shopify failed. A save right after would write defaults over the owners' real settings, so it is refused. */
const readState = globalThis as unknown as { __joSettingsReadFailed?: boolean };
const cache = globalThis as unknown as { __joSettingsCache?: { at: number; value: Settings } };

/** Read once a minute at most, so busy pages and the public hours and delivery lookups do not each call Shopify. */
export async function getSettings(): Promise<Settings> {
  const hit = cache.__joSettingsCache;
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = await readSettings();
  if (hireBackend() === "shopify" && !readState.__joSettingsReadFailed) cache.__joSettingsCache = { at: Date.now(), value };
  return value;
}

async function readSettings(): Promise<Settings> {
  if (hireBackend() === "shopify") {
    try {
      const d = await admin<{ shop: { metafield: { value: string } | null } }>(`query($ns: String!, $k: String!) { shop { metafield(namespace: $ns, key: $k) { value } } }`, { ns: NS, k: KEY });
      const v = d.shop.metafield?.value;
      readState.__joSettingsReadFailed = false;
      return v ? clean(JSON.parse(v)) : defaults();
    } catch (e) {
      console.error("settings read failed", e);
      readState.__joSettingsReadFailed = true;
      return defaults();
    }
  }
  return (g.__joSettings ||= defaults());
}

export async function saveSettings(next: Settings): Promise<void> {
  if (hireBackend() === "shopify" && readState.__joSettingsReadFailed) throw new Error("Could not read the current settings, so nothing was saved");
  const s = clean(next);
  cache.__joSettingsCache = undefined;
  if (hireBackend() === "shopify") {
    const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
    const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
      `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
      { m: [{ ownerId: shop.shop.id, namespace: NS, key: KEY, type: "json", value: JSON.stringify(s) }] },
    );
    if (r.metafieldsSet.userErrors.length) throw new Error("Shopify would not save the settings");
    cache.__joSettingsCache = undefined;
    return;
  }
  g.__joSettings = s;
}

/** The contact details and links shown on the site, with the built-in ones used until the owners change them. */
export async function getContact(): Promise<{ email: string; phone: string; street: string; town: string; postcode: string; instagram: string; facebook: string; alertEmail: string | null; socials: Social[] }> {
  const { SHOP, LINKS } = await import("@/lib/brand");
  const { ADDRESS } = await import("@/lib/site");
  const c = (await getSettings()).contact;
  return { email: c.email || SHOP.email, phone: c.phone || SHOP.phone, street: c.street || ADDRESS.street, town: c.town || ADDRESS.town, postcode: c.postcode || ADDRESS.postcode, instagram: c.instagram || LINKS.instagram, facebook: c.facebook || LINKS.facebook, alertEmail: c.alertEmail, socials: c.socials };
}
