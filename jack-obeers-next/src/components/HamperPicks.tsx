"use client";

import { useId, useMemo, useState } from "react";
import { AddToBasket } from "@/components/AddToBasket";
import { CHIPS_FLAVOURS, PICK_FOR_ME, type PickSpec } from "@/lib/hamper-picks";

/**
 * The choices for a hamper, above its Add to basket button. Every choice starts on "Pick for me", so a hamper can be added straight away and the shop
 * chooses. The choices go into the basket line (data-n) and on to the Shopify order as line item properties. The lists are the real beers and wines
 * that are on sale now. Fridge beers are not in them yet.
 */
export function HamperPicks({ handle, name, stock, spec, beers, wines, showBuy }: { handle: string; name: string; stock: number | null; spec: PickSpec; beers: string[]; wines: string[]; showBuy: boolean }) {
  const id = useId();
  const [beer, setBeer] = useState<string[]>(() => Array.from({ length: spec.beers || 0 }, () => PICK_FOR_ME));
  const [wine, setWine] = useState<string[]>(() => Array.from({ length: spec.wines || 0 }, () => PICK_FOR_ME));
  const [chips, setChips] = useState(PICK_FOR_ME);
  const [notes, setNotes] = useState("");
  const [diet, setDiet] = useState("");
  const [hasDiet, setHasDiet] = useState(false);

  const picks = useMemo(() => {
    const pairs: [string, string][] = [];
    beer.forEach((v, i) => pairs.push([`Beer ${i + 1}`, v]));
    wine.forEach((v, i) => pairs.push([wine.length > 1 ? `Wine ${i + 1}` : "Wine", v]));
    if (spec.chips) pairs.push(["Long chips flavour", chips]);
    // Ticked with nothing typed still tells the shop to check with the customer.
    if (hasDiet) pairs.push(["Dietary requirements", diet.trim() || "Yes, please ask the customer"]);
    if (notes.trim()) pairs.push(["Notes", notes.trim()]);
    return pairs.length ? JSON.stringify(pairs) : "";
  }, [beer, wine, chips, notes, diet, hasDiet, spec.chips]);

  const setAt = (arr: string[], set: (a: string[]) => void, i: number, v: string) => set(arr.map((x, j) => (j === i ? v : x)));

  return (
    <div className="picks">
      {beer.length > 0 && (
        <fieldset className="picks-set">
          <legend>Your {beer.length} beers</legend>
          <p className="picks-help">Choose each beer, or leave it on &ldquo;{PICK_FOR_ME}&rdquo; and we will choose for you.</p>
          {beer.map((v, i) => (
            <label key={i} className="picks-row">
              <span>Beer {i + 1}</span>
              <select value={v} onChange={(e) => setAt(beer, setBeer, i, e.target.value)}>
                <option>{PICK_FOR_ME}</option>
                {beers.map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
      )}
      {wine.length > 0 && (
        <fieldset className="picks-set">
          <legend>Your wine</legend>
          <p className="picks-help">Choose the wine, or leave it on &ldquo;{PICK_FOR_ME}&rdquo;. Michael picks the meats and charcuterie.</p>
          {wine.map((v, i) => (
            <label key={i} className="picks-row">
              <span>{wine.length > 1 ? `Wine ${i + 1}` : "Wine"}</span>
              <select value={v} onChange={(e) => setAt(wine, setWine, i, e.target.value)}>
                <option>{PICK_FOR_ME}</option>
                {wines.map((b) => <option key={b}>{b}</option>)}
              </select>
            </label>
          ))}
        </fieldset>
      )}
      {spec.chips && (
        <fieldset className="picks-set">
          <legend>Long chips flavour</legend>
          <label className="picks-row">
            <span>Flavour</span>
            <select value={chips} onChange={(e) => setChips(e.target.value)}>
              <option>{PICK_FOR_ME}</option>
              {CHIPS_FLAVOURS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </fieldset>
      )}
      {spec.notes && (
        <label className="picks-tick" htmlFor={`${id}-hasdiet`} style={{ display: "flex", gap: ".6rem", alignItems: "center", marginTop: ".8rem" }}>
          <input type="checkbox" id={`${id}-hasdiet`} checked={hasDiet} onChange={(e) => setHasDiet(e.target.checked)} style={{ width: "1.2rem", height: "1.2rem" }} />
          <span>Any allergies or dietary requirements?</span>
        </label>
      )}
      {spec.notes && hasDiet && (
        <label className="picks-notes" htmlFor={`${id}-diet`}>
          <span>Tell us what they are</span>
          <textarea id={`${id}-diet`} rows={2} maxLength={200} value={diet} onChange={(e) => setDiet(e.target.value)} />
        </label>
      )}
      {spec.notes && (
        <label className="picks-notes" htmlFor={`${id}-notes`}>
          <span>Anything else we should know? (optional)</span>
          <textarea id={`${id}-notes`} rows={2} maxLength={200} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      )}
      {(beer.length > 0 || wine.length > 0) && <p className="picks-help">These choices are for each hamper you add. For different choices, add them one at a time.</p>}
      <div className="pg-btns prod-btns">
        <AddToBasket handle={handle} name={name} stock={stock} picks={picks} />
        {showBuy ? <button type="button" className="pg-btn solid" data-buy={handle} data-n={picks || undefined}>Buy now</button> : null}
      </div>
    </div>
  );
}
