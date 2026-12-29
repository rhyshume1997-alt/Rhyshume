"use client";

import { useEffect, useMemo, useState } from "react";
import { looksLikePostcode } from "@/lib/keezer-sale";
import { DELIVERY, DELIVERY_NOTE, INSTALL, PLAN_CHOICES, extrasFor, gbp, shareOf } from "@/lib/keezer-info";


type QuoteRes = { ok: true; band: string; miles: number; postcode: string } | { ok: false; reason: string };

/**
 * Ordering a keezer. The postcode sets the delivery charge (src/lib/keezer-quote.ts); free collection is always open. Installation is for local
 * delivery only; a service plan is optional (none by default) and Premium Care is for collection or local delivery. The whole order is paid
 * on the same terms: the deposit share now (the keezer plus each extra, see src/lib/keezer-info.ts), the rest before delivery.
 */
export function KeezerOrder({ handle, name, price, depositPercent, deposit, extras }: { handle: string; name: string; price: number; depositPercent: number; deposit: number; extras: { handle: string; variants: { id: string; title: string }[] } | null }) {
  const [postcode, setPostcode] = useState("");
  const [q, setQ] = useState<QuoteRes | null>(null);
  const [checking, setChecking] = useState(false);
  const [del, setDel] = useState("collect");
  const [install, setInstall] = useState(false);
  const [plan, setPlan] = useState("none");
  const [added, setAdded] = useState<"" | "ok" | "fail">("");
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("plan");
    if (want && PLAN_CHOICES.some((p) => p.id === want)) setPlan(want);
  }, []);
  useEffect(() => {
    if (!looksLikePostcode(postcode)) { setQ(null); return; }
    let live = true;
    setChecking(true);
    const t = setTimeout(async () => {
      try {
        const r = (await (await fetch(`/api/keezer-quote?pc=${encodeURIComponent(postcode.trim())}`)).json()) as QuoteRes;
        if (!live) return;
        setQ(r);
        if (r.ok) setDel((cur) => (cur === "collect" ? "collect" : r.band));
      } catch { if (live) setQ({ ok: false, reason: "unavailable" }); } finally { if (live) setChecking(false); }
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [postcode]);
  const quoted = q && q.ok ? q.band : null;
  const quoteOnly = q && !q.ok && q.reason === "quote";
  const unknown = q && !q.ok && q.reason === "unavailable"; // the postcode service is down: let the customer choose, and the shop confirms
  const allowed = (id: string) => id === "collect" || (quoted ? id === quoted : !!unknown);
  useEffect(() => { if (!allowed(del)) setDel("collect"); }); // eslint-disable-line react-hooks/exhaustive-deps
  const d = DELIVERY.find((x) => x.id === del)!;
  const canInstall = d.local && !d.collect;
  const p = PLAN_CHOICES.find((x) => x.id === plan)!;
  const planOk = !p.premium || (d.local && (!d.collect || !quoted || quoted.startsWith("local-")));
  const inst = canInstall && install;
  const total = price + d.price + (inst ? INSTALL.price : 0) + (planOk ? p.price : 0);
  const want = extrasFor({ delivery: del, install: inst, plan: planOk ? plan : "none" });
  const extraLines = want.map((label) => extras?.variants.find((v) => v.title === label));
  const payNow = deposit + want.reduce((a, label) => a + shareOf([...DELIVERY.map((x) => ({ l: `Delivery: ${x.label}`, p: x.price })), { l: "Professional installation", p: INSTALL.price }, ...PLAN_CHOICES.map((x) => ({ l: x.label, p: x.price }))].find((x) => x.l === label)!.p, depositPercent), 0);
  const balance = Math.round((total - payNow) * 100) / 100;
  const ready = looksLikePostcode(postcode) && !!q && !checking && !(q && !q.ok && q.reason === "invalid") && planOk && extraLines.every(Boolean) && (del === "collect" || !quoteOnly);
  const picks = useMemo(() => JSON.stringify([
    ["Delivery postcode", postcode.trim().toUpperCase()],
    ["Delivery", `${d.label}, ${d.from ? "from " : ""}${gbp(d.price)}${d.price ? " (subject to postcode confirmation)" : ""}`],
    ["Installation", inst ? `Yes, ${gbp(INSTALL.price)}` : "No"],
    ["Service plan", p.id === "none" || !planOk ? "No service plan" : `${p.label}, ${gbp(p.price)}`],
    ["Keezer price", gbp(price)],
    ["Order total", `${d.from ? "From " : ""}${gbp(total)}`],
    ["Paid now (deposit)", gbp(payNow)],
    ["Balance due before delivery", `${gbp(balance)}${d.from ? " or more" : ""}`],
    ["For the shop", `Capture this payment in Shopify within 7 days. Mark the order fulfilled on the day of ${d.collect ? "collection" : "delivery"}.`],
  ]), [postcode, d, inst, p, planOk, price, total, payNow, balance]);
  function order() {
    const b = window.joBasket;
    if (!b?.add) { setAdded("fail"); return; }
    const first = b.add(handle, 1, undefined, picks);
    const rest = extraLines.map((v) => b.add!(extras!.handle, 1, v!.id));
    setAdded(first.ok && rest.every((r) => r.ok) ? "ok" : "fail");
  }
  const radio = (x: (typeof DELIVERY)[number]) => {
    const on = allowed(x.id);
    return (
      <label key={x.id}><input type="radio" name="kz-del" value={x.id} checked={del === x.id} disabled={!on} onChange={() => setDel(x.id)} /> <span>{x.label}</span> <b>{x.price ? `${x.from ? "From " : ""}${gbp(x.price)}` : "FREE"}</b></label>
    );
  };
  return (
    <div className="keezer-order" id="order">
      <label className="kz-field" htmlFor="kz-postcode">
        <span>Delivery postcode</span>
        <input id="kz-postcode" value={postcode} onChange={(e) => { setPostcode(e.target.value); setAdded(""); }} autoComplete="postal-code" maxLength={8} style={{ textTransform: "uppercase" }} />
      </label>
      <p className="note-s" aria-live="polite">
        {checking ? "Checking your postcode…"
          : q?.ok ? `About ${q.miles} miles from our shop in a straight line: ${DELIVERY.find((x) => x.id === q.band)!.label}. We confirm the charge by road distance before delivery.`
          : quoteOnly ? "We need to quote delivery to this postcode individually. You can still collect for free, or call or email us for a delivery quote."
          : unknown ? "We could not check your postcode just now. Choose your delivery option and we will confirm it."
          : q && !q.ok ? "We could not find that postcode. Please check it." : "Enter your postcode to see your delivery charge."}
      </p>
      <fieldset className="kz-choice">
        <legend>Delivery method</legend>
        {DELIVERY.map(radio)}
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
      <dl className="kz-sum" aria-live="polite">
        <div><dt>{name}</dt><dd>{gbp(price)}</dd></div>
        <div><dt>{d.label}</dt><dd>{d.price ? `${d.from ? "From " : ""}${gbp(d.price)}` : "FREE"}</dd></div>
        {inst && <div><dt>Installation</dt><dd>{gbp(INSTALL.price)}</dd></div>}
        {p.id !== "none" && planOk && <div><dt>{p.label}</dt><dd>{gbp(p.price)}</dd></div>}
        <div className="kz-tot"><dt>Total</dt><dd>{d.from ? "From " : ""}{gbp(total)}</dd></div>
        <div className="kz-now"><dt>Pay now ({depositPercent}% deposit)</dt><dd>{gbp(payNow)}</dd></div>
        <div><dt>Balance, due before delivery</dt><dd>{d.from ? "From " : ""}{gbp(balance)}</dd></div>
      </dl>
      <div className="pg-btns prod-btns">
        {ready ? (
          <button type="button" className="btn dk kz-pay" onClick={order}>Pay {depositPercent}% deposit ({gbp(payNow)})</button>
        ) : (
          <p className="note-s">{!extras ? "Ordering opens when this page goes live." : !planOk ? "Premium Care needs collection or local delivery. Choose another plan or delivery method." : "Enter your delivery postcode to order."}</p>
        )}
        {added === "ok" && <p role="status"><b>Added to your basket.</b> <button type="button" className="linkish" onClick={() => document.querySelector<HTMLElement>(".cartbtn")?.click()}>Open basket</button></p>}
        {added === "fail" && <p role="alert" className="own-err">That did not go in. Please refresh the page and try again, or call us.</p>}
      </div>
    </div>
  );
}
