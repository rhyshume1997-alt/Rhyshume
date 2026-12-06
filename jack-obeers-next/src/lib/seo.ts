import type { Metadata } from "next";
import { NAME, abs, isIndexable } from "@/lib/site";

/**
 * Per-page search tags: a short unique title (the layout adds " | Jack O’Beers and Deli"), a unique description, the
 * canonical address, and the share card. Pages the shop does not want searched (owners, members, the old shelf pages)
 * pass noindex.
 */
/** Search results cut titles at about 70 characters, so the page title plus " | name" is kept within that. */
const TITLE_MAX = 70;
function fitTitle(t: string): string {
  const room = TITLE_MAX - ` | ${NAME}`.length;
  if (t.length <= room) return t;
  const parts = t.split(", ");
  while (parts.length > 1 && parts.join(", ").length > room) parts.pop();
  const kept = parts.join(", ");
  if (kept.length <= room) return kept;
  const dash = kept.slice(0, room).lastIndexOf(" - ");
  if (dash >= 20) return kept.slice(0, dash).trimEnd();
  const cut = kept.slice(0, room - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 20)).trimEnd()}…`;
}

export function pageMeta(o: { title: string; description: string; path: string; noindex?: boolean; absoluteTitle?: boolean }): Metadata {
  const title = o.absoluteTitle ? o.title : fitTitle(o.title);
  const full = o.absoluteTitle ? o.title : `${title} | ${NAME}`;
  return {
    title: o.absoluteTitle ? { absolute: o.title } : title,
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: { type: "website", locale: "en_GB", siteName: NAME, title: full, description: o.description, url: abs(o.path), images: [{ url: "/media/photos/shopfront-street-1200.webp", width: 1200, height: 675, alt: "Jack O'Beers & Deli from the street, with outdoor seating" }] },
    twitter: { card: "summary_large_image", title: full, description: o.description },
    ...(o.noindex || !isIndexable() ? { robots: { index: false, follow: o.noindex ? true : false } } : {}),
  };
}
