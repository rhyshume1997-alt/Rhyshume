"use client";
import { useEffect, useState } from "react";
import { CONSENT_KEY } from "@/lib/analytics";

declare global { interface Window { gtag?: (...a: unknown[]) => void } }

// Small bar at the bottom. Analytics only runs if the visitor says yes. Their choice is remembered on this device.
export function ConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem(CONSENT_KEY)) setShow(true); } catch { /* storage blocked: stay hidden */ }
  }, []);
  if (!show) return null;
  const choose = (v: "granted" | "denied") => {
    try { localStorage.setItem(CONSENT_KEY, v); } catch { /* ignore */ }
    if (v === "granted") window.gtag?.("consent", "update", { analytics_storage: "granted" });
    setShow(false);
  };
  return (
    <div role="region" aria-label="Cookies" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 80, background: "#1c1a17", color: "#f5ecd7", padding: ".8rem 1rem", display: "flex", gap: ".8rem", flexWrap: "wrap", alignItems: "center", justifyContent: "center", fontSize: ".95rem" }}>
      <span>We use simple visit counts to see what people look at. No ads. <a href="/privacy" style={{ color: "inherit", textDecoration: "underline" }}>More info</a></span>
      <span style={{ display: "flex", gap: ".5rem" }}>
        <button type="button" onClick={() => choose("granted")} style={{ padding: ".45rem .9rem", background: "#f5ecd7", color: "#1c1a17", border: 0, borderRadius: 6, cursor: "pointer", minHeight: 44 }}>OK</button>
        <button type="button" onClick={() => choose("denied")} style={{ padding: ".45rem .9rem", background: "transparent", color: "inherit", border: "1px solid currentColor", borderRadius: 6, cursor: "pointer", minHeight: 44 }}>No thanks</button>
      </span>
    </div>
  );
}
