import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/antispam";
import { quote } from "@/lib/keezer-quote";

export const dynamic = "force-dynamic";

/** The keezer delivery band for a postcode (see src/lib/keezer-quote.ts). Read-only, rate limited. */
export async function GET(req: Request) {
  const limit = rateLimit(`kzquote:${clientIp(req.headers)}`, 30, 60_000);
  if (!limit.ok) return NextResponse.json({ ok: false, reason: "slow" }, { status: 429 });
  const pc = new URL(req.url).searchParams.get("pc") || "";
  return NextResponse.json(await quote(pc.slice(0, 10)));
}
