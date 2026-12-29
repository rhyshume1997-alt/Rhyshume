import { bannerShowing, holidayEnd } from "../src/lib/banner";
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { tapKind } from "../src/lib/tap-kind";
import { addressLineOf, directionsUrlOf, isBuiltInAddress } from "../src/lib/contact";
import { chipsFromText } from "../src/lib/find-chips";
import { tapsNotInShop } from "../src/components/TapBeers";

/** Rhys's design feedback: photo mounts, sponsors list, Ilkley card, and Jack the bull on the beer cards. Preview build. */
const seen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("jo_opened", "1"));
const mat = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); const a = getComputedStyle(e, "::after"); return { bg: c.backgroundColor, pad: parseFloat(c.paddingLeft), shadow: c.boxShadow !== "none", line: a.borderTopWidth, radius: c.borderTopLeftRadius }; });

test("every real photo has the same cream mount: the Ilkley picture matches the other framed pictures", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  const ref = await mat(page, ".photo-strip li:nth-child(2) .mount-pic"); // the home strip's variant "a" mount
  expect(ref.bg).toBe("rgb(251, 246, 234)");
  expect(ref.pad).toBeGreaterThan(8);
  await page.goto("/events");
  const il = await mat(page, ".ilkley-frame");
  expect(il.bg).toBe(ref.bg);
  expect(il.pad).toBeGreaterThan(8);
  expect(il.shadow).toBe(true);
  expect(il.line).toBe(ref.line);
  expect(il.radius).toBe(ref.radius);
});

for (const url of ["/", "/about"]) {
  test(`owners photo on ${url}: the supplied Michael and Tanya photo, one copy, with its caption; the old photo is gone`, async ({ page }) => {
    await seen(page);
    await page.goto(url);
    const fig = page.locator(".polaroid.about-people").first();
    await expect(fig.locator("figcaption")).toHaveText("Michael and Tanya, who run Jack O’Beers and Deli");
    expect(await fig.locator("img[alt^='Michael and Tanya']").getAttribute("src")).toContain("michael-and-tanya-shop");
    expect(await page.locator("img[src*='michael-and-tanya-1200']").count()).toBe(0);
    expect(await page.locator("img[src*='michael-and-tanya-shop']").count()).toBeGreaterThan(0);
    const photos = await page.locator("img[src*='michael-and-tanya-shop']").evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).currentSrc || e.getAttribute("src") || "")));
    expect(new Set(photos).size).toBe(1);
  });
}

for (const url of ["/sponsors", "/about"]) {
  test(`sponsors list on ${url}: one under the other, left aligned`, async ({ page }) => {
    await seen(page);
    await page.goto(url);
    const items = await page.locator(".sp-list li").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const t = (e.querySelector("b, a, img, span") || e).getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), h: Math.round(r.height), tx: Math.round(t.x) }; }));
    expect(items.length).toBeGreaterThan(1);
    expect(new Set(items.map((i) => i.x)).size).toBe(1);
    expect(new Set(items.map((i) => i.tx)).size).toBe(1);
    for (let i = 1; i < items.length; i++) expect(items[i].y).toBeGreaterThanOrEqual(items[i - 1].y + items[i - 1].h - 1);
  });
}

test("Ilkley card sits in the page column like the other blocks, not centred in the middle", async ({ page }) => {
  await seen(page);
  await page.goto("/events");
  const rects = await page.evaluate(() => { const r = (s: string) => { const b = document.querySelector(s)!.getBoundingClientRect(); return { x: Math.round(b.x), right: Math.round(b.right) }; }; return { ilkley: r(".ilkley"), enquiry: r(".enquiry"), wrap: r("main .cream .wrap") }; });
  expect(rects.ilkley.x).toBe(rects.wrap.x);
  expect(rects.ilkley.right).toBe(rects.wrap.right);
  expect(rects.enquiry.x).toBe(rects.wrap.x);
});

/** Jack: never over a word, always on the left of the glass facing right. */
const CARD_CHECK = () => {
  const out: string[] = [];
  const cards = [...document.querySelectorAll<HTMLElement>(".pg-grid .pg-card")].slice(0, 10);
  for (const c of cards) {
    const push = c.querySelector<HTMLElement>(".pg-push")!;
    const pr = push.getBoundingClientRect();
    if (!pr.width) { out.push("bull not drawn"); continue; }
    const gl = c.querySelector(".pg-glass")!.getBoundingClientRect();
    if (!(pr.left + pr.width / 2 < gl.left + gl.width / 2)) out.push("bull is not on the left of the glass");
    if (getComputedStyle(push).transform !== "matrix(-1, 0, 0, 1, 0, 0)") out.push("bull does not face right: " + getComputedStyle(push).transform);
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n as Text; if (!t.textContent?.trim()) continue;
      const el = t.parentElement!; if (el.closest(".vh, .pg-push, [hidden]") || getComputedStyle(el).visibility === "hidden") continue;
      const range = document.createRange(); range.selectNodeContents(t);
      for (const r of range.getClientRects()) {
        if (!r.width || !r.height) continue;
        const hit = !(r.right <= pr.left + 0.5 || r.left >= pr.right - 0.5 || r.bottom <= pr.top + 0.5 || r.top >= pr.bottom - 0.5);
        if (hit) out.push(`bull covers "${t.textContent!.trim().slice(0, 30)}"`);
      }
    }
  }
  return out;
};

for (const width of [1440, 1024, 768, 390, 360]) {
  test(`Jack never covers a word and always comes from the left, static (reduced motion) at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: 900 });
    await seen(page);
    await page.goto("/beers");
    expect(await page.evaluate(CARD_CHECK)).toEqual([]);
  });
}

for (const width of [1440, 1024, 768]) {
  for (const side of ["left half", "right half"]) {
    test(`Jack never covers a word and comes from the left when the pointer is on the ${side} of the card, animated at ${width}px`, async ({ page, isMobile }) => {
      test.skip(isMobile, "hover needs a mouse");
      await page.setViewportSize({ width, height: 900 });
      await seen(page);
      await page.goto("/beers");
      const n = Math.min(await page.locator(".pg-grid .pg-card").count(), 6);
      for (let i = 0; i < n; i++) {
        const card = page.locator(".pg-grid .pg-card").nth(i);
        await card.scrollIntoViewIfNeeded();
        const b = (await card.boundingBox())!;
        await page.mouse.move(b.x + b.width * (side === "left half" ? 0.2 : 0.8), b.y + Math.min(b.height / 2, 30), { steps: 4 });
        await page.waitForTimeout(450); // mid-animation
        const res = await page.evaluate(() => {
          const c = document.querySelector<HTMLElement>(".pg-grid .pg-card:hover");
          if (!c) return ["no hovered card"];
          const push = c.querySelector<HTMLElement>(".pg-push")!; const pr = push.getBoundingClientRect(); const gl = c.querySelector(".pg-glass")!.getBoundingClientRect();
          const bad: string[] = [];
          if (!pr.width) bad.push("bull not drawn");
          if (!(pr.left + pr.width / 2 < gl.left + gl.width / 2)) bad.push("not on the left");
          if (getComputedStyle(push).transform !== "matrix(-1, 0, 0, 1, 0, 0)") bad.push("not facing right");
          const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
          for (let t = w.nextNode(); t; t = w.nextNode()) { const x = t as Text; if (!x.textContent?.trim() || x.parentElement!.closest(".vh, .pg-push")) continue; const rg = document.createRange(); rg.selectNodeContents(x); for (const r of rg.getClientRects()) if (r.width && !(r.right <= pr.left + 0.5 || r.left >= pr.right - 0.5 || r.bottom <= pr.top + 0.5 || r.top >= pr.bottom - 0.5)) bad.push(`covers "${x.textContent!.trim().slice(0, 24)}"`); }
          return bad;
        });
        expect(res, `card ${i}`).toEqual([]);
      }
    });
  }
}

test("a basket line for a product that is no longer on sale is dropped, not counted as an empty basket", async ({ page }) => {
  await page.goto("/beers");
  await page.evaluate(() => localStorage.setItem("jo5_cart", JSON.stringify([{ h: "gone-product-1", q: 5 }, { h: "gone-product-2", q: 3 }])));
  await page.goto("/beers");
  await expect(page.locator("[data-count]").first()).toHaveText("0");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))).toEqual([]);
});

test("the round minus and plus buttons sit fully inside the quantity pill with equal room on both sides", async ({ page }) => {
  for (const url of ["/beers", "/product/vault-city-brewing-iron-brew-sour-of-scotland-sour-abv-4-8", "/"]) {
    await page.goto(url);
    const pill = page.locator(".atb-q:visible").first();
    if (!(await pill.count())) continue;
    const p = (await pill.boundingBox())!;
    const [a, b] = [await pill.locator(".atb-step").first().boundingBox(), await pill.locator(".atb-step").last().boundingBox()];
    for (const s of [a!, b!]) {
      expect(s.x, url).toBeGreaterThanOrEqual(p.x + 2);
      expect(s.x + s.width, url).toBeLessThanOrEqual(p.x + p.width - 2);
      expect(s.y, url).toBeGreaterThanOrEqual(p.y + 2);
      expect(s.y + s.height, url).toBeLessThanOrEqual(p.y + p.height - 2);
    }
    expect(Math.abs(a!.x - p.x - (p.x + p.width - (b!.x + b!.width))), url).toBeLessThanOrEqual(2);
  }
});

test("every drink on the tap list is also on its own range page (Beers, Ciders or Wines), and an owner's tap change refreshes them", async ({ page }) => {
  await page.goto("/on-tap");
  const onTap = (await page.locator(".ot-name").allTextContents()).map((s) => s.trim()).filter(Boolean);
  expect(onTap.length).toBeGreaterThan(0);
  const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
  let everything = "";
  for (const url of ["/beers", "/ciders", "/wines"]) {
    await page.goto(url);
    everything += norm(await page.locator("main").innerText());
    await expect(page.locator("#on-tap-beers [data-add], #on-tap-beers .atb, #on-tap-ciders .atb, #on-tap-wines .atb")).toHaveCount(0); // information only
  }
  for (const n of onTap) expect(everything.includes(norm(n)), `${n} should be on its range page`).toBe(true);
  await page.goto("/beers");
  await expect(page.locator("#on-tap-beers")).toContainText("Beer on tap right now");
  await page.goto("/ciders");
  await expect(page.locator("#on-tap-ciders")).toContainText("Cider on tap right now"); // the raspberry cider tap is a cider, not a beer
  await expect(page.locator("#on-tap-ciders")).toContainText("Cider with Raspberry");
  await page.goto("/beers");
  await expect(page.locator("#on-tap-beers")).not.toContainText("Cider with Raspberry");
  const actions = fs.readFileSync("src/app/owners/actions.ts", "utf8");
  const saveTap = actions.slice(actions.indexOf("export async function saveTap"), actions.indexOf("export async function saveTap") + 3500);
  expect(saveTap).toContain('revalidatePath("/on-tap")');
  expect(saveTap).toContain('["/beers", "/ciders", "/wines"]');
});

test("the owners tap form makes the owner pick Beer, Cider or Wine, and that choice decides the range page", () => {
  // the choice always wins over the wording; older taps with none are sorted by their words
  expect(tapKind({ name: "Rosé Pale Ale", style: "", kind: "beer" })).toBe("beer");
  expect(tapKind({ name: "House Red", style: "", kind: "wine" })).toBe("wine");
  expect(tapKind({ name: "Dry One", style: "", kind: "cider" })).toBe("cider");
  expect(tapKind({ name: "Cider with Raspberry", style: "" })).toBe("cider");
  expect(tapKind({ name: "Waterpistol", style: "Juicy Pale Ale" })).toBe("beer");
  expect(tapKind({ name: "Anything", style: "", kind: "nonsense" })).toBe("beer");
  const forms = fs.readFileSync("src/app/owners/forms.tsx", "utf8");
  const tapForm = forms.slice(forms.indexOf("export function TapForm"), forms.indexOf("export function TapForm") + 4000);
  expect(tapForm).toMatch(/<select[^>]*name="kind"[^>]*required/);
  for (const v of ["beer", "cider", "wine"]) expect(tapForm).toContain(`value="${v}"`);
  const actions = fs.readFileSync("src/app/owners/actions.ts", "utf8");
  const saveTap = actions.slice(actions.indexOf("export async function saveTap"), actions.indexOf("export async function saveTap") + 3500);
  expect(saveTap).toContain("isTapKind(kindRaw)"); // a tap cannot be saved without a type
  expect(saveTap).toMatch(/kind: kindRaw/); // and the type is stored
  const store = fs.readFileSync("src/lib/settings-store.ts", "utf8");
  expect(store).toMatch(/isTapKind\(t\.kind\)/); // and survives cleaning
  // a fridge product is added with a required type that also decides its page
  const pf = forms.slice(forms.indexOf("export function ProductForm"), forms.indexOf("export function ProductForm") + 1500);
  expect(pf).toMatch(/name="type" required/);
});

test("the owners product list warns when a live product has a type the website does not list", () => {
  const page = fs.readFileSync("src/app/owners/page.tsx", "utf8");
  expect(page).toMatch(/categoryOf\(r\.type\) === "other"/);
  expect(page).toContain("Not shown on the website");
});

test("no page or component uses the fixed phone, email or address, so an owners Contact change shows everywhere", () => {
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  const allowed = ["src/lib/site.ts", "src/lib/brand.ts", "src/lib/contact.ts", "src/lib/faq.ts", "src/lib/schema.ts", "src/lib/settings-store.ts"];
  const bad = walk("src").filter((f) => !allowed.includes(f)).filter((f) => /import \{[^}]*\b(PHONE|PHONE_HREF|EMAIL|ADDRESS|ADDRESS_LINE|DIRECTIONS_URL)\b[^}]*\} from "@\/lib\/site"/.test(fs.readFileSync(f, "utf8")));
  expect(bad).toEqual([]);
});

test("Find me a beer also points at beers on the tap list, using only words from their own description", async ({ page }) => {
  expect(chipsFromText("Smooth, creamy dark stout with roasted malt, coffee and cocoa notes.")).toEqual(["dark"]);
  expect(chipsFromText("Smooth and creamy.")).toEqual([]); // nothing is made up
  expect(chipsFromText("Darkroom lager")).toEqual([]); // whole words only
  await page.goto("/beers");
  await page.locator(".find > summary").click();
  await page.locator(".find-q button", { hasText: "Dark" }).click();
  const tapPick = page.locator(".find-pick", { hasText: "On tap" }).first();
  await expect(tapPick).toBeVisible();
  await expect(tapPick.locator(".atb")).toHaveCount(0); // a tap is not bought with the basket
  await expect(tapPick).toContainText("Why");
});

test("tap lists survive whatever the owners enter: duplicate names, no ABV, nothing at all", () => {
  const read = (f: string) => fs.readFileSync(f, "utf8");
  const tapBeers = read("src/components/TapBeers.tsx"), onTap = read("src/app/on-tap/page.tsx");
  expect(tapBeers).not.toMatch(/key=\{t\.name\}/); // two taps with the same name must not collide
  expect(onTap).not.toMatch(/key=\{t\.name\}/);
  expect(tapBeers).toMatch(/t\.abv > 0/); // an unknown ABV is hidden, never shown as 0%
  expect(onTap).toMatch(/t\.abv > 0/);
  expect(onTap).toContain("list.length === 0"); // an empty tap list says so
  expect(tapsNotInShop([], ["Anything"])).toEqual([]);
  const dup = { name: "Same", brewery: "", style: "", abv: 4, p250: null, p500: null, p1000: null, desc: "", deliver: true, takeaway: true };
  expect(tapsNotInShop([dup, dup], [])).toHaveLength(2);
  expect(tapsNotInShop([dup], ["Same Name Lager"])).toHaveLength(0); // already sold in Shopify, listed once
});

test("the owners Contact form has the shop address, it is saved and cleaned, and the directions link follows it", () => {
  const forms = fs.readFileSync("src/app/owners/forms.tsx", "utf8");
  for (const n of ["street", "town", "postcode"]) expect(forms).toContain(`name="${n}"`);
  const actions = fs.readFileSync("src/app/owners/actions.ts", "utf8");
  expect(actions).toContain('street: g("street") || null');
  expect(actions).toContain("street: null, town: null, postcode: null"); // Reset puts the original address back
  const a = { street: "1 High Street", town: "Glasgow", postcode: "G1 1AA" };
  expect(addressLineOf(a)).toBe("1 High Street, Glasgow, G1 1AA");
  expect(directionsUrlOf(a)).toContain(encodeURIComponent("1 High Street, Glasgow, G1 1AA"));
  expect(isBuiltInAddress(a)).toBe(false);
});

test("the count on each range and on the home tile counts the shop's own products plus the taps", async ({ page }) => {
  for (const [url, id, word] of [["/beers", "on-tap-beers", "beers"], ["/ciders", "on-tap-ciders", "ciders"], ["/wines", "on-tap-wines", "wines"]]) {
    await page.goto(url);
    const count = page.locator(".pg-count");
    const t = (await count.innerText()).trim();
    const m = /^(\d+) \w+: (\d+) in the shop, (\d+) on tap/.exec(t);
    if (!m) { await expect(page.locator(`#${id}`), `${url}: no taps, so no on-tap count`).toHaveCount(0); continue; }
    expect(Number(m[1]), `${url} total`).toBe(Number(m[2]) + Number(m[3]));
    await expect(count.locator("a")).toHaveAttribute("href", `#${id}`);
    expect(await page.locator(`#${id} li.tap-card`).count(), `${url} tap cards`).toBe(Number(m[3]));
    // the home page tile shows the same total
    await page.goto("/");
    await expect(page.locator(".tile-n", { hasText: word }).first(), `home tile for ${word}`).toContainText(`${m[1]} ${word}`);
  }
});

test("the home page range panels list the taps too, for beer, cider and wine", async ({ page }) => {
  await page.goto("/");
  for (const [kind, id] of [["beer", "on-tap-beers"], ["cider", "on-tap-ciders"], ["wine", "on-tap-wines"]]) {
    await page.locator(`.sh-item[data-kind="${kind}"]`).first().click();
    const panel = page.locator("#range-panel");
    await expect(panel).toBeVisible();
    const n = await panel.locator(`#${id} li.tap-card`).count();
    const count = (await panel.locator(".pg-count").innerText()).trim();
    const m = /on tap/.test(count) ? /(\d+) on tap/.exec(count) : null;
    expect(m ? Number(m[1]) : 0, `${kind}: the count says as many on tap as the panel lists`).toBe(n);
  }
});

test("tapping a link in the phone menu closes the menu and the button goes back to Menu", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the Menu button only exists on a phone");
  await page.goto("/");
  const btn = page.locator("#menubtn");
  // the page script must be running before the button responds, so keep pressing until it opens
  await expect(async () => { if (!/Close/.test((await btn.innerText()) || "")) await btn.click(); await expect(btn).toContainText("Close", { timeout: 1000 }); }).toPass({ timeout: 15000 });
  await page.locator('button[data-drop]').first().click();
  await page.locator("#d-shop a", { hasText: "Click & collect" }).click();
  await expect(btn).toContainText("Menu");
  await expect(btn).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#tabs")).not.toHaveClass(/open/);
});

test("the narrow-window menu shows its first item and every item can be scrolled into view", async ({ page }) => {
  for (const [w, h] of [[353, 930], [390, 700], [421, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 1400));
    await page.locator("#menubtn").click();
    await page.locator("button[data-drop]").first().click();
    const tabs = page.locator("#tabs");
    const tb = (await tabs.boundingBox())!;
    // the Shop button and the first item are inside the menu box, not pushed above it
    const shop = (await page.locator("button[data-drop]").first().boundingBox())!;
    const first = (await page.locator("#d-shop a").first().boundingBox())!;
    expect(shop.y, `${w}x${h} Shop button`).toBeGreaterThanOrEqual(tb.y - 1);
    expect(first.y, `${w}x${h} first item`).toBeGreaterThanOrEqual(tb.y - 1);
    expect(tb.y + tb.height, `${w}x${h} menu stays on screen`).toBeLessThanOrEqual(h);
    // every item can be reached by scrolling the menu
    for (const a of await page.locator("#d-shop a").all()) {
      await a.scrollIntoViewIfNeeded();
      const b = (await a.boundingBox())!;
      expect(b.y, `${w}x${h} item top`).toBeGreaterThanOrEqual(tb.y - 1);
      expect(b.y + b.height, `${w}x${h} item bottom`).toBeLessThanOrEqual(tb.y + tb.height + 1);
    }
  }
});

test("on a wide screen the Shop dropdown stays inside the window and scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 640 });
  await page.goto("/");
  await page.locator("button[data-drop]").first().click();
  const d = (await page.locator("#d-shop").boundingBox())!;
  expect(d.y + d.height).toBeLessThanOrEqual(640);
  expect(await page.locator("#d-shop").evaluate((e) => getComputedStyle(e).overflowY)).toBe("auto");
});

test("the home shelf tiles line up: same label height and same wooden edge, with or without a count", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const tops = await page.locator(".shelf-row .sh-item .sh-label").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  const heights = await page.locator(".shelf-row .sh-item .sh-label").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
  expect(new Set(tops).size, `label tops ${tops}`).toBe(1);
  expect(new Set(heights).size, `label heights ${heights}`).toBe(1);
});

test("the home shelf is one continuous wooden edge: the tiles add up to exactly the height of the full-width shelf and paint nothing of their own", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const r = await page.evaluate(() => {
    const bar = document.querySelector(".tiles-sec .bar") as HTMLElement;
    const after = getComputedStyle(bar, "::after");
    const item = document.querySelector(".tiles-sec .sh-item") as HTMLElement;
    const before = getComputedStyle(item, "::before");
    const label = getComputedStyle(item.querySelector(".sh-label") as HTMLElement);
    const lab = (item.querySelector(".sh-label") as HTMLElement).getBoundingClientRect().height;
    return { shelf: parseFloat(after.height), border: parseFloat(after.borderBottomWidth), lip: parseFloat(before.height), lab, lipBg: before.backgroundImage, labBg: label.backgroundImage, labBgColor: label.backgroundColor };
  });
  expect(r.lipBg).toBe("none");
  expect(r.labBg).toBe("none");
  expect(r.labBgColor).toBe("rgba(0, 0, 0, 0)");
  expect(Math.abs(r.lip + r.lab - r.shelf), `lip ${r.lip} + label ${r.lab} vs shelf ${r.shelf}`).toBeLessThanOrEqual(2);
});

test("the shop is emailed, quickly and without ever blocking a checkout, when a basket is sent to payment, and the email says it is not paid", () => {
  const route = fs.readFileSync("src/app/api/checkout/route.ts", "utf8");
  expect(route).toContain("notifyOwners(");
  expect(route).toContain("This is NOT a paid order yet");
  expect(route).toMatch(/setTimeout\(r, 3000\)/); // never waits more than 3 seconds
  expect(route).toMatch(/catch \(e\) \{ console\.error\("shop email failed"/); // a failure is logged, never shown to the customer
});

test("gift vouchers: a home tile, a page of amounts, the Shop menu, and a basket that needs no day, age check or minimum", async ({ page }) => {
  await page.goto("/");
  const tile = page.locator('.sh-item[data-kind="vouchers"]');
  await expect(tile).toHaveAttribute("href", "/gift-vouchers");
  await expect(tile).toContainText("Gift Vouchers");
  await expect(tile).toContainText("5 amounts");
  expect(await page.locator('#d-shop a[href="/gift-vouchers"]').count()).toBe(1);
  await page.goto("/gift-vouchers");
  await expect(page.locator(".voucher-card")).toHaveCount(5);
  await expect(page.locator(".voucher-card").first()).toContainText("£16 gift voucher");
  await expect(page.locator(".voucher-card").last()).toContainText("£80 gift voucher");
  await page.locator(".voucher-card").first().locator(".atb-add").click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))).length).toBe(1);
  const line = (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]")))[0] as { h: string; v?: string };
  expect(line.h).toBe("gift-voucher");
  expect(line.v).toBeTruthy();
  await page.locator(".cartbtn").first().click();
  await expect(page.locator("#cart-body")).toContainText("£16");
  await expect(page.locator(".whenbox")).toBeHidden(); // emailed, so no collection day
  await expect(page.locator(".agebox")).toBeHidden(); // not alcohol
  await expect(page.locator("#min-msg")).toContainText("Gift vouchers are emailed");
  await expect(page.locator("#cart-ck")).toBeEnabled(); // £16 is under the £35 minimum, but vouchers are not held to it
});

test("the owners can set up gift vouchers at £16 to £80 and change, add or remove amounts; a changed price changes its label too", () => {
  const lib = fs.readFileSync("src/lib/product-prices.ts", "utf8");
  expect(lib).toContain('STARTER_VOUCHER_AMOUNTS = ["16.00", "32.00", "48.00", "64.00", "80.00"]');
  expect(lib).toMatch(/giftCard: true/); // a real Shopify gift card, so Shopify emails the code
  expect(lib).toMatch(/setVoucherAmount[\s\S]*optionValues: \[\{ optionName: OPTION, name: voucherLabel\(price\) \}\]/);
  const page = fs.readFileSync("src/app/owners/page.tsx", "utf8");
  expect(page).toContain('data-own="gift-vouchers"');
  expect(page).toContain("<VoucherSetupForm />");
  expect(fs.readFileSync("src/app/owners/owners-desk.tsx", "utf8")).toContain('{ id: "gift-vouchers", label: "Gift vouchers" }');
});

test("on a phone, the lower shelf (tickets, card, vouchers) lines up even though one title needs two lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const tops = await page.locator(".shelf-row > li:nth-child(n+4) .sh-label").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(tops.length).toBe(3);
  expect(new Set(tops).size, `label tops ${tops}`).toBe(1);
});

test("the basket has a gift card or discount code box, and the gift voucher page says where codes can be spent", async ({ page }) => {
  await page.goto("/gift-vouchers");
  await expect(page.locator("main")).toContainText("type it in the basket, or on the payment page");
  await page.locator(".voucher-card").first().locator(".atb-add").click();
  await page.locator(".cartbtn").first().click();
  await expect(page.getByLabel("Gift card or discount code (optional)")).toBeVisible();
});

test("the owners' top banner shows below the header, is not covered by it, and the page makes room for it", async ({ page }) => {
  await page.goto("/beers");
  await page.evaluate(() => { const d = document.createElement("div"); d.className = "site-banner"; d.setAttribute("role", "status"); d.textContent = "Open Christmas Day"; document.body.prepend(d); });
  const r = await page.evaluate(() => {
    const b = document.querySelector(".site-banner")!.getBoundingClientRect();
    const h = document.querySelector("header.hdr")!.getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return { bTop: b.top, bBottom: b.bottom, hBottom: h.bottom, onTop: !!hit && hit.classList.contains("site-banner"), mainPad: parseFloat(getComputedStyle(document.querySelector("main")!).paddingTop) };
  });
  expect(r.bTop).toBeGreaterThanOrEqual(r.hBottom - 2); // starts where the header ends
  expect(r.onTop).toBe(true); // nothing is drawn over it
  expect(r.mainPad).toBeGreaterThan(30); // the page moved down to make room
  await page.evaluate(() => window.scrollTo(0, 1500));
  const stillThere = await page.evaluate(() => { const b = document.querySelector(".site-banner")!.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; });
  expect(stillThere).toBe(true); // and it stays in view while scrolling
});

test("on a phone the lower shelf is level with five tiles too, even when Event Tickets has no count", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // the live shop can have no events: hide the voucher tile and blank the events count to match it
  await page.evaluate(() => { document.querySelector('.sh-item[data-kind="vouchers"]')?.closest("li")?.remove(); const n = document.querySelector('.sh-item[data-kind="events"] .tile-n'); if (n) n.textContent = ""; });
  await expect(page.locator('.sh-item[data-kind="vouchers"]')).toHaveCount(0);
  const box = async (k: string) => page.locator(`.sh-item[data-kind="${k}"] .sh-label`).evaluate((e) => [Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().height)]);
  const [ev, sub] = [await box("events"), await box("subs")];
  expect(ev, JSON.stringify({ ev, sub })).toEqual(sub);
});

test("keezers for sale: Michael's details, delivery priced from the postcode, and extras paid online on the same deposit terms", async ({ page }) => {
  await page.goto("/keezers");
  const main = page.locator("main");
  for (const t of ["5-Year Warranty Included", "Mainland UK Delivery", "Free Collection from Milngavie", "Professional Installation Available", "Optional Annual Service Plans", "Dedicated Technical Support", "£1,495", "About 6 weeks", "130 cm × 80 cm × 86 cm (height)", "free year of base membership"]) await expect(main).toContainText(t);
  await expect(main).not.toContainText("£4.99");
  await expect(page.locator(".kz-pay")).toHaveCount(0);
  await expect(page.getByLabel("Professional Installation – £49")).toBeDisabled();
  // the postcode decides the band: Edinburgh is standard UK, so local bands and Premium Care close
  await page.getByLabel("Delivery postcode").fill("EH1 1XX");
  await expect(main).toContainText("Standard mainland UK delivery. We confirm the charge by road distance");
  await expect(page.getByLabel("Local delivery – up to 10 miles")).toBeDisabled();
  await page.getByLabel("Standard mainland UK delivery").check();
  await expect(page.getByLabel("Premium Care – 1 year")).toBeDisabled();
  // an island postcode: collection only
  await page.getByLabel("Delivery postcode").fill("HS1 1XX");
  await expect(main).toContainText("quote delivery to this postcode individually");
  await expect(page.getByLabel("Standard mainland UK delivery")).toBeDisabled();
  await expect(page.getByLabel("Collection from Milngavie")).toBeChecked();
  // PA16 is about 17 miles: local 10-20, with installation and Essential Care for 3 years
  await page.getByLabel("Delivery postcode").fill("pa16 9xx");
  await expect(main).toContainText("Local delivery – over 10 to 20 miles. We confirm");
  await page.getByLabel("Local delivery – over 10 to 20 miles").check();
  await page.getByLabel("Professional Installation – £49").check();
  await page.getByLabel("Essential Care – 3 years").check();
  await expect(page.locator(".kz-sum")).toContainText("Total£1,902"); // 1495 + 119 + 49 + 239
  await expect(page.locator(".kz-pay")).toHaveText("Pay 50% deposit (£951)");
  await page.locator(".kz-pay").click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))).map((l: { h: string }) => l.h)).toEqual(["two-tap-keezer", "keezer-order-extras", "keezer-order-extras", "keezer-order-extras"]);
  const first = (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]")))[0] as { n: string };
  expect(JSON.parse(first.n).slice(0, 8)).toEqual([["Delivery postcode", "PA16 9XX"], ["Delivery", "Local delivery – over 10 to 20 miles, £119 (subject to postcode confirmation)"], ["Installation", "Yes, £49"], ["Service plan", "Essential Care – 3 years, £239"], ["Keezer price", "£1,495"], ["Order total", "£1,902"], ["Paid now (deposit)", "£951"], ["Balance due before delivery", "£951"]]);
  await page.locator(".cartbtn").first().click();
  await expect(page.locator("#cart")).toContainText("£951.00");
  await expect(page.locator(".whenbox")).toBeHidden();
  await expect(page.locator(".agebox")).toBeHidden();
  await expect(page.locator("#cart-ck")).toBeEnabled();
  expect(await page.locator("#d-keezers a").count()).toBe(7);
});

test("a care plan link preselects the plan, and every keezer page links to the others", async ({ page }) => {
  await page.goto("/keezers?plan=premium-3");
  await expect(page.getByLabel("Premium Care – 3 years")).toBeChecked();
  for (const path of ["/keezers/delivery-installation", "/keezers/warranty", "/keezers/care-plans", "/keezers/book-a-service", "/keezers/faq"]) {
    const r = await page.goto(path);
    expect(r?.status(), path).toBe(200);
    await expect(page.locator(".kz-nav a")).toHaveCount(6);
    await expect(page.locator(`.kz-nav a[aria-current="page"]`)).toHaveAttribute("href", path);
  }
});

test("the owners can edit every keezer sale detail, and saving keeps the Shopify deposit price in step", () => {
  const form = fs.readFileSync("src/app/owners/forms.tsx", "utf8");
  for (const n of ["name", "price", "depositPercent", "leadWeeks", "warrantyYears", "description", "membership", "delivery"]) expect(form).toContain(`"${n}"`);
  const actions = fs.readFileSync("src/app/owners/actions.ts", "utf8");
  expect(actions).toMatch(/saveKeezerSale[\s\S]*setVariantPrice\(existing\.id, existing\.variants\[0\]\.id, deposit\)/);
  expect(fs.readFileSync("src/app/owners/page.tsx", "utf8")).toContain('data-own="keezer-sales"');
  expect(fs.readFileSync("src/app/owners/owners-desk.tsx", "utf8")).toContain('{ id: "keezer-sales", label: "Keezer sales" }');
});

test("the basket's delivery note fits what is in it: none for gift vouchers, a UK quote note for a keezer", async ({ page }) => {
  await page.goto("/gift-vouchers");
  await page.locator(".voucher-card").first().locator(".atb-add").click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))).length).toBe(1);
  await page.locator(".cartbtn").first().click();
  await expect(page.locator("#cart")).not.toContainText("to deliver locally");
  await expect(page.locator("#cart")).not.toContainText("Local delivery is");
  await page.evaluate(() => localStorage.removeItem("jo5_cart"));
  await page.goto("/keezers");
  await page.getByLabel("Delivery postcode").fill("G1 1XX");
  await page.locator(".kz-pay").click();
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem("jo5_cart") || "[]"))).length).toBe(1);
  await page.locator(".cartbtn").first().click();
  await expect(page.locator("#cart")).toContainText("Keezer delivery is UK wide");
  await expect(page.locator("#cart")).not.toContainText("Local delivery is");
});

test("site banner end dates: Christmas Day banners stop after the day, owner dates win, plain ones stay", () => {
  const xmas = { text: "Open Christmas Day", on: true };
  expect(bannerShowing(xmas, "2026-12-25")).toBe(true);
  expect(bannerShowing(xmas, "2026-12-26")).toBe(false);
  expect(bannerShowing(xmas, "2027-03-01")).toBe(false);
  expect(holidayEnd("Open Christmas Day", "2027-11-20")).toBe("2027-12-25");
  expect(holidayEnd("Closed Boxing Day and New Year's Day", "2027-12-10")).toBe("2028-01-01");
  expect(holidayEnd("New beers in", "2027-12-10")).toBeNull();
  expect(bannerShowing({ text: "Open Christmas Day", on: true, until: "2026-12-31", saved: "2026-12-01" }, "2026-12-27")).toBe(true);
  expect(bannerShowing({ text: "Tap takeover Friday", on: true, until: "2027-01-08", saved: "2027-01-01" }, "2027-01-09")).toBe(false);
  expect(bannerShowing({ text: "New beers in", on: true }, "2030-01-01")).toBe(true);
  expect(bannerShowing({ text: "New beers in", on: false }, "2026-12-01")).toBe(false);
});
