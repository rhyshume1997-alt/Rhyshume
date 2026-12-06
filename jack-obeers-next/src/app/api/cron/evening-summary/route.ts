import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runEvening } from "@/lib/automations";

/** The evening food order summary. Vercel calls this once an evening (see vercel.json) with CRON_SECRET; anyone else gets a 401. */
export const dynamic = "force-dynamic";

function allowed(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(req.headers.get("authorization") || "");
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!allowed(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const r = await runEvening().catch((e) => { console.error("evening summary failed", e); return { sent: false, orders: 0 }; });
  console.log("[cron] evening summary", r);
  return NextResponse.json({ ok: true, ...r });
}
