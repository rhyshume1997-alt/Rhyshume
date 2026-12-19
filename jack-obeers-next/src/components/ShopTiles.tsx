"use client";

import { useEffect, useRef, useState } from "react";
import { KegBlurb } from "@/components/KegBlurb";
import { ShelfArt } from "@/components/ShelfArt";
import { ProductGrid } from "@/components/ProductGrid";
import { TapBeers, type TapCard } from "@/components/TapBeers";
import { chipsFromText } from "@/lib/find-chips";
import type { Card } from "@/lib/cards";

/** Remember which half of the item the pointer is on, so the glass can lean toward it and Jack can push from the other side. */
const trackSide = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.dataset.side = e.clientX < r.left + r.width / 2 ? "l" : "r";
};

type Range = { cards: Card[]; chips: string[]; /** Beers, ciders or wines on the tap list that are not in the shop's own products. They count towards the total and are listed under the range. */ tapList?: TapCard[] };
type Key = "beer" | "cider" | "wine";

const DRINKS: { key: Key; title: string; unit: string; blurb: string; href: string }[] = [
  { key: "beer", title: "Beer", unit: "beers", blurb: "Every beer on one screen", href: "/beers" },
  { key: "cider", title: "Hard Cider", unit: "ciders", blurb: "Dry through to fruity", href: "/ciders" },
  { key: "wine", title: "Wine", unit: "wines", blurb: "Red, white and fizz", href: "/wines" },
];

/**
 * Beer, Cider and Wine open their range in a panel under the tile row, on the same page. Event Tickets and
 * Subscription Services are links. The pages /beers, /ciders and /wines still work as direct links.
 */
export function ShopTiles({ ranges, events, subs, vouchers = 0, checkoutOn, fancy = false }: { ranges: Record<Key, Range>; events: number; subs: number; vouchers?: number; checkoutOn: boolean; fancy?: boolean }) {
  const [open, setOpen] = useState<Key | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState(false);
  const choose = (k: Key) => setOpen(open === k ? null : k);
  // When the shelf comes into view the beer bottle tips over the glass once and Jack reacts. It is one short gesture, it
  // never blocks a click, hover and focus still do the same thing, and with reduced motion it does not run.
  useEffect(() => {
    const el = bar.current;
    if (!fancy || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { setDemo(true); t = window.setTimeout(() => setDemo(false), 3400); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, [fancy]);
  // The range appears and scrolls into view straight away: no waiting for the pour. The pour is a separate element.
  useEffect(() => {
    if (!open) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [open]);
  const count = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n === 1 ? one : many}` : "");
  const cur = DRINKS.find((d) => d.key === open) || null;
  return (
    <section className="tiles-sec cream" id="shelf" aria-labelledby="tl-h">
      <div className="wrap">
        {fancy && <i className="bh-line" aria-hidden="true" />}
        <p className="mono">Shop</p>
        <h2 className="h2" id="tl-h">What&rsquo;s your tipple?</h2>
        <p className="shelf-hint">Tap beer, cider or wine and have a look at what we have.</p>
        <div className="bar" ref={bar}><ul className="shelf-row">
          {DRINKS.map((d) => {
            const n = ranges[d.key].cards.length + (ranges[d.key].tapList?.length ?? 0);
            return (
              <li key={d.key}>
                <button type="button" className={"sh-item" + (demo && d.key === "beer" ? " is-demo" : "")} data-kind={d.key} aria-expanded={open === d.key} aria-controls="range-panel" onPointerMove={trackSide} onPointerEnter={trackSide} onClick={() => choose(d.key)}>
                  <ShelfArt kind={d.key} />
                  <span className="sh-label"><b>{d.title}</b><span className="tile-n">{count(n, d.unit.replace(/s$/, ""), d.unit)}</span></span>
                </button>
              </li>
            );
          })}
          <li>
            <a className="sh-item" data-kind="events" href="/events"><ShelfArt kind="events" /><span className="sh-label"><b>Event Tickets</b><span className="tile-n">{count(events, "event", "events")}</span></span></a>
          </li>
          <li>
            <a className="sh-item" data-kind="subs" href="/draught-club"><ShelfArt kind="subs" /><span className="sh-label"><b>Subscription Services</b><span className="tile-n">{count(subs, "plan", "plans")}</span></span></a>
          </li>
          {vouchers > 0 && (
            <li>
              <a className="sh-item" data-kind="vouchers" href="/gift-vouchers"><ShelfArt kind="vouchers" /><span className="sh-label"><b>Gift Vouchers</b><span className="tile-n">{count(vouchers, "amount", "amounts")}</span></span></a>
            </li>
          )}
        </ul></div>
        <div ref={panel} id="range-panel" className="range-panel" role="region" aria-label={cur ? `${cur.title} range` : "Range"} hidden={!cur}>
          {cur && (
            <>
              <div className="range-head">
                <h3 className="h3">{cur.title}</h3>
                <a className="range-all" href={cur.href}>Open as its own page</a>
                <button type="button" className="range-close" onClick={() => setOpen(null)}>Close</button>
              </div>
              <ProductGrid
                key={cur.key}
                cards={ranges[cur.key].cards}
                chips={ranges[cur.key].chips}
                checkoutOn={checkoutOn}
                noun={cur.unit}
                intro={cur.key === "beer" ? <KegBlurb /> : undefined}
                segmented={cur.key === "beer"}
                tapCount={ranges[cur.key].tapList?.length ?? 0}
                tapHref={`#on-tap-${cur.key}s`}
                tapPicks={cur.key === "beer" ? (ranges.beer.tapList ?? []).map((t) => ({ name: t.name, brewery: t.brewery, abv: t.abv, p500: t.p500, takeaway: t.takeaway, chips: t.flavours.length ? t.flavours : chipsFromText(t.desc) })) : []}
              />
              <TapBeers taps={ranges[cur.key].tapList ?? []} category={cur.key} canOrder={(ranges[cur.key].tapList ?? []).some((t) => t.takeaway || t.deliver)} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
