import { getSettings } from "@/lib/settings-store";
import { readLogo } from "@/lib/logo-store";

export const dynamic = "force-dynamic";

/** Public by design: a sponsor logo is shown on the website. Only logos that a sponsor on the list points at are served, so guessing ids does nothing. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const path = `/api/sponsor-logo/${id}`;
  const listed = (await getSettings()).sponsors.some((s) => s.logo === path);
  const img = listed ? await readLogo(path).catch(() => null) : null;
  if (!img) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(img), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'", "Cache-Control": "public, max-age=300, s-maxage=3600" } });
}
