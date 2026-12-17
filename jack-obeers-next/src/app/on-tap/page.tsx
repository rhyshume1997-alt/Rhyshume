import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { getOffer, getTaps } from "@/lib/settings-store";

export const metadata = pageMeta({ title: "On tap at Jack O’Beers and Deli, Milngavie", description: "What is on the taps at Jack O’Beers and Deli in Milngavie: name, style, ABV and price for a 250ml or 500ml pour, from the shop’s tap guide.", path: "/on-tap" });

const money = (n: number) => `£${n.toFixed(2)}`;

/**
 * Michael's tap guide of 27 November 2026, as supplied. Drinks that are still unconfirmed in the guide (an unnamed tap, a changed
 * name, an ABV that disagrees with Shopify, the frizzante and the spritz) are left out until he confirms them. Allergen notes in the guide
 * are marked "check keg", so they are not published here. This list is read-only: nothing on it can be added to the basket.
 */
export const dynamic = "force-dynamic";
export default async function Page() {
  const [list, offer] = await Promise.all([getTaps(), getOffer()]);
  const canOrder = list.some((t) => t.deliver || t.takeaway);
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "On tap", path: "/on-tap" }])} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono">On the taps</p>
            <h1 className="h2">On tap, <em>poured fresh.</em></h1>
          </div>
        </section>
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap">
            <p className="lede">Taps change, so this is what is pouring now. Please ask a member of the team about allergens before you order.</p>
            {canOrder && <p><a className="btn" href="/order-food#drinks">{offer.on ? "Order a bottle to collect or have it delivered" : "Order a bottle to collect"}</a></p>}
            {list.length === 0 && <p className="lede">Nothing is listed on tap right now. Ask at the shop.</p>}
            <ul className="ot-list">
              {list.map((t, i) => (
                <li key={`${i}-${t.name}`} className="ot-item">
                  <div className="ot-head">
                    <h2 className="ot-name">{t.name}</h2>
                    <p className="ot-price">
                      {t.p250 !== null && <span>{money(t.p250)} <small>250ml</small></span>}
                      {t.p500 !== null && <span>{money(t.p500)} <small>500ml</small></span>}
                    </p>
                  </div>
                  <p className="ot-meta">
                    {t.brewery && <span>{t.brewery}</span>}
                    {t.abv > 0 && <span>{t.abv}% ABV</span>}
                    {t.style && <span>{t.style}</span>}
                  </p>
                  <p className="ot-desc">{t.desc}</p>
                  {(t.takeaway || (offer.on && t.deliver)) && <p className="note-s">{[t.takeaway ? "Takeaway bottle" : "", offer.on && t.deliver ? "Delivery" : ""].filter(Boolean).join(" · ")}</p>}
                </li>
              ))}
            </ul>
            <p className="note-s">18+ only, please drink responsibly. Photo ID may be asked for when you collect or take delivery.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
