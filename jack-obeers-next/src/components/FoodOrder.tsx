"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { SpamGuard } from "@/components/SpamGuard";
import { foodDay, placeFood, type FoodDay, type FoodState } from "@/app/order-food/actions";
import { MODES, PAYS, itemsForMode, money, type FoodItem } from "@/lib/food";

type Offer = { on: boolean; fee: number | null; minimum: number | null; window: string; lastOrder: string; note: string };
type Props = { siteKey: string | null; earliest: string; latest: string; online: boolean; phone: string; items: FoodItem[]; delivery: Offer };

export function FoodOrder({ siteKey, earliest, latest, online, phone, items, delivery }: Props) {
  const [state, action, pending] = useActionState<FoodState, FormData>(placeFood, undefined);
  const [date, setDate] = useState(earliest);
  const [day, setDay] = useState<FoodDay | null>(null);
  const [time, setTime] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [pay, setPay] = useState("arrival");
  const [mode, setMode] = useState("collect");

  useEffect(() => {
    if (!date) { setDay(null); setTime(""); return; }
    let live = true;
    foodDay(date).then((d) => { if (live) { setDay(d); setTime((cur) => (d.times.find((x) => x.time === cur) ? cur : d.times[0]?.time || "")); } });
    return () => { live = false; };
  }, [date, state]);

  // Customers who chose to pay online go straight to Shopify's payment page.
  useEffect(() => { if (state?.ok && state.payUrl) window.location.assign(state.payUrl); }, [state]);

  const shown = useMemo(() => itemsForMode(items, mode), [items, mode]);
  const goods = useMemo(() => shown.reduce((n, i) => n + i.pence * (qty[i.id] || 0), 0), [shown, qty]);
  const fee = mode === "deliver" && delivery.fee ? Math.round(delivery.fee * 100) : 0;
  const total = goods + (goods > 0 ? fee : 0);
  const groups = useMemo(() => {
    const m = new Map<string, FoodItem[]>();
    for (const i of shown) m.set(i.group, [...(m.get(i.group) || []), i]);
    return [...m.entries()];
  }, [shown]);
  const tapBeer = shown.some((i) => i.id.startsWith("ontap-") && (qty[i.id] || 0) > 0);
  const times = day?.times || [];
  const modes = delivery.on ? [...MODES, { id: "deliver" as const, label: "Deliver to me" }] : MODES;

  if (state?.ok) {
    return (
      <div className="hire-done" role="status">
        <h2 className="h3">{state.payUrl ? "One more step: pay" : "Your order is in"}</h2>
        <p>{state.ref ? <>Your reference is <b>{state.ref}</b>. </> : null}{state.payUrl ? "Taking you to our secure payment page. If nothing happens, check your email for the payment link." : "We have emailed you the details."}</p>
      </div>
    );
  }
  return (
    <form action={action} className="own-form hire-form">
      {groups.map(([group, items]) => (
        <fieldset key={group} id={group.startsWith("Beers on tap") ? "drinks" : undefined}>
          <legend className="h3">{group}</legend>
          {items.map((i) => (
            <div className="own-row" key={i.id}>
              <label htmlFor={"q_" + i.id}>{i.name}{i.option ? `, ${i.option}` : ""}, {money(i.pence)}</label>
              <select id={"q_" + i.id} name={"q_" + i.id} value={qty[i.id] || 0} onChange={(e) => setQty({ ...qty, [i.id]: Number(e.target.value) })}>
                {Array.from({ length: 11 }, (_, n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          ))}
        </fieldset>
      ))}
      <fieldset>
        <legend className="h3">How do you want it?</legend>
        {modes.map((m) => <label key={m.id} className="own-check"><input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} /> {m.label}</label>)}
      </fieldset>
      {mode === "deliver" && (
        <>
          <p className="note-s">{delivery.note} {delivery.window ? `We deliver ${delivery.window}.` : ""}{delivery.lastOrder ? ` Last orders ${delivery.lastOrder}.` : ""}{delivery.minimum ? ` Delivery starts at £${delivery.minimum.toFixed(2)}.` : ""}</p>
          <label htmlFor="f-addr">Address</label>
          <textarea id="f-addr" name="address" rows={2} maxLength={200} required />
          <label htmlFor="f-pc">Postcode</label>
          <input id="f-pc" name="postcode" maxLength={12} required placeholder="G62 8PG" />
        </>
      )}
      {tapBeer && <label className="own-check"><input type="checkbox" name="age" value="yes" required /> I am 18 or over. Photo ID may be asked for.</label>}

      <label htmlFor="f-date">Day</label>
      <input id="f-date" name="date" type="date" min={earliest} max={latest} value={date} onChange={(e) => setDate(e.target.value)} required />
      <label htmlFor="f-time">Time</label>
      <select id="f-time" name="time" required disabled={!times.length} value={time} onChange={(e) => setTime(e.target.value)}>
        {times.length ? times.map((t) => <option key={t.time} value={t.time}>{t.label}</option>) : <option value="">{!date ? "Pick a day first" : !day ? "Checking times…" : day.closed ? "No times left that day, pick another" : "No times to show, please call the shop"}</option>}
      </select>

      <fieldset>
        <legend className="h3">Paying</legend>
        {PAYS.map((p) => {
          const off = p.id === "online" && !online;
          return <label key={p.id} className="own-check"><input type="radio" name="pay" value={p.id} checked={pay === p.id} disabled={off} onChange={() => setPay(p.id)} /> {p.label}{off ? " (coming soon)" : ""}</label>;
        })}
      </fieldset>

      <label htmlFor="f-name">Name</label>
      <input id="f-name" name="name" type="text" autoComplete="name" maxLength={80} required />
      <div className="own-row">
        <div><label htmlFor="f-email">Email</label><input id="f-email" name="email" type="email" autoComplete="email" required /></div>
        <div><label htmlFor="f-phone">Phone</label><input id="f-phone" name="phone" type="tel" autoComplete="tel" required /></div>
      </div>
      <label htmlFor="f-notes">Allergies or anything we should know? (optional)</label>
      <textarea id="f-notes" name="notes" rows={2} maxLength={300} placeholder="Allergies, how many of you are sitting in" />
      <SpamGuard siteKey={siteKey} resetKey={state} />
      <p className="note-s"><b>Total {money(total)}</b>{fee && goods > 0 ? ` including ${money(fee)} delivery` : ""}. {pay === "online" ? "You will pay on our secure payment page next." : mode === "deliver" ? "Nothing is charged on the website. Pay the driver." : "Nothing is charged on the website. Pay when you arrive."} We use your details only for this order: see our <a href="/privacy">privacy notice</a>. Questions? Call <a href={`tel:${phone.replace(/\s+/g, "")}`}>{phone}</a>.</p>
      <button className="btn" type="submit" disabled={pending || !time || total === 0}>{pending ? "Sending…" : pay === "online" ? "Order and pay online" : "Place my order"}</button>
      <p role="alert" className="own-err">{state?.error}</p>
    </form>
  );
}
