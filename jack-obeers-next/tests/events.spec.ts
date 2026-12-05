import { test, expect, type Page } from "@playwright/test";

/** Events: one booking box with a dropdown, not a card per event. */
const seen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("jo_opened", "1"));

test("events are one booking box with a dropdown, and the events we know about are in it", async ({ page }) => {
  await seen(page);
  await page.goto("/events");
  await expect(page.locator(".hcard.event")).toHaveCount(1);
  const opts = await page.locator("#ev-pick option").allInnerTexts();
  expect(opts.some((o) => /Tasting Night 1/.test(o))).toBe(true);
  expect(opts.some((o) => /Tasting Night 3/.test(o))).toBe(true);
  expect(opts.join(" ")).not.toMatch(/Undated Sample Event|Expired Test Night/);
  expect(await page.locator("#ev-pick").getAttribute("id")).toBe("ev-pick");
  await expect(page.locator("label[for=ev-pick]")).toBeVisible();
});

test("choosing an event shows its date and price, and a ticket goes in the basket", async ({ page }) => {
  await seen(page);
  await page.goto("/events");
  const pick = page.locator("#ev-pick");
  await pick.selectOption({ label: (await page.locator("#ev-pick option", { hasText: "Tasting Night 2" }).innerText()) });
  const detail = page.locator(".event-detail");
  await expect(detail.locator("h2")).toHaveText("Tasting Night 2");
  await expect(detail).toContainText("£12.50 a ticket");
  await expect(detail).toContainText("2031");
  const before = Number((await page.locator(".cartbtn .n").first().innerText()) || 0);
  await detail.locator("[data-add]").click();
  await expect(page.locator(".cartbtn .n").first()).toHaveText(String(before + 1));
});

test("a link to one event chooses it", async ({ page }) => {
  await seen(page);
  await page.goto("/events#santa");
  await expect(page.locator("#ev-pick")).toHaveValue("santa");
  await expect(page.locator(".event-detail h2")).toHaveText(/Santa/);
});

test("the dropdown works from the keyboard", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "keyboard only");
  await seen(page);
  await page.goto("/events");
  await page.locator("#ev-pick").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator(".event-detail h2")).not.toHaveText("");
  await expect(page.locator("#ev-pick")).toBeFocused();
});
