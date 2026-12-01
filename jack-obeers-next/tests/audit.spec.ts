import { test, expect, type Page } from "@playwright/test";

/** The refinements from the website audit (J-02 to J-09). Preview build, no purchases and no real form is submitted. */
const seen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("jo_opened", "1"));
const font = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).fontFamily.split(",")[0].replace(/"/g, "").trim());

test("J-02: a missing product 404 uses the same look, heading and body fonts as the FAQ, in the navigation and footer too", async ({ page }) => {
  const read = async (url: string) => {
    await page.goto(url);
    await expect(page.locator("html")).toHaveAttribute("data-look", "behind");
    return { h1: await font(page, "main h1"), body: await font(page, "main p"), nav: await font(page, "header .tab"), foot: await font(page, "footer p") };
  };
  const faq = await read("/faq");
  for (const url of ["/product/zz-no-such-product", "/no-such-page-at-all"]) expect(await read(url), url).toEqual(faq);
  expect(faq.h1).toBe("Gloock");
  expect(faq.body).toBe("Source Serif 4");
});

const LOOKS: [string, string][] = [["behind", ".bh-h1"], ["original", ".hero-copy .big"], ["classic", ".hero-copy .big"], ["backbar", ".bb-h1"], ["cinematic", ".cin-h1"]];
for (const [look, sel] of LOOKS) {
  test(`J-03: look "${look}": one h1 in the page source, one level 1 heading in the accessibility tree`, async ({ page, request }) => {
    const html = await (await request.get(`/?look=${look}`)).text();
    expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
    await seen(page);
    await page.goto(`/?look=${look}`);
    await page.waitForLoadState("load");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator(sel).first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(await page.locator(sel).first().innerText());
  });
}

for (const width of [360, 390]) {
  test(`J-04: quantity steppers and filter chips respond to a press just outside their drawn edge, and never to a neighbour's (${width}px)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    await seen(page);
    await page.goto("/beers");
    // quantity: the plus button's area reaches 2px past its left edge, which is still not the minus button
    const q = page.locator(".atb-q").first();
    const [minus, plus, out] = [q.locator(".atb-step").first(), q.locator(".atb-step").last(), q.locator(".atb-n")];
    const pb = (await plus.boundingBox())!, mb = (await minus.boundingBox())!;
    const hit = (x: number, y: number) => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.closest(".atb-step")?.getAttribute("aria-label") || e.className || e.tagName) : null; }, [x, y]);
    expect(await hit(pb.x - 2, pb.y + pb.height / 2)).toBe(await plus.getAttribute("aria-label"));
    expect(await hit(pb.x + pb.width / 2, pb.y - 2)).toBe(await plus.getAttribute("aria-label"));
    expect(await hit(mb.x + mb.width + 2, mb.y + mb.height / 2)).toBe(await minus.getAttribute("aria-label"));
    const mid = (mb.x + mb.width + pb.x) / 2; // the middle of the gap: the number, owned by neither button
    expect(await hit(mid, mb.y + mb.height / 2)).not.toMatch(/One (more|fewer)/);
    // a real tap at that edge adds exactly one
    await page.touchscreen.tap(pb.x - 1.5, pb.y + pb.height / 2);
    await expect(out.first()).toHaveText("2");
    // filter chips: 44px tall in effect, and a tap just above a chip selects that chip only
    const chips = page.locator("[role=group][aria-label^=\"Filter the\"] .seg-btn[aria-pressed]");
    const c = chips.nth(1), cb = (await c.boundingBox())!;
    expect(cb.height + 2 * 2.08).toBeGreaterThanOrEqual(43.5);
    await page.touchscreen.tap(cb.x + cb.width / 2, cb.y - 1.5);
    await expect(c).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[role=group][aria-label^=\"Filter the\"] .seg-btn[aria-pressed='true']")).toHaveCount(1);
    await ctx.close();
  });

  test(`J-05: standalone footer links are 44px rows and nothing overflows (${width}px)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    await seen(page);
    for (const url of ["/", "/events"]) {
      await page.goto(url);
      const heights = await page.locator("footer .tap, footer li a, footer .fine p a, .hours-note .tap").evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10));
      expect(heights.length).toBeGreaterThan(10);
      expect(Math.min(...heights), url).toBeGreaterThanOrEqual(43.9);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await ctx.close();
  });
}

test("J-05: ordinary links inside a sentence keep their size", async ({ page }) => {
  await page.goto("/draught-club");
  const h = await page.locator("main p a", { hasText: /call the shop/i }).first().evaluate((e) => e.getBoundingClientRect().height);
  expect(h).toBeLessThan(40);
});

test("J-06: every checkbox and radio sits inside its label, so the whole row works with a click or the keyboard; the second keezer choice is a full row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/keezer-hire");
  const unwrapped = await page.locator("input[type=checkbox], input[type=radio]").evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null && !e.closest("label")).length);
  expect(unwrapped).toBe(0);
  const radios = page.locator(".hire-mode label");
  for (let i = 0; i < (await radios.count()); i++) expect((await radios.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(43.9);
  // click on the words, not the box
  await radios.nth(1).locator("text=I will collect").click();
  await expect(radios.nth(1).locator("input")).toBeChecked();
  // keyboard: arrow moves the choice back
  await radios.nth(1).locator("input").focus();
  await page.keyboard.press("ArrowUp");
  await expect(radios.nth(0).locator("input")).toBeChecked();
  // newsletter consent (a checkbox): the words toggle it, and so does Space. Nothing is submitted.
  const label = page.locator("footer label").filter({ has: page.locator("input[name=consent]") });
  const box = label.locator("input");
  await label.locator("span").click();
  await expect(box).toBeChecked();
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
});

test("J-09: /favicon.ico is the brand mascot icon and the pages link an icon", async ({ page, request }) => {
  const r = await request.get("/favicon.ico");
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("icon");
  expect((await r.body()).length).toBeGreaterThan(1000);
  await page.goto("/");
  expect(await page.locator("link[rel~=icon]").count()).toBeGreaterThan(0);
});

/** J-03 round 2: the primary heading is real HTML. It does not depend on scripted ARIA for the default look, with JavaScript off or on. */
const levels = (page: Page) => page.evaluate(() => [...document.querySelectorAll("h1, h2, h3, h4, [role=heading]")].filter((e) => (e as HTMLElement).offsetParent !== null || getComputedStyle(e).position === "fixed").map((e) => Number(e.getAttribute("aria-level")) || Number(e.tagName.slice(1))));
const orderly = (ls: number[]) => ls[0] === 1 && ls.every((l, i) => i === 0 || l <= ls[i - 1] + 1);

test("J-03: homepage heading in the initial HTML, JavaScript off: one h1 that is the visible hero title, in a sensible order", async ({ browser, request }) => {
  const html = await (await request.get("/")).text();
  expect(html).toMatch(/<h1 class="bh-h1"[^>]*>[\s\S]*Welcome,[\s\S]*come on in/);
  expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Welcome,\s+come on in/);
  await expect(page.locator("h1")).toBeVisible();
  const ls = await levels(page);
  expect(orderly(ls), JSON.stringify(ls)).toBe(true);
  await ctx.close();
});

test("J-03: homepage heading, JavaScript on: the same single h1 and the same order, with no scripted role needed for it", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCount(1);
  expect(await page.locator("h1").getAttribute("role")).toBeNull();
  const ls = await levels(page);
  expect(orderly(ls), JSON.stringify(ls)).toBe(true);
});
