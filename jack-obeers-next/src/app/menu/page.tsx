import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { getMenuContent } from "@/lib/settings-store";
import { getShopContact } from "@/lib/contact";


export const metadata = pageMeta({ title: "Food and drinks menu, sit in or take away, Milngavie", description: "The Jack O’Beers and Deli food and drinks menu in Milngavie: hot food, a £10 lunch deal, pies, sharing boards, wine and winter warmers. Sit in or take away.", path: "/menu" });

export const dynamic = "force-dynamic";

export default async function Page() {
  const { phone: PHONE, phoneHref: PHONE_HREF } = await getShopContact();
  const menu = await getMenuContent();
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Menu", path: "/menu" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Eat and drink</p>
            <h1 className="h2">Our menu, sit in or take away</h1>
            <p className="lede">There's a small sit-in area next to the shop, so you can come in for your lunch and a drink. Everything on the food menu is for sitting in or taking away. You can <a href="/order-food">order food online</a> to collect or sit in, or come in or give us a call on <a href={PHONE_HREF}>{PHONE}</a>.</p>
            <p><a className="btn" href="/order-food">Order food, tap beer, or delivery</a></p>
          </div>
        </section>
        <section className="cream menu-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap menu-wrap">
            <div className="menu-text">
              {menu.lunch.on && (
              <div className="menu-block" id="lunch-deal">
                <h2 className="h3">{menu.lunch.price} lunch deal</h2>
                <p>{menu.lunch.what.charAt(0).toUpperCase() + menu.lunch.what.slice(1)}, {menu.lunch.price}. Every day. Sit in or take away.</p>
              </div>
              )}
              {menu.sections.map((s) => (
                <div className="menu-block" id={s.id} key={s.id}>
                  <h2 className="h3">{s.title}</h2>
                  {s.intro && <p>{s.intro}</p>}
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
                <p>It's self-service. Craft beer, cider and frizzante, so pour a glass and see what you like.</p>
              </div>
              <div className="menu-block" id="gin">
                <h2 className="h3">Gin</h2>
                <p>We stock gin from Isle of Cumbrae Distillery, in the shop.</p>
              </div>
              <p className="menu-note">Please tell us about any allergies or dietary needs before you order.</p>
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
