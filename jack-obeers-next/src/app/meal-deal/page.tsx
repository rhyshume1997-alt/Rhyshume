import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { MealBooking } from "@/components/MealBooking";
import { MEAL, slotLabel, slotsFor } from "@/lib/meal";
import { getSpecial, getWeeklyHours } from "@/lib/settings-store";
import { addDays, londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";

export const metadata = pageMeta({ title: "Meal deal in Milngavie, pie, charcuterie and 3 drinks", description: "Book a table for the Jack O’Beers and Deli meal deal in Milngavie: a pie, charcuterie and any 3 drinks from the wall or fridge for £35. Two hour windows, up to 8 inside.", path: "/meal-deal" });
export const dynamic = "force-dynamic";

export default async function Page() {
  const today = londonDate();
  const weekly = await getWeeklyHours().catch(() => []);
  // times for each weekday of an ordinary week (special days are checked again on the server)
  const slotsByDay: Record<string, { slot: string; label: string }[]> = {};
  for (let d = 0; d < 7; d++) {
    const k = addDays("2026-01-05", d); // a Monday
    slotsByDay[String(d)] = slotsFor(k, weekly, []).map((slot) => ({ slot, label: slotLabel(slot) }));
  }
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Meal deal", path: "/meal-deal" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Eat in</p>
            <h1 className="h2">The meal deal, pie, charcuterie and 3 drinks</h1>
            <p className="lede">It's £{MEAL.price} each for a pie, a charcuterie board and any 3 drinks from the wall or fridge. We can seat {MEAL.capacity} inside, in two hour slots from when we open, and the last booking is usually 5pm.</p>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <h2 className="h3">Book a table</h2>
            <MealBooking siteKey={turnstileSiteKey()} earliest={today} latest={addDays(today, MEAL.horizonDays)} capacity={MEAL.capacity} price={MEAL.price} slotsByDay={slotsByDay} />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
