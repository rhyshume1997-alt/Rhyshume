import { after } from "next/server";
import { JsonLd } from "@/components/JsonLd";
import { ensureOnSale } from "@/lib/auto-setup";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { AddToBasket } from "@/components/AddToBasket";
import { getCatalogue } from "@/lib/catalogue";
import { getShopContact } from "@/lib/contact";

export const metadata = pageMeta({ title: "Gift vouchers, Jack O’Beers and Deli, Milngavie", description: "Gift vouchers for Jack O’Beers and Deli in Milngavie, emailed after you pay.", path: "/gift-vouchers" });
export const revalidate = 300;

const money = (n: number) => `£${n % 1 ? n.toFixed(2) : n.toFixed(0)}`;

/**
 * Gift vouchers are Shopify gift cards (product type "Gift Voucher"). Each amount is one variant of that product, and the owners set the
 * amounts in the owners section (they start at £16, £32, £48, £64 and £80). Shopify emails the gift card code to the buyer once they have paid.
 * Nothing here is invented: the amounts and prices are Shopify's.
 */
export default async function Page() {
  const { phone: PHONE, phoneHref: PHONE_HREF } = await getShopContact();
  const catalogue = await getCatalogue();
  const vouchers = catalogue.all.filter((p) => p.category === "vouchers" && !p.sample);
  // Not in Shopify yet: put gift vouchers on sale by themselves, once, after this page is sent.
  if (!vouchers.length) after(() => ensureOnSale("vouchers"));
  const amounts = vouchers.flatMap((p) => p.variants.filter((v) => v.available).map((v) => ({ p, v }))).sort((a, b) => a.v.price - b.v.price);
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Gift vouchers", path: "/gift-vouchers" }])} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono">Gift vouchers</p>
            <h1 className="h2">Gift vouchers, <em>for beer lovers.</em></h1>
          </div>
        </section>
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap">
            {amounts.length === 0 ? (
              <p className="lede">Gift vouchers are not on sale online right now. Call <a href={PHONE_HREF}>{PHONE}</a> or ask in the shop.</p>
            ) : (
              <>
                <p className="lede">Pick an amount and pay as normal. Once you have paid, Shopify emails you a gift card code. Spend it on this website (type it in the basket, or on the payment page) or at the till in the shop.</p>
                <ul className="voucher-grid">
                  {amounts.map(({ p, v }) => (
                    <li key={v.id} className="voucher-card">
                      {/* A drawing of the gift card itself. The heading below carries the meaning for screen readers. */}
                      <div className="gv-card" aria-hidden="true">
                        <span className="gv-ribbon" />
                        <span className="gv-top">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img className="gv-logo" src="/media/jack-mascot.svg" alt="" width={44} height={44} />
                          <span className="gv-brand">Jack O&rsquo;Beers<small>&amp; Deli</small></span>
                        </span>
                        <span className="gv-amount">{money(v.price)}</span>
                        <span className="gv-label">Gift voucher</span>
                      </div>
                      <h2 className="vh">{money(v.price)} gift voucher</h2>
                      <div className="gv-buy">
                        <AddToBasket handle={p.handle} name={`${money(v.price)} gift voucher`} stock={null} variant={v.id} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="note-s">No collection or delivery needed: the code arrives by email. Anything left on it stays on the code for next time.</p>
              </>
            )}
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
