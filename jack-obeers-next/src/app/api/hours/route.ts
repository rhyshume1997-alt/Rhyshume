import { NextResponse } from "next/server";
import { getHours } from "@/lib/settings-store";

export const dynamic = "force-dynamic";

/** The opening hours, for the "open now" pill in the browser. Public information. */
export async function GET() {
  return NextResponse.json(await getHours(), { headers: { "cache-control": "public, max-age=60" } });
}
