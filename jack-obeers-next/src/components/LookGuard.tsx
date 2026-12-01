"use client";
import { useLayoutEffect } from "react";

/**
 * Preview only. A 404 reached from inside a page (a missing product) is drawn by the browser after the page has loaded, on a page shell that
 * does not have the layout's head scripts, so <html data-look> was never set and the whole page fell back to the plain type system.
 * Inline scripts that React adds on the client never run, so this sets the same value (same rule as lib/look-script.ts) before the first paint.
 */
export function LookGuard() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.look) return;
    try {
      const m = location.search.match(/[?&]look=(behind|original|classic|backbar|cinematic)/);
      root.dataset.look = m ? m[1] : sessionStorage.getItem("jo_look") || "behind";
    } catch {
      root.dataset.look = "behind";
    }
  }, []);
  return null;
}
