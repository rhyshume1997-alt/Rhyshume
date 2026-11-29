import { NextResponse } from "next/server";
import { unsubscribe, validUnsubscribe } from "@/lib/newsletter-store";

const page = (msg: string, form = "") => new NextResponse(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Newsletter</title><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1>Jack O&rsquo;Beers newsletter</h1><p>${msg}</p>${form}`,
  { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
);

export async function GET(req: Request) {
  const u = new URL(req.url);
  const e = u.searchParams.get("e") || "", t = u.searchParams.get("t") || "";
  if (!validUnsubscribe(e, t)) return page("That link is not valid. Reply to any of our emails and we will take you off.");
  return page("Press the button to stop getting our emails.", `<form method="post"><input type="hidden" name="e" value="${e.replace(/[&<>"]/g, "")}"><input type="hidden" name="t" value="${t}"><button style="font-size:1rem;padding:.7rem 1.2rem">Unsubscribe</button></form>`);
}

export async function POST(req: Request) {
  const f = await req.formData();
  const e = String(f.get("e") || ""), t = String(f.get("t") || "");
  if (!validUnsubscribe(e, t)) return page("That link is not valid.");
  try { await unsubscribe(e); } catch (err) { console.error("unsubscribe failed", err); return page("Something went wrong. Please try again in a minute."); }
  return page("Done. You are off the list.");
}
