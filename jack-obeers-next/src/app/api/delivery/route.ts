import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/antispam";
import { checkPostcode } from "@/lib/delivery-areas";
import { getDeliveryPostcodes, getZones } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

/** Does the shop's delivery list cover this postcode, and what does the shop charge there? A guide only: the shop's checkout has the final say. */
export async function GET(req: Request) {
  if (!rateLimit(`delivery:${clientIp(req.headers)}`, 30, 60_000).ok) return NextResponse.json({ status: "invalid" }, { status: 429 });
  const pc = new URL(req.url).searchParams.get("pc") || "";
  if (pc.length > 12) return NextResponse.json({ status: "invalid" });
  const zones = await getZones();
  if (zones.length) {
    // the zone with the most specific match wins (a whole postcode beats a sector, a sector beats a district)
    let best: { zone: (typeof zones)[number]; len: number } | null = null;
    for (const z of zones) {
      const r = checkPostcode(pc, z.postcodes);
      if (r.status === "invalid") return NextResponse.json({ status: "invalid" });
      if (r.status === "listed" && (!best || r.matched.replace(/\s/g, "").length > best.len)) best = { zone: z, len: r.matched.replace(/\s/g, "").length };
    }
    if (best) return NextResponse.json({ status: "listed", zone: best.zone.name, price: best.zone.price, freeOver: best.zone.freeOver }, { headers: { "cache-control": "no-store" } });
    return NextResponse.json({ status: "not-listed" }, { headers: { "cache-control": "no-store" } });
  }
  const r = checkPostcode(pc, await getDeliveryPostcodes());
  return NextResponse.json({ status: r.status }, { headers: { "cache-control": "no-store" } });
}
