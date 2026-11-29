import { admin } from "@/lib/hire-store";
import { checkPostcode, normalisePostcode } from "@/lib/delivery-areas";

/**
 * Where the shop's customers live, worked out from the address on each Shopify customer. Server only (needs read_customers).
 * Only counts leave this file: no names, emails or street addresses are returned, so the report is safe to show on /owners.
 */
export type Bucket = { label: string; customers: number; orders: number };
export type CustomerReport = {
  total: number;
  withAddress: number;
  subscribed: number;
  inDeliveryArea: number;
  districts: Bucket[]; // e.g. G62
  sectors: Bucket[]; // e.g. G62 6
  towns: Bucket[]; // e.g. Milngavie
  truncated: boolean;
};

type Node = { numberOfOrders: string | number; defaultAddress: { zip: string | null; city: string | null } | null; emailMarketingConsent: { marketingState: string } | null };

const top = (m: Map<string, Bucket>, n: number): Bucket[] => [...m.values()].sort((a, b) => b.customers - a.customers || b.orders - a.orders || a.label.localeCompare(b.label)).slice(0, n);
const add = (m: Map<string, Bucket>, label: string, orders: number): void => {
  const b = m.get(label) || { label, customers: 0, orders: 0 };
  b.customers += 1;
  b.orders += orders;
  m.set(label, b);
};
const title = (s: string): string => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export async function customerReport(): Promise<CustomerReport> {
  const districts = new Map<string, Bucket>();
  const sectors = new Map<string, Bucket>();
  const towns = new Map<string, Bucket>();
  let total = 0, withAddress = 0, subscribed = 0, inArea = 0;
  let after: string | null = null;
  let truncated = false;
  for (let page = 0; page < 20; page++) {
    const d: { customers: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Node[] } } = await admin(
      `query($after: String) { customers(first: 250, after: $after) { pageInfo { hasNextPage endCursor } nodes { numberOfOrders defaultAddress { zip city } emailMarketingConsent { marketingState } } } }`,
      { after },
    );
    for (const c of d.customers.nodes) {
      total++;
      const orders = Number(c.numberOfOrders) || 0;
      if (c.emailMarketingConsent?.marketingState === "SUBSCRIBED") subscribed++;
      const pc = c.defaultAddress?.zip ? normalisePostcode(c.defaultAddress.zip) : null;
      const city = c.defaultAddress?.city?.trim();
      if (city) add(towns, title(city), orders);
      if (pc) {
        withAddress++;
        add(districts, pc.split(" ")[0], orders);
        add(sectors, pc.slice(0, pc.length - 2).trim(), orders);
        if (checkPostcode(pc).status === "listed") inArea++;
      }
    }
    if (!d.customers.pageInfo.hasNextPage) break;
    after = d.customers.pageInfo.endCursor;
    if (page === 19) truncated = true;
  }
  return { total, withAddress, subscribed, inDeliveryArea: inArea, districts: top(districts, 12), sectors: top(sectors, 15), towns: top(towns, 12), truncated };
}
