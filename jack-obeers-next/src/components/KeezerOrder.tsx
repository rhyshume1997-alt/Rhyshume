"use client";

import { useMemo, useState } from "react";
import { AddToBasket } from "@/components/AddToBasket";
import { looksLikePostcode, pounds } from "@/lib/keezer-sale";

/**
 * Ordering a keezer: the delivery postcode (so the shop can quote delivery) and whether they would like the service plan. Both travel with the
 * deposit to the Shopify order. The deposit is the only thing paid now; the rest, and delivery, are due before delivery.
 */
export function KeezerOrder({ handle, name, price, depositPercent, servicePlanFrom }: { handle: string; name: string; price: number; depositPercent: number; servicePlanFrom: number | null }) {
  const [postcode, setPostcode] = useState("");
  const [plan, setPlan] = useState(false);
  const ok = looksLikePostcode(postcode);
  const picks = useMemo(() => JSON.stringify([
    ["Delivery postcode", postcode.trim().toUpperCase()],
    ["Full price", `${pounds(price)}, the rest due before delivery`],
    ...(servicePlanFrom !== null ? [["Service plan", plan ? "Yes, please get in touch" : "No"]] : []),
  ]), [postcode, plan, price, servicePlanFrom]);
  return (
    <div className="keezer-order">
      <label className="picks-notes" htmlFor="kz-postcode">
        <span>Delivery postcode</span>
        <input id="kz-postcode" value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" maxLength={8} style={{ minHeight: "2.75rem", padding: "0 .6rem", maxWidth: "12rem", textTransform: "uppercase" }} />
      </label>
      {servicePlanFrom !== null && (
        <label className="picks-tick" htmlFor="kz-plan" style={{ display: "flex", gap: ".6rem", alignItems: "center", marginTop: ".8rem" }}>
          <input type="checkbox" id="kz-plan" checked={plan} onChange={(e) => setPlan(e.target.checked)} style={{ width: "1.2rem", height: "1.2rem" }} />
          <span>I would like the service plan (from {pounds(servicePlanFrom)} a month)</span>
        </label>
      )}
      <div className="pg-btns prod-btns" style={{ marginTop: "1rem" }}>
        {ok ? <AddToBasket handle={handle} name={name} stock={null} label={`Pay ${depositPercent}% deposit`} picks={picks} /> : <p className="note-s">Enter your delivery postcode to order.</p>}
      </div>
    </div>
  );
}
