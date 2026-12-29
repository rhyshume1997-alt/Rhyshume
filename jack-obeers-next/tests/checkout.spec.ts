import { expect, test } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";

/**
 * Shopify checkout handoff, tested safely: a separate copy of the site is BUILT with CHECKOUT_ENABLED=true (the Buy now and Buy tickets
 * buttons only render in such a build) and pointed at the FAKE Shopify (tests/fake-shopify.cjs), never a real store. The default preview
 * and live builds keep checkout OFF. No chargeable order is ever placed: the fake only records the cart it is given.
 * The fake answers cartCreate and keeps the lines it was given, so the test can read back exactly what would go to Shopify.
 */
const PORT = 3205;
const BASE = `http://localhost:${PORT}`;
const FAKE = "http://localhost:4470";
let server: ChildProcess;
let visitor = 0;

test.describe.configure({ mode: "serial" });

test.use({ baseURL: BASE });

test.beforeAll(async ({}, testInfo) => {
  testInfo.setTimeout(480_000);
  const env = { ...process.env, NEXT_DIST_DIR: ".next-checkout", CHECKOUT_ENABLED: "true", SHOPIFY_STORE_DOMAIN: "shop.test", SHOPIFY_STOREFRONT_TOKEN: "x", SHOPIFY_API_BASE: FAKE, POSTCODES_API: FAKE, TURNSTILE_ALLOW_TEST_KEYS: "true" };
  execFileSync("pnpm", ["build"], { env, stdio: "ignore", timeout: 420_000 });
  server = spawn("pnpm", ["start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE + "/")).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("checkout test server did not start");
});
test.afterAll(() => { server?.kill(); });

const post = (body: unknown, origin: string | null = BASE) =>
  fetch(BASE + "/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": `10.0.0.${++visitor}`, ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify({ when: "Saturday afternoon", ...(body as object) }) }); // every order carries the day it is wanted unless a test says otherwise; a new visitor each time, so the 8-a-minute limit does not interfere
const adult = { dob: "1990-01-01", ageConfirmed: true };
const lastCart = async () => (await fetch(FAKE + "/__last-cart")).json() as Promise<{ lines: { merchandiseId: string; quantity: number }[]; attributes: { key: string; value: string }[] } | null>;

test("checkout is off by default on the preview build", async ({ request }) => {
  const baseURL = "http://localhost:3202";
  const r = await request.post(`${baseURL}/api/checkout`, { headers: { Origin: baseURL }, data: { lines: [{ h: "p0", q: 1 }], ...adult } });
  expect(r.status()).toBe(503);
  expect((await r.json()).reason).toBe("off");
});

test("handoff: a valid basket becomes a Shopify cart and the customer is sent to Shopify's checkout URL", async () => {
  const hamper = await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants } } }" }) })).json();
  const nodes = hamper.data.products.nodes as { handle: string; title: string; variants: { nodes: { id: string }[] } }[];
  const beer = nodes.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  const r = await post({ lines: [{ h: beer.handle, q: 2 }], when: "Saturday 19 December, around 2pm", ...adult });
  expect(r.status).toBe(200);
  const j = await r.json();
  expect(j.ok).toBe(true);
  expect(j.url).toMatch(/^https:\/\/shop\.test\/checkouts\//);
  const cart = await lastCart();
  // the variant and quantity come from the site's own catalogue (Shopify's), the browser only names the product and a quantity
  expect(cart!.lines).toEqual([{ merchandiseId: beer.variants.nodes[0].id, quantity: 2 }]);
  expect(cart!.attributes.map((a) => a.key)).toContain("age_declaration"); // a record that the declaration was made, never the date of birth
  // the day the customer wants the hamper is on the cart, so the shop can read it on the order
  expect(cart!.attributes.find((a) => a.key.startsWith("Collection or delivery day"))?.value).toBe("Saturday 19 December, around 2pm");
});

test("a hamper cannot be checked out without the day it is wanted; other baskets are not asked", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  for (const when of [undefined, "", "  ", "a"]) {
    const r = await post({ lines: [{ h: beer.handle, q: 1 }], when, ...adult });
    expect(r.status, `when=${JSON.stringify(when)}`).toBe(400);
    expect((await r.json()).reason).toBe("when");
  }
  // control characters and tags are cleaned before the text reaches Shopify, and it is cut to 80 characters
  const ok = await post({ lines: [{ h: beer.handle, q: 1 }], when: "Friday <b>at</b>\n3pm " + "x".repeat(200), ...adult });
  expect(ok.status).toBe(200);
  const v = (await lastCart())!.attributes.find((a) => a.key.startsWith("Collection or delivery day"))!.value;
  expect(v.length).toBeLessThanOrEqual(80);
  expect(v).not.toMatch(/[<>\n]/);
});

test("handoff refuses: under the £35 minimum, no age declaration, under 18, foreign origin, sold out, empty", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const cheap = all.find((n) => /Salami beer sticks/i.test(n.title))!;
  const soldOut = all.find((n) => /SOLD OUT LAGER/i.test(n.title))!;
  expect((await (await post({ lines: [{ h: cheap.handle, q: 1 }], ...adult })).json()).reason).toBe("min");
  // The age check only applies to drink (food, art and merch need none), so the age refusals below use a beer.
  expect((await (await post({ lines: [{ h: "p0", q: 20 }], dob: "1990-01-01", ageConfirmed: false })).json()).reason).toBe("age");
  const kid = new Date(); kid.setFullYear(kid.getFullYear() - 16);
  expect((await (await post({ lines: [{ h: "p0", q: 20 }], dob: kid.toISOString().slice(0, 10), ageConfirmed: true })).json()).reason).toBe("age");
  expect((await post({ lines: [{ h: cheap.handle, q: 20 }], ...adult }, "https://evil.example")).status).toBe(403);
  expect((await (await post({ lines: [{ h: soldOut.handle, q: 20 }], ...adult })).json()).reason).toBe("unavailable");
  expect((await (await post({ lines: [], ...adult })).json()).reason).toBe("empty");
});

test("handoff with sizes: the chosen 1 litre variant is sent; a 250ml id or unknown id is refused, never swapped; no size named gives 500ml", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants } } }" }) })).json()).data.products.nodes as { handle: string; title: string; variants: { nodes: { id: string; title: string }[] } }[];
  const p = all.find((n) => /SIZE TEST DRAUGHT LAGER/i.test(n.title))!;
  const id = (t: string) => p.variants.nodes.find((v) => v.title === t)!.id;
  let r = await post({ lines: [{ h: p.handle, q: 4, v: id("1 litre") }], ...adult }); // 4 x 9.00 = 36, over the minimum
  expect((await r.json()).ok).toBe(true);
  expect((await lastCart())!.lines).toEqual([{ merchandiseId: id("1 litre"), quantity: 4 }]);
  r = await post({ lines: [{ h: p.handle, q: 7, v: id("250ml") }], ...adult }); // a size we do not sell online: refused, not swapped
  expect(r.status).toBe(409);
  expect((await r.json()).reason).toBe("unavailable");
  r = await post({ lines: [{ h: p.handle, q: 7, v: "gid://shopify/ProductVariant/1" }], ...adult });
  expect(r.status).toBe(409);
  r = await post({ lines: [{ h: p.handle, q: 7 }], ...adult }); // no size named: 500ml, the default
  expect((await r.json()).ok).toBe(true);
  expect((await lastCart())!.lines[0].merchandiseId).toBe(id("500ml"));
});

test("quantity: more than 24 of one item is refused (not cut), counted across lines, and a bad quantity is refused", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  for (const q of [25, 99, 0, -1, 1.5, "abc", null]) {
    const r = await post({ lines: [{ h: beer.handle, q }], ...adult });
    expect(r.status, `q=${String(q)}`).toBe(400);
    expect((await r.json()).reason).toBe("quantity");
  }
  // two lines for the same product add up: 13 + 12 = 25
  const r = await post({ lines: [{ h: beer.handle, q: 13 }, { h: beer.handle, q: 12 }], ...adult });
  expect((await r.json()).reason).toBe("quantity");
  // exactly 24 is fine
  expect((await (await post({ lines: [{ h: beer.handle, q: 24 }], when: "Saturday afternoon", ...adult })).json()).ok).toBe(true);
  expect((await lastCart())!.lines).toEqual([expect.objectContaining({ quantity: 24 })]);
  // more than 50 lines is refused, not trimmed
  const many = Array.from({ length: 51 }, () => ({ h: beer.handle, q: 1 }));
  expect((await post({ lines: many, ...adult })).status).toBe(400);
});

test("a basket with something that cannot be sold is refused whole, not quietly reduced", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  const gone = all.find((n) => /SOLD OUT LAGER/i.test(n.title))!;
  const r = await post({ lines: [{ h: beer.handle, q: 1 }, { h: gone.handle, q: 1 }], ...adult });
  expect(r.status).toBe(409);
  expect((await r.json()).reason).toBe("unavailable");
  expect((await post({ lines: [{ h: "no-such-product", q: 1 }], ...adult })).status).toBe(409);
});

const seen = (page: import("@playwright/test").Page) => page.addInitScript(() => sessionStorage.setItem("jo_opened", "1"));

test("Buy now is a button, not a Shopify link: there is no cart or checkout link anywhere on the site", async ({ page }) => {
  await seen(page);
  for (const path of ["/", "/beers", "/product/p6", "/beer-gift-boxes", "/events", "/draught-club"]) {
    await page.goto(path);
    const hrefs = await page.locator("a[href]").evaluateAll((els) => els.map((e) => e.getAttribute("href") || ""));
    expect(hrefs.filter((h) => /\/cart\/|\/checkouts?\/|myshopify\.com|shop\.test/.test(h)), path).toEqual([]);
  }
  await page.goto("/product/p6");
  const buy = page.locator("[data-buy]");
  await expect(buy).toHaveCount(1);
  expect(await buy.evaluate((e) => e.tagName)).toBe("BUTTON");
  // still visibly different from Add to basket
  const bg = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg("[data-buy]")).not.toBe(await bg(".atb-add"));
});

test("Buy now puts one in the website basket and opens it, and the minimum order and age checks still apply", async ({ page }) => {
  await seen(page);
  await page.goto("/product/p6");
  const url = page.url();
  await page.locator("[data-buy]").click();
  expect(page.url()).toBe(url); // it did not leave the site
  await expect(page.locator("#cart")).toHaveAttribute("open", "");
  await expect(page.locator(".cartbtn .n").first()).toHaveText("1");
  await expect(page.locator("#min-msg")).toContainText(/Minimum order is £35/);
  await expect(page.locator("#cart-ck")).toBeDisabled(); // £4.20 is under the minimum
  await page.keyboard.press("Escape");
  // a hamper is over the minimum; checkout still waits for the age declaration, then goes through the website's own route
  await page.goto("/");
  await page.locator("#hampers [data-buy]").first().click();
  await expect(page.locator("#cart-ck")).toBeDisabled();
  await page.locator("#age-dob").fill("1990-01-01");
  await page.locator("#age-ok").check();
  await expect(page.locator("#cart-ck")).toBeDisabled(); // and it waits for the day it is wanted
  await page.locator("#cart-when").fill("Saturday 19 December, around 2pm");
  await expect(page.locator("#cart-ck")).toBeEnabled();
  const sent: { lines: { h: string; q: number }[]; dob: string; ageConfirmed: boolean; when: string }[] = [];
  await page.route("**/api/checkout", async (route) => { sent.push(route.request().postDataJSON()); await route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, reason: "shopify" }) }); });
  await page.locator("#cart-ck").click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0].dob).toBe("1990-01-01");
  expect(sent[0].ageConfirmed).toBe(true);
  expect(sent[0].when).toBe("Saturday 19 December, around 2pm");
  expect(sent[0].lines.some((l) => l.q === 1)).toBe(true);
});

test("the basket stops at 24 of one item and says so, and an older bigger basket is brought down to 24", async ({ page }) => {
  await seen(page);
  await page.goto("/product/p6");
  const plus = page.getByRole("button", { name: /one more/i });
  for (let i = 0; i < 23; i++) await plus.click();
  await expect(page.locator(".atb-n")).toHaveText("24");
  await plus.click({ force: true });
  await expect(page.locator(".atb-msg")).toHaveText(/Up to 24 of each item per order/);
  await page.locator(".atb-add").click();
  await expect(page.locator(".atb-add")).toHaveAttribute("data-state", "added");
  await expect(page.locator(".cartbtn .n").first()).toHaveText("24");
  await expect(page.locator(".atb-add")).toHaveAttribute("data-state", "idle", { timeout: 4000 });
  await page.locator(".atb-add").click(); // a 25th: refused, the basket stays at 24
  await expect(page.locator(".atb-add")).toHaveAttribute("data-state", "error");
  await expect(page.locator(".atb-msg.bad")).toContainText(/already has 24/);
  expect(((await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))) as { q: number }[])[0].q).toBe(24);
  // a basket saved before the limit, holding 30, is brought down on load
  await page.evaluate(() => localStorage.setItem("jo5_cart", JSON.stringify([{ h: "p6", q: 30 }])));
  await page.reload();
  await expect(page.locator(".cartbtn .n").first()).toHaveText("24");
});

test("a refusal with a reason is explained in the basket, not hidden behind the pop in or call box", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  await page.locator("#hampers [data-buy]").first().click();
  await page.locator("#age-dob").fill("1990-01-01");
  await page.locator("#age-ok").check();
  await page.locator("#cart-when").fill("Saturday 19 December, around 2pm");
  for (const [status, reason, text] of [[409, "unavailable", /no longer available/], [400, "quantity", /over the limit of 24/], [429, "slow", /Too many tries/]] as const) {
    await page.route("**/api/checkout", (route) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify({ ok: false, reason }) }));
    await page.locator("#cart-ck").click();
    await expect(page.locator("#min-msg")).toContainText(text);
    await expect(page.locator("#demo-ck")).not.toHaveAttribute("open", "");
    await page.unroute("**/api/checkout");
  }
  // a real failure (Shopify unreachable) still shows the pop in or call box
  await page.route("**/api/checkout", (route) => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, reason: "shopify" }) }));
  await page.locator("#cart-ck").click();
  await expect(page.locator("#demo-ck")).toHaveAttribute("open", "");
});

test("the date of birth must be a clean real date and a believable age; nothing else is passed to Shopify", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  const lines = [{ h: beer.handle, q: 1 }];
  const soon = new Date(); soon.setUTCFullYear(soon.getUTCFullYear() - 17); // 17 years old
  for (const dob of ["1990-1-1", "19900101", "0001-01-01", "1850-01-01", "2000-02-31", "1990-01-01T00:00:00Z", "1990-01-01 ", "x'); DROP TABLE orders;--", "<script>1</script>", "", soon.toISOString().slice(0, 10), 19900101 as unknown as string, null as unknown as string]) {
    const r = await post({ lines, dob, ageConfirmed: true });
    expect(r.status, JSON.stringify(dob)).toBe(400);
    expect((await r.json()).reason).toBe("age");
  }
  expect((await post({ lines, dob: "1990-01-01", ageConfirmed: false })).status).toBe(400);
  const ok = await post({ lines, dob: "1990-01-01", ageConfirmed: true });
  expect((await ok.json()).ok).toBe(true);
  // the date was used to check the age and is NOT kept: see the privacy tests below
  expect((await lastCart())!.attributes.find((a) => a.key === "age_declared_dob")).toBeUndefined();
});

test("privacy: no date of birth, and no part of one, is saved on the Shopify cart; only a record that an 18+ declaration was made", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  const dob = "1985-03-04";
  const r = await post({ lines: [{ h: beer.handle, q: 1 }], dob, ageConfirmed: true });
  expect((await r.json()).ok).toBe(true);
  const cart = (await lastCart())!;
  const everything = JSON.stringify(cart);
  expect(everything).not.toContain(dob);
  expect(everything).not.toMatch(/1985|03-04|dob|birth/i);
  expect(cart.attributes.map((a) => a.key).sort()).toEqual(["Collection or delivery day (customer's request)", "age_declaration", "id_check"]); // the day wanted is the only other note
  const decl = cart.attributes.find((a) => a.key === "age_declaration")!.value;
  expect(decl).toMatch(/declared online on \d{4}-\d{2}-\d{2} that they are 18 or over/);
  expect(decl).toMatch(/not verified/i); // it does not claim proof of age
  expect(cart.attributes.find((a) => a.key === "id_check")!.value).toMatch(/Photo ID required at collection or delivery/);
  // a refused request (under 18) saves nothing either
  const kid = new Date(); kid.setUTCFullYear(kid.getUTCFullYear() - 16);
  await post({ lines: [{ h: beer.handle, q: 1 }], dob: kid.toISOString().slice(0, 10), ageConfirmed: true });
  expect(JSON.stringify(await lastCart())).not.toContain(kid.toISOString().slice(0, 10));
});

test("privacy: the browser keeps no date of birth after checkout is pressed (no storage, no cookie)", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  await page.locator("#hampers [data-buy]").first().click();
  await page.locator("#age-dob").fill("1985-03-04");
  await page.locator("#age-ok").check();
  await page.locator("#cart-when").fill("Saturday afternoon");
  await page.route("**/api/checkout", (route) => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ ok: false, reason: "shopify" }) }));
  await page.locator("#cart-ck").click();
  await expect(page.locator("#demo-ck")).toHaveAttribute("open", "");
  await page.reload();
  const kept = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie }));
  expect(kept).not.toMatch(/1985|03-04/);
  expect(await page.locator("#age-dob").inputValue()).toBe(""); // and the field is empty again after a reload
  // the basket tells the customer what happens to it
  await expect(page.locator("#cart")).toContainText("We use your date of birth once, to check you are 18 or over. We do not save it.");
});

test("the customer is only ever sent to a secure (https) Shopify address", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title } } }" }) })).json()).data.products.nodes as { handle: string; title: string }[];
  const beer = all.find((n) => /BEER HAMPER|Beer hamper/i.test(n.title))!;
  const r = await post({ lines: [{ h: beer.handle, q: 17 }], ...adult }); // the fake answers this one with an http:// address
  expect(r.status).toBe(502);
  expect((await r.json()).reason).toBe("shopify");
});


// ---------------------------------------------------------------------------------------------------------------------
// Hamper choices: which beers, the flavour and a note travel with the basket line to Shopify as line item properties.
// ---------------------------------------------------------------------------------------------------------------------
const picks = JSON.stringify([["Beer 1", "Ilkley Joshua Jane"], ["Beer 2", "Pick for me"], ["Long chips flavour", "Truffle"], ["Notes", "No hops please"]]);

test("a hamper's choices reach the Shopify cart as line item properties, and a plain line has none", async () => {
  let r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 2, n: picks }], ...adult }); // two, so the £35 minimum is met
  expect(r.status).toBe(200);
  const cart = (await lastCart())!;
  expect(cart.lines).toHaveLength(1);
  expect((cart.lines[0] as { attributes?: unknown }).attributes).toEqual([
    { key: "Beer 1", value: "Ilkley Joshua Jane" },
    { key: "Beer 2", value: "Pick for me" },
    { key: "Long chips flavour", value: "Truffle" },
    { key: "Notes", value: "No hops please" },
  ]);
  r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 2 }], ...adult });
  expect(r.status).toBe(200);
  expect((await lastCart())!.lines[0]).not.toHaveProperty("attributes");
});

test("hamper choices are checked: odd shapes are refused, control characters are cleaned, other products cannot carry them", async () => {
  for (const n of ["not json", "{}", JSON.stringify([["only one"]]), JSON.stringify([[1, 2]]), JSON.stringify(Array.from({ length: 20 }, (_, i) => [`k${i}`, "v"]))]) {
    const r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 1, n }], ...adult });
    expect(r.status, n).toBe(400);
    expect((await r.json()).reason).toBe("picks");
  }
  const r2 = await post({ lines: [{ h: "p0", q: 1, n: picks }], ...adult });
  expect(r2.status).toBe(400);
  expect((await r2.json()).reason).toBe("picks");
  const r3 = await post({ lines: [{ h: "wine-and-deli-hamper", q: 1, n: JSON.stringify([["Wine\u0007", "  Red\n\nwine  "]]) }], ...adult });
  expect(r3.status).toBe(200);
  expect(((await lastCart())!.lines[0] as { attributes?: unknown }).attributes).toEqual([{ key: "Wine", value: "Red wine" }]);
});

// ---------------------------------------------------------------------------------------------------------------------
// Hampers are collected for free: a basket of hampers is not held to the £35 minimum. Anything else still is.
// ---------------------------------------------------------------------------------------------------------------------
test("a single £30 hamper can be checked out; the wrapping service alone, or a hamper with a small extra, still hits the £35 minimum", async () => {
  let r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 1 }], ...adult });
  expect(r.status).toBe(200);
  r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 1 }, { h: "hamper-wrapping-service", q: 1 }], ...adult }); // £33.50, a hamper and its wrapping
  expect(r.status).toBe(200);
  r = await post({ lines: [{ h: "hamper-wrapping-service", q: 1 }], ...adult }); // £3.50, no real hamper
  expect(r.status).toBe(400);
  expect((await r.json()).reason).toBe("min");
  r = await post({ lines: [{ h: "beer-hamper-any-4-beers", q: 1 }, { h: "p6", q: 1 }], ...adult }); // £34.20, not only hampers
  expect(r.status).toBe(400);
  expect((await r.json()).reason).toBe("min");
});

test("the age box is hidden for an empty basket and shown once a drink is in it", async ({ page }) => {
  await seen(page);
  await page.goto("/product/p6");
  await page.evaluate(() => (document.querySelector("#cart") as HTMLDialogElement).showModal());
  await expect(page.locator(".agebox")).toBeHidden();
  await page.evaluate(() => (document.querySelector("#cart") as HTMLDialogElement).close());
  await page.locator("[data-buy]").click();
  await expect(page.locator("#cart")).toHaveAttribute("open", "");
  await expect(page.locator(".agebox")).toBeVisible();
});

test("any basket with something to collect or deliver needs a day, not only hampers", async () => {
  const all = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle title variants productType } } }" }) })).json()).data.products.nodes as { handle: string; title: string; productType: string }[];
  const beer = all.find((n) => n.productType === "Beer")!;
  const r = await post({ lines: [{ h: beer.handle, q: 10 }], when: undefined, ...adult });
  expect(r.status).toBe(400);
  expect((await r.json()).reason).toBe("when");
  const ok = await post({ lines: [{ h: beer.handle, q: 10 }], when: "Sunday 20 December, 3pm", ...adult });
  expect(ok.status).toBe(200);
  expect((await lastCart())!.attributes.find((a) => a.key.startsWith("Collection or delivery day"))?.value).toBe("Sunday 20 December, 3pm");
});

test("gift vouchers check out on their own with the chosen amount: no minimum, no age check, no collection day", async () => {
  const nodes = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle variants } } }" }) })).json()).data.products.nodes as { handle: string; variants: { nodes: { id: string }[] } }[];
  const gv = nodes.find((n) => n.handle === "gift-voucher")!;
  const v32 = gv.variants.nodes[1].id;
  const r = await post({ lines: [{ h: "gift-voucher", q: 1, v: v32 }], when: undefined }); // £32 is under the £35 minimum, and no day or date of birth is given
  expect(r.status).toBe(200);
  const cart = (await lastCart())!;
  expect(cart.lines).toEqual([{ merchandiseId: v32, quantity: 1 }]);
  expect(cart.attributes).toEqual([]);
});

test("a gift card or discount code typed in the basket goes to Shopify's cart; a bad one is refused with a reason", async () => {
  const nodes = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle variants } } }" }) })).json()).data.products.nodes as { handle: string; variants: { nodes: { id: string }[] } }[];
  const v = nodes.find((n) => n.handle === "gift-voucher")!.variants.nodes[0].id;
  const read = async () => (await (await fetch(FAKE + "/__last-cart")).json()) as { discountCodes: string[]; giftCardCodes: string[] };
  // a Shopify gift card code (16 letters and numbers, often written in groups of four) goes in as a gift card
  expect((await post({ lines: [{ h: "gift-voucher", q: 1, v }], code: "abcd efgh jkmn pqrs" })).status).toBe(200);
  expect(await read()).toMatchObject({ giftCardCodes: ["abcdefghjkmnpqrs"], discountCodes: [] });
  // anything else goes in as a discount code
  expect((await post({ lines: [{ h: "gift-voucher", q: 1, v }], code: "XMAS10" })).status).toBe(200);
  expect(await read()).toMatchObject({ discountCodes: ["XMAS10"], giftCardCodes: [] });
  // no code, no codes
  expect((await post({ lines: [{ h: "gift-voucher", q: 1, v }] })).status).toBe(200);
  expect(await read()).toMatchObject({ discountCodes: [], giftCardCodes: [] });
  // anything that is not plain letters, numbers, spaces or dashes is refused before it reaches Shopify
  const bad = await post({ lines: [{ h: "gift-voucher", q: 1, v }], code: "<script>x</script>" });
  expect(bad.status).toBe(400);
  expect((await bad.json()).reason).toBe("code");
});

test("a keezer order goes to Shopify with its choices and exactly its extras, and the delivery band must match the postcode", async () => {
  type N = { handle: string; variants: { nodes: { id: string; title: string }[] } };
  const nodes = (await (await fetch(FAKE, { method: "POST", body: JSON.stringify({ query: "{ products { nodes { handle variants } } }" }) })).json()).data.products.nodes as N[];
  const kz = nodes.find((n) => n.handle === "two-tap-keezer")!;
  const ex = nodes.find((n) => n.handle === "keezer-order-extras")!;
  const v = (t: string) => ex.variants.nodes.find((x) => x.title === t)!.id;
  const picks = (pc: string, del: string, inst: string, plan: string) => JSON.stringify([["Delivery postcode", pc], ["Delivery", del], ["Installation", inst], ["Service plan", plan]]);
  const local20 = "Local delivery – over 10 to 20 miles, £119 (subject to postcode confirmation)";
  // the right extras for a PA16 postcode (about 17 miles): delivery 10-20, installation, Essential 3 years
  let r = await post({ lines: [{ h: "two-tap-keezer", q: 1, n: picks("PA16 9XX", local20, "Yes, £49", "Essential Care – 3 years, £239") }, { h: "keezer-order-extras", q: 1, v: v("Delivery: Local delivery – over 10 to 20 miles") }, { h: "keezer-order-extras", q: 1, v: v("Professional installation") }, { h: "keezer-order-extras", q: 1, v: v("Essential Care – 3 years") }], when: undefined });
  expect(r.status).toBe(200);
  const cart = (await lastCart())!;
  expect(cart.lines.map((l) => l.merchandiseId)).toEqual([kz.variants.nodes[0].id, v("Delivery: Local delivery – over 10 to 20 miles"), v("Professional installation"), v("Essential Care – 3 years")]);
  expect(cart.attributes).toEqual([]);
  // a cheaper band than the postcode gives is refused
  r = await post({ lines: [{ h: "two-tap-keezer", q: 1, n: picks("EH1 1XX", local20, "No", "No service plan") }, { h: "keezer-order-extras", q: 1, v: v("Delivery: Local delivery – over 10 to 20 miles") }], when: undefined });
  expect(r.status).toBe(400);
  expect((await r.json()).reason).toBe("keezerBand");
  // missing or extra extras are refused, and extras never go on their own
  r = await post({ lines: [{ h: "two-tap-keezer", q: 1, n: picks("PA16 9XX", local20, "No", "No service plan") }], when: undefined });
  expect((await r.json()).reason).toBe("keezer");
  r = await post({ lines: [{ h: "keezer-order-extras", q: 1, v: v("Professional installation") }], when: undefined });
  expect((await r.json()).reason).toBe("keezer");
  // Premium Care for a far-away collection is refused; a ferry-only postcode can only collect
  r = await post({ lines: [{ h: "two-tap-keezer", q: 1, n: picks("EH1 1XX", "Collection from Milngavie, £0", "No", "Premium Care – 1 year, £199") }, { h: "keezer-order-extras", q: 1, v: v("Premium Care – 1 year") }], when: undefined });
  expect((await r.json()).reason).toBe("keezerBand");
  r = await post({ lines: [{ h: "two-tap-keezer", q: 1, n: picks("HS1 1XX", "Collection from Milngavie, £0", "No", "No service plan") }], when: undefined });
  expect(r.status).toBe(200);
});
