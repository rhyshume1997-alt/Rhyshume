import type { Tap } from "@/lib/settings-store";

const money = (n: number) => `£${n.toFixed(2)}`;
const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");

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
export function TapBeers({ taps, canOrder }: { taps: Tap[]; canOrder: boolean }) {
  if (taps.length === 0) return null;
  return (
    <section id="on-tap-beers" className="tap-beers" aria-labelledby="on-tap-beers-h">
      <h2 className="h3" id="on-tap-beers-h">On tap right now</h2>
      <p className="lede">These are on the taps at the shop. <a href="/on-tap">See the full On tap list</a>.{canOrder && <> <a href="/order-food#drinks">Order a bottle to collect</a>.</>}</p>
      <ul className="pg-grid">
        {taps.map((t) => (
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
            {t.desc && <p className="tap-desc">{t.desc}</p>}
            {t.takeaway && <p className="note-s">Takeaway bottle</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
