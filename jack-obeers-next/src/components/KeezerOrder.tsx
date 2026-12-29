"use client";

import { useEffect, useMemo, useState } from "react";
import { AddToBasket } from "@/components/AddToBasket";
import { looksLikePostcode } from "@/lib/keezer-sale";
import { DELIVERY, DELIVERY_NOTE, INSTALL, PLAN_CHOICES, gbp } from "@/lib/keezer-info";

/**
 * Ordering a keezer: delivery method, optional installation (local delivery only), optional service plan (none by default; Premium only for
 * local postcodes), and the delivery postcode. The 50% deposit on the keezer is paid now; the balance, with the delivery, installation and plan
 * chosen here, is due before delivery. Every choice and its price travels to the Shopify order.
 */
export function KeezerOrder({ handle, name, price, depositPercent, deposit }: { handle: string; name: string; price: number; depositPercent: number; deposit: number }) {
  const [postcode, setPostcode] = useState("");
  const [del, setDel] = useState("collect");
  const [install, setInstall] = useState(false);
  const [plan, setPlan] = useState("none");
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("plan");
    if (want && PLAN_CHOICES.some((p) => p.id === want)) setPlan(want);
  }, []);
  const d = DELIVERY.find((x) => x.id === del)!;
  const canInstall = d.local && !d.collect;
  const p = PLAN_CHOICES.find((x) => x.id === plan)!;
  const planOk = !p.premium || d.local;
  const inst = canInstall && install;
  const extras = d.price + (inst ? INSTALL.price : 0) + (planOk ? p.price : 0);
  const total = price + extras;
  const balance = total - deposit;
  const ok = looksLikePostcode(postcode) && planOk;
  const picks = useMemo(() => JSON.stringify([
    ["Delivery postcode", postcode.trim().toUpperCase()],
    ["Delivery", `${d.label}, ${d.from ? "from " : ""}${gbp(d.price)}${d.price ? " (subject to postcode confirmation)" : ""}`],
    ["Installation", inst ? `Yes, ${gbp(INSTALL.price)}` : "No"],
    ["Service plan", p.id === "none" ? "No service plan" : `${p.label}, ${gbp(p.price)}`],
    ["Keezer price", gbp(price)],
    ["Balance due before delivery", `${gbp(balance)}${d.from ? " or more" : ""}`],
  ]), [postcode, d, inst, p, price, balance]);
  return (
    <div className="keezer-order" id="order">
      <fieldset className="kz-choice">
        <legend>Delivery method</legend>
        {DELIVERY.map((x) => (
          <label key={x.id}><input type="radio" name="kz-del" value={x.id} checked={del === x.id} onChange={() => setDel(x.id)} /> <span>{x.label}</span> <b>{x.price ? `${x.from ? "From " : ""}${gbp(x.price)}` : "FREE"}</b></label>
        ))}
        <small>{DELIVERY_NOTE} <a href="/keezers/delivery-installation">Delivery &amp; Installation</a></small>
      </fieldset>
      <fieldset className="kz-choice">
        <legend>Installation</legend>
        <label><input type="checkbox" checked={inst} disabled={!canInstall} onChange={(e) => setInstall(e.target.checked)} /> <span>{INSTALL.title}</span></label>
        <small>{INSTALL.where}</small>
      </fieldset>
      <fieldset className="kz-choice">
        <legend>Service plan</legend>
        {PLAN_CHOICES.map((x) => (
          <label key={x.id}><input type="radio" name="kz-plan" value={x.id} checked={plan === x.id} disabled={x.premium && !d.local} onChange={() => setPlan(x.id)} /> <span>{x.label}</span> <b>{x.price ? `+${gbp(x.price)}` : "£0"}</b></label>
        ))}
        <small>Premium Care is for postcodes within 30 miles of Milngavie. <a href="/keezers/care-plans">Compare Keezer Care plans</a></small>
      </fieldset>
      <label className="kz-field" htmlFor="kz-postcode">
        <span>Delivery postcode</span>
        <input id="kz-postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" maxLength={8} style={{ textTransform: "uppercase" }} />
      </label>
      <dl className="kz-sum" aria-live="polite">
        <div><dt>{name}</dt><dd>{gbp(price)}</dd></div>
        <div><dt>{d.label}</dt><dd>{d.price ? `${d.from ? "From " : ""}${gbp(d.price)}` : "FREE"}</dd></div>
        {inst && <div><dt>Installation</dt><dd>{gbp(INSTALL.price)}</dd></div>}
        {p.id !== "none" && planOk && <div><dt>{p.label}</dt><dd>{gbp(p.price)}</dd></div>}
        <div className="kz-tot"><dt>Total</dt><dd>{d.from ? "From " : ""}{gbp(total)}</dd></div>
        <div className="kz-now"><dt>Pay now ({depositPercent}% deposit on the keezer)</dt><dd>{gbp(deposit)}</dd></div>
        <div><dt>Balance, due before delivery</dt><dd>{d.from ? "From " : ""}{gbp(balance)}</dd></div>
      </dl>
      <div className="pg-btns prod-btns">
        {ok ? <AddToBasket handle={handle} name={name} stock={null} label={`Pay ${depositPercent}% deposit`} picks={picks} /> : <p className="note-s">{planOk ? "Enter your delivery postcode to order." : "Premium Care needs collection or local delivery. Choose another plan or delivery method."}</p>}
      </div>
    </div>
  );
}
