import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { LUNCH_DEAL, MENU } from "@/lib/menu";
import { PHONE, PHONE_HREF } from "@/lib/site";

export const metadata = pageMeta({ title: "Food and drinks menu, sit in or take away, Milngavie", description: "The Jack O’Beers and Deli food and drinks menu in Milngavie: hot food, a £10 lunch deal, pies, sharing boards, wine and winter warmers. Sit in or take away.", path: "/menu" });

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Menu", path: "/menu" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Eat and drink</p>
            <h1 className="h2">Food and drinks menu, <em>sit in or take away.</em></h1>
            <p className="lede">There is a small sit-in area alongside the shop, so you can pop in for lunch and a drink. Everything on the food menu is available to sit in or to take away. To order food to take away, come in or call <a href={PHONE_HREF}>{PHONE}</a>.</p>
          </div>
        </section>
        <section className="cream menu-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap menu-wrap">
            <div className="menu-text">
              <div className="menu-block" id="lunch-deal">
                <h2 className="h3">{LUNCH_DEAL.price} lunch deal</h2>
                <p>{LUNCH_DEAL.what[0].toUpperCase() + LUNCH_DEAL.what.slice(1)}, {LUNCH_DEAL.price}. Sit in or take away.</p>
              </div>
              {MENU.map((s) => (
                <div className="menu-block" id={s.id} key={s.id}>
                  <h2 className="h3">{s.title}</h2>
                  <ul className="menu-list">
                    {s.lines.map((l) => (
                      <li key={l.name}>
                        <div className="menu-row"><h3>{l.name}</h3><p className="menu-price">{l.prices.map((p) => (p.label ? `${p.label} ${p.price}` : p.price)).join(", ")}</p></div>
                        {l.note && <p className="menu-note">{l.note}</p>}
                      </li>
                    ))}
                  </ul>
                  {s.after && <p className="menu-note">{s.after}</p>}
                </div>
              ))}
              <div className="menu-block" id="taps">
                <h2 className="h3">23 taps on the wall</h2>
                <p>Self-service. Craft beer, cider and frizzante. Pour, discover, enjoy.</p>
              </div>
              <div className="menu-block" id="gin">
                <h2 className="h3">Gin</h2>
                <p>Gin from Isle of Cumbrae Distillery, available in the shop.</p>
              </div>
              <p className="menu-note">Please let us know about any allergies or dietary requirements before ordering.</p>
            </div>
            <figure className="menu-img">
              <Image src="/media/menu.webp" alt="The Jack O’Beers and Deli food and drinks menu, as printed in the shop" width={1400} height={2091} sizes="(max-width: 52rem) 100vw, 40vw" />
              <figcaption><a href="/media/menu.webp" target="_blank" rel="noopener noreferrer">Open the printed menu<span className="vh"> (opens in a new tab)</span></a></figcaption>
            </figure>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
