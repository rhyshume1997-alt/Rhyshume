import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { FoodOrder } from "@/components/FoodOrder";
import { FOOD } from "@/lib/food";
import { addDays, londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";
import { PHONE } from "@/lib/site";
import { onlinePaymentOn } from "@/lib/food-store";

export const metadata = pageMeta({ title: "Order hot food to collect or sit in, Milngavie", description: "Order hot food, dumplings, pies and sharing boards from Jack O’Beers and Deli in Milngavie. Collect and take away, or sit in. Pay when you arrive.", path: "/order-food" });
export const dynamic = "force-dynamic";

export default function Page() {
  const today = londonDate();
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Menu", path: "/menu" }, { name: "Order food", path: "/order-food" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Eat and drink</p>
            <h1 className="h2">Order food, collect or sit in</h1>
            <p className="lede">Pick your food, choose a time and tell us if you are sitting in or collecting. We will have it ready. Order at least {FOOD.leadMinutes} minutes ahead. Please tell us about any allergies.</p>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <FoodOrder siteKey={turnstileSiteKey()} earliest={today} latest={addDays(today, FOOD.horizonDays)} online={onlinePaymentOn()} phone={PHONE} />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
