import { admin, hireBackend } from "@/lib/hire-store";

/**
 * Passwords the owners choose for themselves. Server only. Only scrypt hashes are kept, never a password.
 * A hash saved here beats the starter one in OWNER_USERS, so an owner changing their password needs no developer.
 * Kept as one JSON metafield on the shop (app-owned, free) when the Shopify route is on, in memory otherwise.
 * NOT yet run against a real store.
 */
export type Stored = Record<string, { salt: string; hash: string }>;

const NS = "$app:jackobeers";
const KEY = "owners";
const g = globalThis as unknown as { __joOwners?: Stored };

function tidy(raw: unknown): Stored {
  const out: Stored = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, { salt?: unknown; hash?: unknown }>)) {
      if (typeof v?.salt === "string" && typeof v?.hash === "string" && /^[0-9a-f]+$/.test(v.salt) && /^[0-9a-f]+$/.test(v.hash)) out[k.toLowerCase()] = { salt: v.salt, hash: v.hash };
    }
  }
  return out;
}

export async function storedHashes(): Promise<Stored> {
  if (hireBackend() === "shopify") {
    try {
      const d = await admin<{ shop: { metafield: { value: string } | null } }>(`query($ns: String!, $k: String!) { shop { metafield(namespace: $ns, key: $k) { value } } }`, { ns: NS, k: KEY });
      return d.shop.metafield?.value ? tidy(JSON.parse(d.shop.metafield.value)) : {};
    } catch (e) {
      console.error("owner hashes read failed", e);
      return {};
    }
  }
  return (g.__joOwners ||= {});
}

export async function saveHash(name: string, h: { salt: string; hash: string }): Promise<void> {
  const next = { ...(await storedHashes()), [name.toLowerCase()]: h };
  if (hireBackend() === "shopify") {
    const shop = await admin<{ shop: { id: string } }>(`{ shop { id } }`, {});
    const r = await admin<{ metafieldsSet: { userErrors: { message: string }[] } }>(
      `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { message } } }`,
      { m: [{ ownerId: shop.shop.id, namespace: NS, key: KEY, type: "json", value: JSON.stringify(next) }] },
    );
    if (r.metafieldsSet.userErrors.length) throw new Error("Shopify would not save the password");
    return;
  }
  g.__joOwners = next;
}
