import { expect, test } from "@playwright/test";

/** Phone-width scan (8 Dec 2026): no page may be wider than the screen, and no control may poke out past the right edge. */
const WIDTHS = [320, 360, 390, 430];

test("no page or control sticks out past the right edge on a phone", async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const xml = await (await fetch(baseURL + "/sitemap.xml")).text();
  const paths = new Set<string>(["/", "/product/beer-hamper-any-4-beers", "/product/wine-and-deli-hamper", "/product/test-christmas-hamper"]);
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) paths.add(new URL(m[1]).pathname);
  const problems: string[] = [];
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const path of paths) {
      if (path.startsWith("/owners") || path.startsWith("/api")) continue;
      const res = await page.goto(path, { waitUntil: "load" }).catch(() => null);
      if (!res || !res.ok()) continue;
      await page.waitForTimeout(250);
      const bad = await page.evaluate((vw) => {
        const out: string[] = [];
        const clipped = (el: Element) => {
          for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
            const o = getComputedStyle(p).overflowX;
            if (o === "hidden" || o === "auto" || o === "scroll" || o === "clip") return true;
          }
          return false;
        };
        const doc = document.documentElement;
        if (doc.scrollWidth > vw + 1) out.push(`page is ${doc.scrollWidth}px wide`);
        for (const el of Array.from(document.body.querySelectorAll("*"))) {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "fixed") continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.right > vw + 1 && !clipped(el)) {
            const cls = typeof (el as HTMLElement).className === "string" ? (el as HTMLElement).className : "";
            out.push(`${el.tagName.toLowerCase()}.${cls.split(" ")[0]} right=${Math.round(r.right)} "${(el.textContent || "").trim().slice(0, 30)}"`);
          }
        }
        return out.slice(0, 6);
      }, w);
      for (const b of bad) problems.push(`${w}px ${path}: ${b}`);
    }
  }
  expect(problems, problems.join("\n")).toEqual([]);
});
