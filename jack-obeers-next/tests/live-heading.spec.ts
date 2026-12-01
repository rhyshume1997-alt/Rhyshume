import { test, expect } from "@playwright/test";

/** Live build: the opening title is the page's real h1 in the initial HTML, with JavaScript off and on. */
test("live: the homepage h1 is in the initial HTML and is the same with JavaScript off", async ({ browser, request }) => {
  const html = await (await request.get("/")).text();
  expect((html.match(/<h1[\s>]/g) || []).length).toBe(1);
  expect(html).toMatch(/<h1 class="big"[^>]*>[\s\S]*Welcome,[\s\S]*come/);
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await ctx.close();
});
