import { NextResponse, type NextRequest } from "next/server";

/**
 * Holding page. With SITE_OFFLINE=true every request gets a plain "back soon" page (HTTP 503, not indexed) and nothing can be ordered.
 * Remove the variable (or set it to anything else) and redeploy to bring the site back.
 */
/** Only the public addresses show the holding page. The private deployment links (behind Vercel login) keep working so changes can be checked. */
const PUBLIC_HOSTS = new Set(["jackobeers.com", "www.jackobeers.com", "jack-obeers.vercel.app"]);

export function proxy(req: NextRequest) {
  if (process.env.SITE_OFFLINE !== "true") return NextResponse.next();
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  if (!PUBLIC_HOSTS.has(host)) return NextResponse.next();
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Jack O’Beers and Deli, back soon</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#2a150d;color:#f4e9cd;font:1.1rem/1.5 Georgia,serif;text-align:center;padding:1.5rem}h1{font-size:2rem;margin:0 0 .6rem}p{margin:.3rem 0}a{color:#dcbc78}</style></head><body><main><h1>Jack O’Beers and Deli</h1><p>The website is being updated and will be back soon.</p><p>The shop is open as normal at 13 Station Road, Milngavie.</p><p>Call us on <a href="tel:07405480950">07405 480950</a>.</p></main></body></html>`;
  return new NextResponse(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "retry-after": "86400", "x-robots-tag": "noindex", "cache-control": "no-store" } });
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
