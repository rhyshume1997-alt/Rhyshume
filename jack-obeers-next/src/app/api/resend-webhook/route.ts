import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { unsubscribe } from "@/lib/newsletter-store";

/**
 * Resend tells the site when an email bounced or someone marked it as spam. Those addresses are taken off the newsletter list,
 * which protects the shop's sending reputation. Resend signs every call (Svix style); calls without a valid signature get a 401.
 * Needs RESEND_WEBHOOK_SECRET, the "whsec_..." signing secret shown when the webhook is created in the Resend dashboard.
 */
export const dynamic = "force-dynamic";

function valid(req: Request, body: string): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const id = req.headers.get("svix-id"), ts = req.headers.get("svix-timestamp"), sigs = req.headers.get("svix-signature");
  if (!secret || !id || !ts || !sigs) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const want = createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest();
  return sigs.split(" ").some((part) => {
    const got = Buffer.from(part.split(",")[1] || "", "base64");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

export async function POST(req: Request) {
  const body = await req.text();
  if (!valid(req, body)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const ev = JSON.parse(body) as { type?: string; data?: { to?: string[] } };
    if (ev.type === "email.bounced" || ev.type === "email.complained") {
      for (const to of ev.data?.to || []) {
        if (typeof to === "string" && to.includes("@")) await unsubscribe(to).catch((e) => console.error("unsubscribe failed", e));
      }
    }
  } catch (e) {
    console.error("resend webhook parse failed", e);
  }
  return NextResponse.json({ ok: true });
}
