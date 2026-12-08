import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { SantaBooking } from "@/components/SantaBooking";
import Image from "next/image";
import { SANTA_IN_SHOP } from "@/lib/photos";
import { SANTA } from "@/lib/santa";
import { londonDate } from "@/lib/london";
import { turnstileSiteKey } from "@/lib/turnstile";
import { santaProducts } from "@/lib/santa-shop";

export const metadata = pageMeta({ title: "Christmas lunch with Santa in Milngavie", description: "Christmas lunch with Santa at Jack O’Beers and Deli, Milngavie, on Sunday 13 and 20 December. Santa visit £5.95, kids’ lunch £12.95, parents’ lunch deal £10.95. Booking essential.", path: "/santa" });
export const dynamic = "force-dynamic";

export default async function Page() {
  const online = !!(await santaProducts());
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Events", path: "/events" }, { name: "Christmas lunch with Santa", path: "/santa" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Christmas</p>
            <h1 className="h2">Christmas lunch with Santa, <em>Sunday 13 and 20 December.</em></h1>
            <p className="lede">Two time slots each day: 12pm to 1:15pm and 1:45pm to 3pm. Booking is essential, and full payment is needed to secure your places.</p>
            <Image src={SANTA_IN_SHOP.file} alt={SANTA_IN_SHOP.alt} width={SANTA_IN_SHOP.width} height={SANTA_IN_SHOP.height} sizes="(max-width: 700px) 100vw, 560px" style={{ width: "100%", maxWidth: 560, height: "auto", borderRadius: 8, marginTop: "1.5rem" }} priority />
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap own">
            <ul className="events">
              {SANTA.tickets.map((t) => (
                <li key={t.key} className="hcard event">
                  <h2 className="h3">{t.name}</h2>
                  <p className="price">£{t.price.toFixed(2)}</p>
                  <ul>{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
                </li>
              ))}
            </ul>
            <h2 className="h3">{online ? "Book and pay online" : "Request your places"}</h2>
            <SantaBooking siteKey={turnstileSiteKey()} today={londonDate()} online={online} />
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
