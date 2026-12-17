"use client";

import { useMemo, useState } from "react";
import type { Card } from "@/lib/cards";
import { AddToBasket } from "@/components/AddToBasket";
import { BITTER, DARK, FRUITY, SWEET, type FindTap } from "@/lib/find-chips";

/**
 * "Find me a beer": three tap questions, no sign-up. It matches the answers to the flavour chips in src/data/profiles.json,
 * so it only ever points at beers that have a profile, and only says what the profile says. The chip lists below are the
 * words that appear in profiles.json. A new chip that is in no list simply counts for nothing.
 */
type A = { shade?: "light" | "dark"; taste?: "bitter" | "sweet"; fruit?: "fruity" | "not" };
const has = (chips: string[], list: string[]) => chips.filter((c) => list.includes(c.toLowerCase()));

/** Returns the matching score and the chips that explain it. */
export function scoreBeer(chips: string[], a: A): { score: number; why: string[] } {
  let score = 0;
  const why: string[] = [];
  const dark = has(chips, DARK), bitter = has(chips, BITTER), sweet = has(chips, SWEET), fruity = has(chips, FRUITY);
  if (a.shade === "dark" && dark.length) { score++; why.push(dark[0]); }
  if (a.shade === "light" && !dark.length) { score++; }
  if (a.taste === "bitter" && bitter.length) { score++; why.push(bitter[0]); }
  if (a.taste === "sweet" && sweet.length) { score++; why.push(sweet[0]); }
  if (a.fruit === "fruity" && fruity.length) { score++; why.push(fruity[0]); }
  if (a.fruit === "not" && !fruity.length) { score++; }
  return { score, why };
}

const Q: { key: keyof A; q: string; opts: [string, string, string, string][] }[] = [
  { key: "shade", q: "Light or dark?", opts: [["light", "Light", "dark", "Dark"]] as never },
  { key: "taste", q: "Bitter or sweet?", opts: [["bitter", "Bitter", "sweet", "Sweet"]] as never },
  { key: "fruit", q: "Fruity or not?", opts: [["fruity", "Fruity", "not", "Not fruity"]] as never },
];

export function FindABeer({ cards, taps = [] }: { cards: Card[]; taps?: FindTap[] }) {
  const [a, setA] = useState<A>({});
  const answered = Object.keys(a).length;
  const picks = useMemo(() => {
    if (!answered) return [];
    const shop = cards
      .filter((c) => c.profile && c.profile.flavour.length > 0 && c.available)
      .map((c) => ({ key: c.handle, c, tap: null as FindTap | null, ...scoreBeer(c.profile!.flavour, a) }));
    // Beers on the tap list are offered too, from their profile or the flavour words in their own description.
    const onTap = taps.filter((t) => t.chips.length > 0).map((t) => ({ key: `tap:${t.name}`, c: null as Card | null, tap: t, ...scoreBeer(t.chips, a) }));
    return [...shop.map((r) => ({ ...r, c: r.c as Card | null })), ...onTap]
      .filter((r) => r.score >= Math.min(answered, 2))
      .sort((x, y) => y.score - x.score || (x.c?.name ?? x.tap!.name).localeCompare(y.c?.name ?? y.tap!.name))
      .slice(0, 3);
  }, [cards, taps, a, answered]);
  const set = (k: keyof A, v: string) => setA((p) => ({ ...p, [k]: p[k] === v ? undefined : v }) as A);
  return (
    <details className="find">
      <summary>Find me a beer</summary>
      <div className="find-body">
        {Q.map((q) => {
          const [v1, l1, v2, l2] = q.opts[0];
          return (
            <div key={q.key} className="find-q" role="group" aria-label={q.q}>
              <span>{q.q}</span>
              <div className="seg">
                {[[v1, l1], [v2, l2]].map(([v, l]) => (
                  <button key={v} type="button" className="seg-btn" aria-pressed={a[q.key] === v} onClick={() => set(q.key, v)}>{l}</button>
                ))}
              </div>
            </div>
          );
        })}
        <div className="find-out" role="status" aria-live="polite">
          {answered === 0 && <p className="find-hint">Tap an answer or two and we will point you at a beer.</p>}
          {answered > 0 && picks.length === 0 && <p className="find-hint">Nothing matches those yet. Try a different answer, or have a look through all the beers.</p>}
          {picks.map(({ key, c, tap, why }) => tap ? (
            <div key={key} className="find-pick">
              <div>
                <a href="#on-tap-beers"><b>{tap.name}</b></a>
                <small className="find-facts">
                  {tap.brewery && <span><i>Brewery</i> {tap.brewery}</span>}
                  {tap.abv > 0 && <span><i>ABV</i> {tap.abv}%</span>}
                  {tap.p500 !== null && <span><i>500ml</i> £{tap.p500.toFixed(2)}</span>}
                  <span><i>On tap</i> right now</span>
                  {why.length > 0 && <span><i>Why</i> {why.join(", ")}</span>}
                </small>
              </div>
              {tap.takeaway && <a className="pg-btn soft" href="/order-food#drinks">Order a bottle</a>}
            </div>
          ) : c && (
            <div key={key} className="find-pick">
              <div>
                <a href={`/product/${c.handle}`}><b>{c.name}</b></a>
                <small className="find-facts">
                  {c.brewery && <span><i>Brewery</i> {c.brewery}</span>}
                  {c.abv !== null && <span><i>ABV</i> {c.abv}%</span>}
                  <span><i>Price</i> £{c.price.toFixed(2)}</span>
                  {why.length > 0 && <span><i>Why</i> {why.join(", ")}</span>}
                </small>
              </div>
              <AddToBasket handle={c.handle} name={c.name} stock={c.stock} sizes={c.sizes} />
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}
