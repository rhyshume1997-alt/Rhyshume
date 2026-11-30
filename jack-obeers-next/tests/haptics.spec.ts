import { test, expect } from "@playwright/test";

/** Button haptics: a short vibration where the browser has one, a hidden switch press on iPhone, nothing for plain links, disabled buttons or reduced motion. */
const stub = () => {
  (window as unknown as { __v: unknown[] }).__v = [];
  Object.defineProperty(navigator, "vibrate", { configurable: true, value: (p: unknown) => { (window as unknown as { __v: unknown[] }).__v.push(p); return true; } });
};
const calls = (page: import("@playwright/test").Page) => page.evaluate(() => (window as unknown as { __v: unknown[] }).__v);

test("pressing a button gives a short vibration", async ({ page }) => {
  await page.addInitScript(stub);
  await page.goto("/");
  await page.locator(".cartbtn").first().click();
  const v = await calls(page);
  expect(v.length).toBe(1);
  expect(typeof v[0]).toBe("number");
  expect(v[0] as number).toBeLessThanOrEqual(30);
});

test("plain links, disabled buttons and blank areas give nothing", async ({ page }) => {
  await page.addInitScript(stub);
  await page.goto("/about");
  await page.evaluate(() => {
    const b = document.createElement("button"); b.id = "t-off"; b.setAttribute("aria-disabled", "true"); b.textContent = "off"; document.body.prepend(b);
    const a = document.createElement("a"); a.id = "t-link"; a.href = "#x"; a.textContent = "plain"; document.body.prepend(a);
  });
  await page.locator("#t-off").click({ force: true });
  await page.locator("#t-link").click({ force: true });
  await page.locator("main").click({ position: { x: 2, y: 2 }, force: true });
  expect(await calls(page)).toEqual([]);
});

test("reduced motion: no vibration", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(stub);
  await page.goto("/");
  await page.locator(".cartbtn").first().click();
  expect(await calls(page)).toEqual([]);
});

test.describe("iPhone path (no vibrate): a hidden switch is pressed", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
  test("tap presses the hidden switch, and it is hidden from assistive technology", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "vibrate", { configurable: true, value: undefined });
      (window as unknown as { __l: number }).__l = 0;
      const orig = HTMLLabelElement.prototype.click;
      HTMLLabelElement.prototype.click = function () { (window as unknown as { __l: number }).__l++; return orig.call(this); };
    });
    await page.goto("/");
    await expect(page.locator("label[aria-hidden='true'] input[switch]")).toHaveCount(1);
    await page.locator(".cartbtn").first().click();
    expect(await page.evaluate(() => (window as unknown as { __l: number }).__l)).toBe(1);
  });
});
