"use client";
import { useState } from "react";

const MSG: Record<string, string> = {
  age: "Please tick that you are 18 or over.",
  off: "Online sign up is not open yet. Please call the shop or ask at the counter.",
  slow: "Too many tries, please wait a minute.",
};

/** Draught Club sign up. Sends only the tier, the server finds the product and monthly plan in Shopify. */
export function JoinButton({ tier, name }: { tier: "regular" | "legend"; name: string }) {
  const [age, setAge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    if (!age) { setErr(MSG.age); return; }
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tier, ageConfirmed: true }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.url) { window.location.href = j.url; return; }
      setErr(MSG[j.reason] || "Sorry, we could not start sign up. Please call the shop on 07405 480950.");
    } catch {
      setErr("Sorry, we could not start sign up. Please call the shop on 07405 480950.");
    }
    setBusy(false);
  }
  return (
    <div>
      <label className="note-s" style={{ display: "flex", gap: ".5rem", alignItems: "center", marginBottom: ".75rem" }}>
        <input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} /> I am 18 or over
      </label>
      <button type="button" className="btn dk" onClick={go} disabled={busy} aria-label={`Sign up to ${name}`}>{busy ? "One moment…" : "Sign up"}</button>
      {err && <p className="note-s" role="alert" style={{ marginTop: ".5rem" }}>{err}</p>}
    </div>
  );
}
