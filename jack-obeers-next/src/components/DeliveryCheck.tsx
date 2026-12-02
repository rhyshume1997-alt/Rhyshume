"use client";

import { useState } from "react";
import { DELIVERY_WINDOW, DELIVERY_LAST_ORDER } from "@/lib/shipping";

const TEXT: Record<string, string> = {
  listed: "Good news, that postcode is on our delivery list. Deliveries run 2pm to 9pm, last orders 7pm. You choose delivery or click and collect at checkout, and checkout has the final say.",
  "not-listed": "That postcode is not on our delivery list, so please choose click and collect, or call the shop.",
  invalid: "That does not look like a UK postcode. Please check it.",
  unconfigured: "",
};

/** A small "do we deliver to you?" box. It only reads the shop's delivery list, it does not block anything. */
export function DeliveryCheck() {
  const [pc, setPc] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!pc.trim()) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/delivery?pc=${encodeURIComponent(pc.trim())}`);
      const j = await r.json();
      const gbp = (n: number) => `£${n.toFixed(2)}`;
      if (j.status === "listed" && typeof j.price === "number") {
        const cost = j.price === 0 ? "Delivery to you is free." : `Delivery to you is ${gbp(j.price)}${typeof j.freeOver === "number" && j.freeOver > 0 ? `, free on orders over ${gbp(j.freeOver)}` : ""}.`;
        setMsg(`Good news, we deliver to that postcode. ${cost} Deliveries run ${DELIVERY_WINDOW}, last orders ${DELIVERY_LAST_ORDER}. Checkout shows the final price.`);
      } else setMsg(TEXT[j.status] ?? "");
    } catch { setMsg("Could not check just now. Choose delivery or click and collect at checkout."); }
    setBusy(false);
  }
  return (
    <div style={{ display: "grid", gap: ".4rem", marginTop: ".8rem" }}>
      <label htmlFor="dc-pc" style={{ fontWeight: 600 }}>Do we deliver to you?</label>
      <div style={{ display: "flex", gap: ".4rem" }}>
        <input id="dc-pc" value={pc} onChange={(e) => setPc(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }} placeholder="Your postcode" autoComplete="postal-code" maxLength={12} style={{ minHeight: "2.75rem", padding: "0 .6rem", flex: 1, minWidth: 0, boxSizing: "border-box" }} />
        <button className="btn dk sm" type="button" onClick={go} disabled={busy}>Check</button>
      </div>
      <p className="note-s" role="status">{msg}</p>
    </div>
  );
}
