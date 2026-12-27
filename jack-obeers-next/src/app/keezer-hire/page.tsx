import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { HireBooking } from "@/components/HireBooking";
import { HIRE, blockedDays, fullDays } from "@/lib/hire";
import { getBlocked, getSettings } from "@/lib/settings-store";
import { publicBookings } from "@/lib/hire-store";
import { addDays, londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";

export const metadata = pageMeta({ title: "Keezer hire, draught beer at home, Milngavie", description: "Hire a keezer from Jack O’Beers and Deli in Milngavie: draught beer at your party, delivered before and collected after. Check dates and send a request.", path: "/keezer-hire" });
export const dynamic = "force-dynamic";

const money = (n: number | null, suffix = "") => (n === null ? "agreed when we reply" : `£${n.toFixed(2)}${suffix}`);

export default async function Page() {
  const today = londonDate();
  let taken: Awaited<ReturnType<typeof publicBookings>> = [];
  try { taken = await publicBookings(); } catch (e) { console.error("keezer-hire: could not read bookings", e); }
  const blocked = await getBlocked().catch(() => []);
  const full = [...new Set([...fullDays(taken), ...blockedDays(blocked)])].sort();
  const price = (await getSettings()).hire;
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Keezer hire", path: "/keezer-hire" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Parties and events</p>
            <h1 className="h2">Hire a keezer for your party</h1>
            <p className="lede">A keezer is a freezer turned into a beer tap. It has two taps, and you can pick any beer from our wall. We bring it to you before your date, you pour what you like, and we collect it afterwards. You only pay for the beer you actually pour.</p>
          <p className="note-s" style={{ marginTop: ".8rem" }}>Want one of your own? <a href="/keezers">Buy a keezer</a>.</p>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <h2 className="h3">What it costs</h2>
            <ul className="hire-prices">
              <li><span>Hire, per day</span><b>{money(price.pricePerDay)}</b></li>
              <li><span>Deposit</span><b>{money(price.deposit)}</b></li>
              <li><span>Beer you pour, per pint</span><b>{money(price.pricePerPint)}</b></li>
              <li><span>Delivery and collection</span><b>{money(price.deliveryFee)}</b></li>
            </ul>
            <p className="note-s">Prices are confirmed with you before anything is charged. We count the pints poured when we collect the keezer, and your final bill is that, plus the hire, less your deposit.</p>
            <HireBooking
              siteKey={turnstileSiteKey()}
              today={today}
              earliest={addDays(today, HIRE.leadDays)}
              latest={addDays(today, HIRE.horizonDays)}
              maxDays={HIRE.maxDays}
              full={full}
            />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
