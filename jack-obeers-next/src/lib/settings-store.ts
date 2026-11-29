import { admin, hireBackend } from "@/lib/hire-store";
import { SPONSORS, type Sponsor } from "@/lib/sponsors";

/**
 * Things the owners change on the owners screen instead of asking a developer: keezer prices and the sponsors list.
 * Server only.
 *
 * mock     In memory, resets on restart. For trying the screen.
 * shopify  One JSON value on the shop, in this app's own metafield namespace. Needs the same SHOPIFY_STORE_DOMAIN and
 *          SHOPIFY_ADMIN_TOKEN as the hire bookings, with write access to metafields. Free. NOT yet run against a real store.
 */
export type HirePrices = { pricePerDay: number | null; deposit: number | null; pricePerPint: number | null; deliveryFee: number | null; commissionNote: string | null };
export type Settings = { hire: HirePrices; sponsors: Sponsor[] };

const NS = "$app:jackobeers";
const KEY = "settings";

const defaults = (): Settings => ({ hire: { pricePerDay: null, deposit: null, pricePerPint: null, deliveryFee: null, commissionNote: null }, sponsors: SPONSORS.map((s) => ({ ...s })) });

const g = globalThis as unknown as { __joSettings?: Settings };

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 10000 ? Math.round(v * 100) / 100 : null);
const text = (v: unknown, max: number): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

/** Accepts anything that came out of storage and returns only well-formed settings. */
export function clean(raw: unknown): Settings {
  const d = defaults();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as { hire?: Partial<Record<keyof HirePrices, unknown>>; sponsors?: unknown };
  const h = r.hire || {};
  const sponsors = Array.isArray(r.sponsors)
    ? (r.sponsors as Record<string, unknown>[]).flatMap((s) => {
        const name = text(s?.name, 80);
        if (!name) return [];
        const url = text(s.url, 200);
        return [{ name, note: text(s.note, 140), url: url && /^https:\/\//.test(url) ? url : undefined }];
      }).slice(0, 30)
    : d.sponsors;
  return { hire: { pricePerDay: num(h.pricePerDay), deposit: num(h.deposit), pricePerPint: num(h.pricePerPint), deliveryFee: num(h.deliveryFee), commissionNote: text(h.commissionNote, 300) ?? null }, sponsors };
}

export async function getSettings(): Promise<Settings> {
  if (hireBackend() === "shopify") {
    try {
      const d = await admin<{ shop: { metafield: { value: string } | null } }>(`query($ns: String!, $k: String!) { shop { metafield(namespace: $ns, key: $k) { value } } }`, { ns: NS, k: KEY });
      const v = d.shop.metafield?.value;
      return v ? clean(JSON.parse(v)) : defaults();
    } catch (e) {
      console.error("settings read failed", e);
      return defaults();
    }
  }
  return (g.__joSettings ||= defaults());
}

export async function saveSettings(next: Settings): Promise<void> {
  const s = clean(next);
  if (hireBackend() === "shopify") {
    const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
    const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
      `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
      { m: [{ ownerId: shop.shop.id, namespace: NS, key: KEY, type: "json", value: JSON.stringify(s) }] },
    );
    if (r.metafieldsSet.userErrors.length) throw new Error("Shopify would not save the settings");
    return;
  }
  g.__joSettings = s;
}
