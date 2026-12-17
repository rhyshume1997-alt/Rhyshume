import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { MealBooking } from "@/components/MealBooking";
import { MEAL, slotLabel, slotsFor } from "@/lib/meal";
import { getWeeklyHours } from "@/lib/settings-store";
import { addDays, londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";
import { getShopContact } from "@/lib/contact";


export const metadata = pageMeta({ title: "Christmas functions in Milngavie, £35 a head", description: "Christmas functions at Jack O’Beers and Deli, Milngavie: £35 per person, including a charcuterie board, a Christmas pie and three drinks. Book online.", path: "/christmas-functions" });
export const dynamic = "force-dynamic";

export default async function Page() {
  const { phone: PHONE, phoneHref: PHONE_HREF } = await getShopContact();
  const today = londonDate();
  const weekly = await getWeeklyHours().catch(() => []);
  const slotsByDay: Record<string, { slot: string; label: string }[]> = {};
  for (let d = 0; d < 7; d++) {
    const k = addDays("2026-01-05", d); // a Monday
    slotsByDay[String(d)] = slotsFor(k, weekly, []).map((slot) => ({ slot, label: slotLabel(slot) }));
  }
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Christmas functions", path: "/christmas-functions" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Christmas</p>
            <h1 className="h2">Christmas functions, £35 a head</h1>
            <p className="lede">It's £35 a head, and you get a charcuterie board, a Christmas pie and three drinks. Book a table for up to 8 below, no deposit, or give us a call on <a href={PHONE_HREF}>{PHONE}</a> if there are more than 8 of you.</p>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <Image className="fn-poster" src="/media/photos/christmas-function-poster-645.webp" alt="Poster: Book your Christmas function at Jackobeers, £35 per person. A Christmas charcuterie board to share, a Christmas pie for each, any 3 drinks for each person (beer, wine, cider or frizzante), and Christmas decoration included. Available from 11am to 7pm." width={645} height={905} sizes="(max-width: 40rem) 100vw, 26rem" />
            <h2 className="h3">Book your Christmas function</h2>
            <MealBooking occasion="christmas" siteKey={turnstileSiteKey()} earliest={today} latest={addDays(today, MEAL.horizonDays)} capacity={MEAL.capacity} price={MEAL.price} slotsByDay={slotsByDay} />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
