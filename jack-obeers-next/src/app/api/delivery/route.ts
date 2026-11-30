import { NextResponse } from "next/server";
import { checkPostcode } from "@/lib/delivery-areas";
import { getDeliveryPostcodes } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

/** Does the shop's delivery list cover this postcode? A guide only: the shop's checkout has the final say. */
export async function GET(req: Request) {
  const pc = new URL(req.url).searchParams.get("pc") || "";
  if (pc.length > 12) return NextResponse.json({ status: "invalid" });
  const r = checkPostcode(pc, await getDeliveryPostcodes());
  return NextResponse.json({ status: r.status }, { headers: { "cache-control": "no-store" } });
}
