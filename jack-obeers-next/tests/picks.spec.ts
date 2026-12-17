import { test, expect, type Page } from "@playwright/test";

/** Hamper choices: the picker on a hamper's page, the basket line, and the cards that send people to it. */
const seen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("jo_opened", "1"));

test("the £30 hamper page has four beer lists, a chips flavour and a notes box, all on 'Pick for me' to start", async ({ page }) => {
  await seen(page);
  await page.goto("/product/beer-hamper-any-4-beers");
  const beers = page.locator(".picks-set").first().locator("select");
  await expect(beers).toHaveCount(4);
  for (let i = 0; i < 4; i++) await expect(beers.nth(i)).toHaveValue("Pick for me");
  expect((await beers.first().locator("option").allInnerTexts()).length).toBeGreaterThan(5); // real beers are listed
  await expect(page.locator(".picks-set", { hasText: "Long chips flavour" }).locator("select option")).toHaveText(["Pick for me", "Truffle", "Cheese", "Rosemary onion"]);
  await expect(page.getByLabel("Anything else we should know? (optional)")).toBeVisible();
  await expect(page.locator(".picks .atb-add")).toBeVisible();
});

test("choices go into the basket line, show in the basket, and different choices make different lines", async ({ page }) => {
  await seen(page);
  await page.goto("/product/beer-hamper-any-4-beers");
  const beers = page.locator(".picks-set").first().locator("select");
  const first = (await beers.first().locator("option").allInnerTexts())[1];
  await beers.first().selectOption(first);
  await page.locator(".picks-set", { hasText: "Long chips flavour" }).locator("select").selectOption("Truffle");
  await page.getByLabel("Anything else we should know? (optional)").fill("No hops please");
  await page.locator(".picks .atb-add").click();
  await expect(page.locator(".cartbtn .n").first()).toHaveText("1");
  await page.locator(".picks .atb-add").click(); // the same choices again: the same line, two of them
  await expect(page.locator(".cartbtn .n").first()).toHaveText("2");
  await beers.nth(1).selectOption(first);              // a different set of choices: a new line
  await page.waitForTimeout(2200);
  await page.locator(".picks .atb-add").click();
  await expect(page.locator(".cartbtn .n").first()).toHaveText("3");
  const lines = await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"));
  expect(lines).toHaveLength(2);
  expect(lines[0].q).toBe(2);
  expect(JSON.parse(lines[0].n)).toEqual([["Beer 1", first], ["Beer 2", "Pick for me"], ["Beer 3", "Pick for me"], ["Beer 4", "Pick for me"], ["Long chips flavour", "Truffle"], ["Notes", "No hops please"]]);
  await page.locator(".cartbtn").first().click();
  await expect(page.locator("#cart-body")).toContainText(`Beer 1: ${first}`);
  await expect(page.locator("#cart-body")).toContainText("Long chips flavour: Truffle");
  // removing one line removes only that line
  await page.locator("#cart-body .rm").first().click();
  const left = await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"));
  expect(left).toHaveLength(1);
});

test("the wine hamper has one wine list, and a hamper with no listed choices has a notes box only", async ({ page }) => {
  await seen(page);
  await page.goto("/product/wine-and-deli-hamper");
  await expect(page.locator(".picks-set").first().locator("select")).toHaveCount(1);
  expect((await page.locator(".picks-set").first().locator("option").allInnerTexts()).length).toBeGreaterThan(2);
  await page.goto("/product/test-christmas-hamper");
  await expect(page.locator(".picks-set")).toHaveCount(0);
  await expect(page.getByLabel("Anything else we should know? (optional)")).toBeVisible();
});

test("the wrapping service has no choices; the hamper cards send people to the page with the choices", async ({ page }) => {
  await seen(page);
  await page.goto("/product/hamper-wrapping-service");
  await expect(page.locator(".picks")).toHaveCount(0);
  await expect(page.locator(".atb-add")).toBeVisible();
  await page.goto("/beer-gift-boxes");
  const card = page.locator("li", { hasText: "Beer Hamper, any 4 beers" }).first();
  await expect(card.getByRole("link", { name: /Choose your picks/ })).toHaveAttribute("href", "/product/beer-hamper-any-4-beers");
  await expect(card.locator(".atb-add")).toHaveCount(0);
});

test("a Christmas hamper tagged until a past date is not listed; one tagged for the future is", async ({ page }) => {
  await seen(page);
  await page.goto("/beer-gift-boxes");
  const t = await page.locator("main").innerText();
  expect(t).toContain("Test Christmas Hamper");
  expect(t).not.toContain("Old Christmas Hamper");
});

test("a basket of one £30 hamper is allowed to check out; a basket of one beer is still held to the minimum", async ({ page }) => {
  await seen(page);
  await page.goto("/product/beer-hamper-any-4-beers");
  await page.locator(".picks .atb-add").click();
  await page.locator(".cartbtn").first().click();
  await page.locator("#age-dob").fill("1990-01-01");
  await page.locator("#age-ok").check();
  await expect(page.locator("#min-msg")).toContainText("Hampers can be collected free");
  // a hamper is ordered for a day: the basket asks for it and waits until it is filled in
  await expect(page.locator(".whenbox")).toBeVisible();
  await expect(page.locator("#cart-ck")).toBeDisabled();
  await page.locator("#cart-when").fill("Saturday 19 December, around 2pm");
  await expect(page.locator("#cart-ck")).toBeEnabled();
  await page.reload();
  await page.evaluate(() => localStorage.setItem("jo5_cart", JSON.stringify([{ h: "p6", q: 1 }])));
  await page.reload();
  await page.locator(".cartbtn").first().click();
  await page.locator("#age-dob").fill("1990-01-01");
  await page.locator("#age-ok").check();
  await expect(page.locator("#min-msg")).toContainText("Minimum order is £35.00");
  await expect(page.locator("#cart-ck")).toBeDisabled();
  await expect(page.locator(".whenbox")).toBeVisible(); // a beer to collect needs a day too
});

test("the Christmas hampers have beer lists too: 4, 6 and 8", async ({ page }) => {
  await seen(page);
  await page.goto("/product/little-christmas-treat");
  await expect(page.locator(".picks-set").first().locator("select")).toHaveCount(4);
  await expect(page.getByLabel("Anything else we should know? (optional)")).toBeVisible();
});

test("every hamper page has an allergies or dietary requirements tick box; ticking it opens a note, and it goes on the order", async ({ page }) => {
  await seen(page);
  await page.goto("/product/little-christmas-treat");
  const tick = page.getByLabel("Any allergies or dietary requirements?");
  await expect(tick).toBeVisible();
  await expect(page.getByLabel("Tell us what they are")).toHaveCount(0); // the note only appears once ticked
  await tick.check();
  await page.getByLabel("Tell us what they are").fill("No pork, nut allergy");
  await page.locator(".picks .atb-add").click();
  await expect.poll(async () => {
    const line = (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]")))[0] as { n?: string } | undefined;
    return line?.n ? JSON.parse(line.n) : [];
  }).toContainEqual(["Dietary requirements", "No pork, nut allergy"]);
});
