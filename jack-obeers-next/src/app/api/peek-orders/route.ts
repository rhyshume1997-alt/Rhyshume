import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { admin } from "@/lib/hire-store";

/** TEMPORARY: reads the recent orders so the shop can be told what Shopify holds about collection. Locked by a one-time key. Removed straight after use. */
export const dynamic = "force-dynamic";
const OK = "706245724509c1ef73421af488ec2e27dce000263b947929471fba9a3bf71d5a";

export async function GET(req: Request) {
  const k = new URL(req.url).searchParams.get("k") || "";
  if (createHash("sha256").update(k).digest("hex") !== OK) return new NextResponse("Not found", { status: 404 });
  try {
    const d = await admin<{ orders: { nodes: unknown[] } }>(
      `query { orders(first: 40, reverse: true, sortKey: CREATED_AT) { nodes {
        name createdAt displayFinancialStatus displayFulfillmentStatus note tags email phone
        customAttributes { key value }
        customer { displayName phone email }
        shippingLine { title }
        shippingAddress { name phone city zip }
        fulfillmentOrders(first: 5) { nodes { status requestStatus deliveryMethod { methodType minDeliveryDateTime maxDeliveryDateTime } assignedLocation { name } } }
        lineItems(first: 10) { nodes { title quantity customAttributes { key value } } }
      } } }`, {});
    return NextResponse.json(d.orders.nodes, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: String((e as Error).message).slice(0, 300) }, { status: 502 });
  }
}
