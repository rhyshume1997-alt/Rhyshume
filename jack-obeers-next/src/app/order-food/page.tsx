import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { FoodOrder } from "@/components/FoodOrder";
import { FOOD, buildOrderItems } from "@/lib/food";
import { addDays, londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";

import { onlinePaymentOn } from "@/lib/food-store";
import { getMenuContent, getOffer, getTaps } from "@/lib/settings-store";
import { getShopContact } from "@/lib/contact";

export const metadata = pageMeta({ title: "Order hot food to collect or sit in, Milngavie", description: "Order hot food, dumplings, pies and sharing boards from Jack O’Beers and Deli in Milngavie. Collect and take away, or sit in. Pay when you arrive.", path: "/order-food" });
export const dynamic = "force-dynamic";

export default async function Page() {
  const { phone: PHONE } = await getShopContact();
  const today = londonDate();
  const offer = await getOffer();
  const items = buildOrderItems(await getMenuContent(), await getTaps().catch(() => []));
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Menu", path: "/menu" }, { name: "Order food", path: "/order-food" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Eat and drink</p>
            <h1 className="h2">{offer.on ? "Order food and tap beer" : "Order food, collect or sit in"}</h1>
            <p className="lede">{offer.on ? "Pick your food, and a bottle from the taps if you want one. Sit in, collect, or have it delivered." : "Pick your food, choose a time and tell us if you are sitting in or collecting."} We will have it ready. Order at least {FOOD.leadMinutes} minutes ahead. Please tell us about any allergies.</p>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <FoodOrder siteKey={turnstileSiteKey()} earliest={today} latest={addDays(today, FOOD.horizonDays)} online={onlinePaymentOn()} phone={PHONE} items={items} delivery={offer} />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
