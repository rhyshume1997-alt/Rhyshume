import { expect, test, type Page } from "@playwright/test";

/** Google Merchant listings: every Product must carry image, brand, offers and local-only shippingDetails. Live-mode build. */
async function product(page: Page, path: string) {
  await page.goto(path);
  const ld = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const j = JSON.parse(s.textContent || "[]"); return Array.isArray(j) ? j : [j]; }));
  const prod = ld.find((x: any) => x["@type"] === "Product");
  expect(prod, `Product JSON-LD at ${path}`).toBeTruthy();
  return prod;
}

function checkShipping(prod: any, rate: string) {
  const sd = prod.offers.shippingDetails;
  expect(sd["@type"]).toBe("OfferShippingDetails");
  expect(sd.shippingRate).toEqual({ "@type": "MonetaryAmount", value: rate, currency: "GBP" });
  expect(sd.shippingDestination.name).toBe("Milngavie, Baljaffray and Strathblane");
  expect(sd.shippingDestination.addressCountry).toBe("GB");
  expect(sd.shippingDestination.postalCodePrefix.length).toBeGreaterThan(0); // never a bare "GB", which would read as UK-wide
  expect(sd.description).toMatch(/Local delivery only/);
  expect(sd.description).toMatch(/Wednesday to Monday, 2pm to 9pm/);
  expect(prod.offers.availableDeliveryMethod).toBe("https://schema.org/OnSitePickup");
  // not decided yet, so not claimed
  expect(prod.offers.hasMerchantReturnPolicy).toBeUndefined();
  expect(prod.aggregateRating).toBeUndefined();
  expect(prod.review).toBeUndefined();
}

test("hamper with a Shopify photo: image, own brand, shipping", async ({ page }) => {
  const prod = await product(page, "/product/luxury-christmas-hamper");
  expect(prod.image).toEqual(["https://cdn.shopify.com/s/files/1/0001/hamper.webp?v=1"]);
  expect(prod.brand).toEqual({ "@type": "Brand", name: "Jack O’Beers and Deli" });
  expect(prod.category).toBe("Hamper");
  expect(prod.offers).toMatchObject({ priceCurrency: "GBP", price: "80.00", availability: "https://schema.org/InStock" });
  checkShipping(prod, "3.50");
});

test("hamper with no Shopify photo gets the shop's own hamper photo, as an absolute address; £30 hamper ships for £5", async ({ page }) => {
  const prod = await product(page, "/product/little-christmas-treat");
  expect(prod.image).toEqual(["https://jackobeers.com/media/photos/christmas-hamper-918.webp"]);
  expect(prod.brand.name).toBe("Jack O’Beers and Deli");
  expect(prod.offers.price).toBe("30.00");
  checkShipping(prod, "5.00");
});

test("the wrapping service is not given a hamper photo", async ({ page }) => {
  const prod = await product(page, "/product/hamper-wrapping-service");
  expect(prod.image).toBeUndefined();
});

test("beer with a photo and vendor: Shopify photo, brewery brand, shipping", async ({ page }) => {
  const prod = await product(page, "/product/merchant-beer-photo");
  expect(prod.image).toEqual(["https://cdn.shopify.com/s/files/1/0001/pale.jpg?v=1"]);
  expect(prod.brand.name).toBe("Ilkley");
  expect(prod.offers).toMatchObject({ priceCurrency: "GBP", price: "4.00", availability: "https://schema.org/InStock" });
  checkShipping(prod, "3.50");
});

test("beer with no vendor takes its brewery from the title; no photo means no invented image", async ({ page }) => {
  const prod = await product(page, "/product/merchant-beer-no-vendor");
  expect(prod.brand.name.toLowerCase()).toBe("ilkley");
  expect(prod.image).toBeUndefined();
  checkShipping(prod, "3.50");
});
