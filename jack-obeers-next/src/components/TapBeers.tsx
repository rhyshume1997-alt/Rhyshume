import type { Tap } from "@/lib/settings-store";
import { profileFor, type Category } from "@/lib/catalogue";

const money = (n: number) => `£${n.toFixed(2)}`;
const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");

/**
 * Which range a tap belongs to. The tap list has no category of its own, so it is read from the words in the name and style: a cider or
 * perry goes to Ciders, a wine (or a named wine grape or sparkling wine) to Wines, and everything else is a beer.
 */
export function tapKind(t: Pick<Tap, "name" | "style">): "beer" | "cider" | "wine" {
  const s = `${t.style} ${t.name}`.toLowerCase();
  if (/\b(cider|perry)\b/.test(s)) return "cider";
  if (/\b(wine|prosecco|frizzante|cava|champagne|rosé|rose|merlot|malbec|pinot|sauvignon|chardonnay|shiraz|rioja|riesling|spritz)\b/.test(s)) return "wine";
  return "beer";
}

/** A tap whose name already appears in a beer the shop sells in Shopify is the same beer, so it is not listed twice. */
export function tapsNotInShop(taps: Tap[], shopTitles: string[]): Tap[] {
  const titles = shopTitles.map(norm);
  return taps.filter((t) => {
    const n = norm(t.name);
    return n.length < 4 || !titles.some((x) => x.includes(n));
  });
}

/**
 * Every beer on the tap list, shown on the Beers page as well as On tap. The list is the owners' tap list, so a tap added, changed or
 * deleted there shows here too, with nothing to keep in step by hand. These cards are information only: a draught beer is bought as a
 * bottle from the order page, so there is no Add button on them.
 */
const HEADING = { beer: "Beer on tap right now", cider: "Cider on tap right now", wine: "Wine on tap right now" } as const;

export function TapBeers({ taps, canOrder, category = "beer" }: { taps: Tap[]; canOrder: boolean; category?: "beer" | "cider" | "wine" }) {
  if (taps.length === 0) return null;
  return (
    <section id={`on-tap-${category}s`} className="tap-beers" aria-labelledby={`on-tap-${category}-h`}>
      <h2 className="h3" id={`on-tap-${category}-h`}>{HEADING[category]}</h2>
      <p className="lede">These are on the taps at the shop. <a href="/on-tap">See the full On tap list</a>.{canOrder && <> <a href="/order-food#drinks">Order a bottle to collect</a>.</>}</p>
      <ul className="pg-grid">
        {taps.map((t) => {
          // The same flavour profile the shop's own products use, only where the site already has one for this drink. Nothing is made up.
          const profile = profileFor(`${t.brewery} ${t.name}`, category as Category);
          const flavours = profile?.flavour ?? [];
          const text = t.desc || profile?.blurb || "";
          return (
          <li key={t.name} className="pg-card tap-card">
            <h3 className="pg-name">{t.name}</h3>
            <dl className="pg-facts">
              {t.brewery && <div><dt>Brewery</dt><dd className="pg-brew">{t.brewery}</dd></div>}
              <div><dt>ABV</dt><dd>{t.abv}%</dd></div>
              {t.style && <div><dt>Style</dt><dd>{t.style}</dd></div>}
              {t.p250 !== null && <div><dt>250ml</dt><dd>{money(t.p250)}</dd></div>}
              {t.p500 !== null && <div><dt>500ml</dt><dd>{money(t.p500)}</dd></div>}
              {t.p1000 !== null && <div><dt>1 litre</dt><dd>{money(t.p1000)}</dd></div>}
            </dl>
            {text && <p className="tap-desc">{text}</p>}
            {flavours.length > 0 && <ul className="pg-flav" aria-label={`Flavours of ${t.name}`}>{flavours.map((f) => <li key={f}>{f}</li>)}</ul>}
            {t.takeaway && <p className="note-s">Takeaway bottle</p>}
          </li>
          );
        })}
      </ul>
    </section>
  );
}
