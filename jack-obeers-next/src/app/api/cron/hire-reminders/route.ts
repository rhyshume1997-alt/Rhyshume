import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { addDays, londonDate } from "@/lib/london";
import { listBookings, updateBooking } from "@/lib/hire-store";
import { hireReminder } from "@/lib/emails";
import { mailReady } from "@/lib/notify";
import { runExtras, runMorning } from "@/lib/automations";

/**
 * The daily reminder job. Vercel calls this once a morning (see vercel.json) and sends CRON_SECRET as a bearer token.
 * Anyone else gets a 401, so the web cannot trigger it. For every CONFIRMED booking that starts tomorrow (shop time) and has not had a
 * reminder yet, it emails the customer and marks the booking so the reminder can never go twice.
 * Vercel only runs cron jobs on the live (production) site, never on previews.
 */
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
  if (!mailReady()) return NextResponse.json({ ok: true, sent: 0, note: "email is off" });
  const tomorrow = addDays(londonDate(), 1);
  let sent = 0, failed = 0;
  for (const b of await listBookings()) {
    if (b.status !== "confirmed" || b.start !== tomorrow || b.reminded || !b.email) continue;
    if (await hireReminder(b)) {
      try { await updateBooking(b.id, { reminded: true }); sent++; } catch (e) { console.error("reminder mark failed", e); failed++; }
    } else failed++;
  }
  console.log(`[cron] hire reminders for ${tomorrow}: sent ${sent}, failed ${failed}`);
  const more = await runMorning().catch((e) => { console.error("morning automations failed", e); return null; });
  console.log("[cron] morning automations", more);
  const extras = await runExtras().catch((e) => { console.error("extra automations failed", e); return null; });
  console.log("[cron] extra automations", extras);
  return NextResponse.json({ ok: true, date: tomorrow, sent, failed, more });
}
