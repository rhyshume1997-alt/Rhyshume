import { expect, test } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";

/**
 * Santa lunch, paid through Shopify (8 Dec 2026), and the "no-minimum" tag. A separate copy of the site is built with CHECKOUT_ENABLED=true and
 * pointed at the FAKE Shopify (tests/fake-shopify.cjs). Nothing real is ever charged; the fake records the cart it is handed.
 */
const PORT = 3206;
const BASE = `http://localhost:${PORT}`;
const FAKE = "http://localhost:4470";
let server: ChildProcess;
let visitor = 0;

test.describe.configure({ mode: "serial" });
test.use({ baseURL: BASE });

test.beforeAll(async ({}, testInfo) => {
  testInfo.setTimeout(480_000);
  const env = { ...process.env, NEXT_DIST_DIR: ".next-santa", CHECKOUT_ENABLED: "true", SHOPIFY_STORE_DOMAIN: "shop.test", SHOPIFY_STOREFRONT_TOKEN: "x", SHOPIFY_API_BASE: FAKE, TURNSTILE_ALLOW_TEST_KEYS: "true", TURNSTILE_VERIFY_URL: FAKE + "/turnstile-verify" };
  execFileSync("pnpm", ["build"], { env, stdio: "ignore", timeout: 420_000 });
  server = spawn("pnpm", ["start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE + "/")).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("santa test server did not start");
});
test.afterAll(() => { server?.kill(); });

const post = (body: unknown) =>
  fetch(BASE + "/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": `10.1.0.${++visitor}`, Origin: BASE }, body: JSON.stringify(body) });
const adult = { dob: "1990-01-01", ageConfirmed: true };
const lastCart = async () => (await fetch(FAKE + "/__last-cart")).json() as Promise<{ lines: { merchandiseId: string; quantity: number }[]; attributes: { key: string; value: string }[] } | null>;

// Cloudflare's widget cannot load offline, so a stand-in script hands the form a token (the server's check goes to the fake above).
test.beforeEach(async ({ page }) => {
  await page.route("https://challenges.cloudflare.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "window.turnstile={render:function(el,o){setTimeout(function(){o.callback('test-token')},50);return 'w1'},reset:function(){},remove:function(){}};" }));
});

test("the Santa page offers online payment when the tickets are in Shopify", async ({ page }) => {
  await page.goto("/santa");
  await expect(page.getByRole("heading", { name: "Book and pay online" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to payment" })).toBeVisible();
  await expect(page.locator("#s-email")).toHaveCount(0);
});

test("choosing a day, time and tickets sends the right Shopify variants and notes to checkout", async ({ page }) => {
  await page.goto("/santa");
  await page.selectOption("#s-slot", "13:45");
  await page.fill("#s-visit", "1");
  await page.fill("#s-kids", "2");
  await page.fill("#s-notes", "Ava 5, Ben 7, nut allergy");
  await page.waitForTimeout(3300); // the anti-spam guard treats a form sent in under 3s as a bot
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.waitForURL(/shop\.test\/checkouts\/fake-/, { timeout: 15_000 }).catch(() => undefined);
  const cart = await lastCart();
  expect(cart?.lines.map((l) => l.quantity).sort()).toEqual([1, 2]);
  expect(cart?.attributes.find((a) => a.key === "Santa lunch")?.value).toMatch(/1:45pm to 3pm/);
  expect(cart?.attributes.find((a) => a.key === "Children's names, ages, allergies")?.value).toBe("Ava 5, Ben 7, nut allergy");
  expect(cart?.attributes.some((a) => a.key === "age_declaration")).toBe(false);
});

test("the parents' deal needs the 18+ box and then records the declaration", async ({ page }) => {
  await page.goto("/santa");
  await page.fill("#s-parents", "1");
  await expect(page.locator('input[name="age"]')).toBeVisible();
  await page.fill("#s-kids", "1");
  await page.locator('input[name="age"]').check();
  await page.waitForTimeout(3300); // the anti-spam guard treats a form sent in under 3s as a bot
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.waitForTimeout(1500);
  const cart = await lastCart();
  expect(cart?.attributes.some((a) => a.key === "age_declaration")).toBe(true);
});

test("a full time slot is refused, never swapped for another", async ({ page }) => {
  await page.goto("/santa");
  await page.selectOption("#s-date", { index: 1 });
  await page.selectOption("#s-slot", "13:45");
  await page.fill("#s-visit", "1");
  await page.fill("#s-kids", "0");
  await page.waitForTimeout(3300); // the anti-spam guard treats a form sent in under 3s as a bot
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.locator("p.own-err")).toContainText("is full for that time");
});

test("a product tagged no-minimum can be checked out under 35 pounds, alone but not with a beer", async () => {
  const alone = await post({ lines: [{ h: "test-no-minimum", q: 1 }], ...adult });
  expect(alone.status).toBe(200);
  const withBeer = await post({ lines: [{ h: "test-no-minimum", q: 1 }, { h: "p0", q: 1 }], ...adult });
  expect(withBeer.status).toBe(400);
  expect(((await withBeer.json()) as { reason: string }).reason).toBe("min");
});

test("food, art and merch need no age check; anything with drink in it still does", async () => {
  // A deli item on its own: no date of birth asked, and no age declaration is put on the cart.
  const food = await post({ lines: [{ h: "test-no-minimum", q: 1 }] });
  expect(food.status).toBe(200);
  const cart = await lastCart();
  expect(cart?.attributes.some((a) => a.key === "age_declaration")).toBe(false);
  // The same basket with a beer in it needs the date of birth again.
  const mixed = await post({ lines: [{ h: "test-no-minimum", q: 1 }, { h: "p0", q: 7 }] });
  expect(mixed.status).toBe(400);
  expect(((await mixed.json()) as { reason: string }).reason).toBe("age");
  const mixedOk = await post({ lines: [{ h: "test-no-minimum", q: 1 }, { h: "p0", q: 7 }], ...adult });
  expect(mixedOk.status).toBe(200);
  expect((await lastCart())?.attributes.some((a) => a.key === "age_declaration")).toBe(true);
});
