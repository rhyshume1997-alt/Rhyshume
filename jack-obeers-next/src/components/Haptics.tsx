"use client";
import { useEffect } from "react";

/**
 * A small tap of feedback when a button is pressed, on phones that can do it.
 *  - Android and other browsers with navigator.vibrate: a very short buzz.
 *  - iPhone and iPad (Safari 17.4 and later do not have vibrate): the page presses a hidden system switch, which gives the
 *    phone's own light tap. This is a known workaround; it can stop working if Apple changes it, and then nothing happens.
 * It only fires for real buttons and button-styled links (not plain links, text fields or disabled buttons), never for
 * people who ask for reduced motion, and never more than once every 40ms. Nothing else on the page depends on it.
 */
const TARGET = "button, [role='button'], summary, a.btn, a.tab, a.iconbtn, a.cartbtn, a[data-open-cart], .tab, .iconbtn";
const SKIP = "[disabled], [aria-disabled='true'], [data-no-haptic]";

export function Haptics() {
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const canVibrate = typeof navigator.vibrate === "function";
    const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let label: HTMLLabelElement | null = null;
    if (!canVibrate && apple) {
      label = document.createElement("label");
      label.setAttribute("aria-hidden", "true");
      label.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
    }
    if (!canVibrate && !label) return; // this device has no way to do it
    let last = 0;
    const onClick = (e: MouseEvent) => {
      if (reduce.matches) return;
      const el = (e.target as Element | null)?.closest?.(TARGET);
      if (!el || el.matches(SKIP) || el.closest(SKIP)) return;
      const now = performance.now();
      if (now - last < 40) return;
      last = now;
      try {
        if (canVibrate) navigator.vibrate(el.matches(".btn") ? 14 : 8);
        else label?.click();
      } catch { /* haptics are a nicety; never break the page */ }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => { document.removeEventListener("click", onClick, { capture: true }); label?.remove(); };
  }, []);
  return null;
}
