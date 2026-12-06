import { SITE_URL, isIndexable } from "@/lib/site";

/**
 * Tells Bing (and other IndexNow search engines) that pages have changed, so new events show up in search in minutes
 * rather than days. The key is public by design: it is also served at /<key>.txt so the engines can check it is ours.
 * Best effort only. It never throws, and it does nothing on previews or local runs.
 */
export const INDEXNOW_KEY = "8c2a6c1d6881d19bd4b0215ebfb1dfcf";

export async function pingIndexNow(paths: string[]): Promise<void> {
  if (!isIndexable() || !paths.length) return;
  try {
    await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE_URL).host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: paths.map((p) => SITE_URL + p) }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
  } catch (e) {
    console.error("indexnow ping failed", e);
  }
}
