import { test, expect } from "@playwright/test";

/** Cards in the same row line their price and Add controls up, whatever the length of the name above them. */
const bottoms = async (page: import("@playwright/test").Page, card: string, ctl: string) =>
  page.locator(card).evaluateAll((els, c) => els.map((e) => { const r = (e as HTMLElement).getBoundingClientRect(); const k = (e.querySelector(c) as HTMLElement).getBoundingClientRect(); return { rowTop: Math.round(r.top), ctlBottom: Math.round(k.bottom), cardBottom: Math.round(r.bottom) }; }), ctl);

test("Best sellers: the Add controls sit at the same height on every card", async ({ page }) => {
  await page.goto("/");
  const b = await bottoms(page, ".bestsellers li", ".newin-row");
  expect(b.length).toBeGreaterThan(1);
  expect(new Set(b.map((x) => x.ctlBottom)).size, JSON.stringify(b)).toBe(1);
});

test("the product grid: in each row the price and Add controls sit on the same line", async ({ page }) => {
  await page.goto("/beers");
  const rows = await page.locator(".pg-card").evaluateAll((els) => els.map((e) => ({ row: Math.round(e.getBoundingClientRect().top), buy: Math.round((e.querySelector(".pg-buy") as HTMLElement).getBoundingClientRect().top - e.getBoundingClientRect().top) })));
  const by = new Map<number, number[]>();
  for (const r of rows) by.set(r.row, [...(by.get(r.row) || []), r.buy]);
  for (const [, offs] of by) expect(Math.max(...offs) - Math.min(...offs), JSON.stringify([...by])).toBeLessThanOrEqual(1);
});

test("services: the text under each heading starts where the heading starts", async ({ page }) => {
  await page.goto("/");
  const d = page.locator("#services details").first();
  await d.locator("summary").click();
  const [h, b] = await Promise.all([d.locator("summary .nm").evaluate((e) => e.getBoundingClientRect().left), d.locator(".body").evaluate((e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft))]);
  expect(Math.abs(h - b)).toBeLessThanOrEqual(1);
});
