import { after } from "next/server";
import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { ensureOnSale } from "@/lib/auto-setup";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { KeezerOrder } from "@/components/KeezerOrder";
import { getCatalogue } from "@/lib/catalogue";
import { getKeezerSale } from "@/lib/settings-store";
import { getShopContact } from "@/lib/contact";
import { depositOf, pounds } from "@/lib/keezer-sale";
import { pickVariant } from "@/lib/variants";

export const metadata = pageMeta({ title: "Buy a keezer, draught beer at home", description: "Buy a two-tap keezer from Jack O’Beers and Deli, delivered UK wide, with a warranty and a free year of our beer club.", path: "/keezers" });
export const revalidate = 300;

/**
 * Keezers for sale. Every detail here comes from Owners > Keezer sales (Michael's starting details until he changes them). The deposit is a
 * Shopify product typed "Keezer", priced at the deposit; the owners section keeps that price in step with the full price and deposit.
 */
export default async function Page() {
  const [s, catalogue, contact] = await Promise.all([getKeezerSale(), getCatalogue(), getShopContact()]);
  const product = catalogue.all.find((p) => p.category === "keezers" && !p.sample);
  const v = product ? pickVariant(product.variants) : undefined;
  const deposit = v ? v.price : depositOf(s);
  // Not in Shopify yet: put it on sale by itself, once, after this page is sent.
  if (!product) after(() => ensureOnSale("keezers"));
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Buy a keezer", path: "/keezers" }])} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono">Keezers for sale</p>
            <h1 className="h2">{s.name}, <em>draught beer at home.</em></h1>
          </div>
        </section>
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            {product?.image && <Image className="kz-img" src={product.image} alt={s.name} width={900} height={900} sizes="(max-width: 760px) 100vw, 40rem" priority />}
            <p className="lede">{s.description}</p>
            <p className="kz-price"><b>{pounds(s.price)}</b> <span className="note-s">Pay {pounds(deposit)} ({s.depositPercent}%) now to order. The rest is due before delivery.</span></p>
            <dl className="pg-facts kz-facts">
              <div><dt>Delivery</dt><dd>{s.leadWeeks > 0 ? `In about ${s.leadWeeks} weeks. ` : ""}{s.delivery}</dd></div>
              <div><dt>Warranty</dt><dd>{s.warrantyYears} years</dd></div>
              <div><dt>Beer club</dt><dd>{s.membership}</dd></div>
              {s.servicePlanFrom !== null && <div><dt>Service plan</dt><dd>Available from {pounds(s.servicePlanFrom)} a month</dd></div>}
            </dl>
            {product && v?.available ? (
              <KeezerOrder handle={product.handle} name={s.name} price={s.price} depositPercent={s.depositPercent} servicePlanFrom={s.servicePlanFrom} />
            ) : (
              <p className="lede">To order one, call <a href={contact.phoneHref}>{contact.phone}</a> or email <a href={`mailto:${contact.email}`}>{contact.email}</a>.</p>
            )}
            <p className="note-s">Just need one for a party? <a href="/keezer-hire">Hire a keezer</a> instead.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
