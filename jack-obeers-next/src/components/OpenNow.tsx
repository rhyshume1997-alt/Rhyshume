"use client";

import { useEffect, useState } from "react";
import { openStatus, type Status } from "@/lib/open-now";
import type { DayHours } from "@/lib/hours";

/**
 * A small pill that says whether the shop is open, in UK time. Before the page runs it shows the plain hours, so the
 * pill is the same size and nothing moves when the live text arrives.
 */
export function OpenNow({ variant = "header" }: { variant?: "header" | "hero" | "card" }) {
  const [s, setS] = useState<Status | null>(null);
  const [hours, setHours] = useState<DayHours[] | undefined>(undefined);
  useEffect(() => {
    fetch("/api/hours").then((r) => (r.ok ? r.json() : null)).then((h) => { if (Array.isArray(h)) setHours(h); }).catch(() => {});
  }, []);
  useEffect(() => {
    const tick = () => setS(openStatus(new Date(), hours));
    tick();
    const id = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [hours]);
  return (
    <p className={`open-pill open-${variant}${s ? (s.open ? " is-open" : " is-closed") : ""}`} data-open-now={s ? (s.open ? "open" : "closed") : "unknown"}>
      <i aria-hidden="true" />
      <span>{s ? s.text : "Wednesday to Monday, 11am to 7pm"}</span>
    </p>
  );
}
