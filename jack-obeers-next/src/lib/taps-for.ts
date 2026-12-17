import { profileFor } from "@/lib/catalogue";
import { getTaps } from "@/lib/settings-store";
import { tapKind } from "@/lib/tap-kind";
import { tapsNotInShop, type TapCard } from "@/components/TapBeers";

/**
 * The taps that belong on a range page (beer, cider or wine) and are not already one of the shop's own products there, each with the
 * flavour profile the site already has for it (nothing is made up). Server only.
 */
export async function tapsFor(range: "beer" | "cider" | "wine", shopTitles: string[]): Promise<TapCard[]> {
  const all = await getTaps().catch(() => []);
  return tapsNotInShop(all.filter((t) => tapKind(t) === range), shopTitles).map((t) => {
    const profile = profileFor(`${t.brewery} ${t.name}`, range);
    return { ...t, flavours: profile?.flavour ?? [], blurb: profile?.blurb ?? "" };
  });
}
