import { after } from "next/server";
import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { ensureOnSale } from "@/lib/auto-setup";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { KeezerOrder } from "@/components/KeezerOrder";
import { KeezerHighlights, KeezerTop } from "@/components/KeezerBits";
import { getCatalogue } from "@/lib/catalogue";
import { getKeezerSale } from "@/lib/settings-store";
import { getShopContact } from "@/lib/contact";
import { depositOf, pounds } from "@/lib/keezer-sale";
import { CARE, DIMENSIONS, VAT_NOTE, gbp } from "@/lib/keezer-info";
import { pickVariant } from "@/lib/variants";

export const metadata = pageMeta({ title: "Shop Keezers, draught beer at home", description: "Buy a keezer from Jack O’Beers and Deli: 5-year warranty, mainland UK delivery or free collection from Milngavie, installation and Keezer Care plans.", path: "/keezers" });
export const revalidate = 300;

/**
 * Shop Keezers. The name, price, deposit, lead time, description and membership come from Owners > Keezer sales; the highlights, delivery,
 * installation and plans come from Michael's keezer document (src/lib/keezer-info.ts). The deposit is a Shopify product typed "Keezer".
 */
export default async function Page() {
  const [s, catalogue, contact] = await Promise.all([getKeezerSale(), getCatalogue(), getShopContact()]);
  const product = catalogue.all.find((p) => p.category === "keezers" && !p.sample);
  const v = product ? pickVariant(product.variants) : undefined;
  const extras = catalogue.all.find((p) => p.category === "keezer-extras" && !p.sample);
  // Live site only: makes sure the keezer deposit and its extras are on sale and skip the shop's normal delivery (see src/lib/auto-setup.ts).
  after(() => ensureOnSale("keezers"));
  const deposit = v ? v.price : depositOf(s);
  const [ess, prem] = CARE.plans;
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }])} />
      <main id="main">
        <KeezerTop eyebrow="Keezers" title={<>{s.name}, <em>draught beer at home.</em></>} here="/keezers" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <KeezerHighlights />
            {product?.image && <Image className="kz-img" src={product.image} alt={s.name} width={900} height={900} sizes="(max-width: 760px) 100vw, 40rem" priority />}
            <p className="lede">{s.description}</p>
            <p className="kz-price"><b>{pounds(s.price)}</b> <span className="note-s">Pay {pounds(deposit)} ({s.depositPercent}%) now to order, plus {s.depositPercent}% of any delivery, installation and plan you choose. The rest is due before delivery.</span></p>
            <dl className="pg-facts kz-facts">
              <div><dt>Lead time</dt><dd>{s.leadWeeks > 0 ? `About ${s.leadWeeks} weeks. ` : ""}Delivery dates will be arranged directly with the customer.</dd></div>
              <div><dt>Dimensions</dt><dd>{DIMENSIONS}</dd></div>
              <div><dt>Warranty</dt><dd>Complimentary five-year warranty. <a href="/keezers/warranty">What&rsquo;s covered</a></dd></div>
              <div><dt>Beer club</dt><dd>{s.membership}</dd></div>
              <div><dt>Keezer Care</dt><dd>Optional plans: {ess.name} {gbp(ess.year)} per year, {prem.name} {gbp(prem.year)} per year. <a href="/keezers/care-plans">Compare plans</a></dd></div>
            </dl>
            {product && v?.available ? (
              <KeezerOrder handle={product.handle} name={s.name} price={s.price} depositPercent={s.depositPercent} deposit={deposit} extras={extras ? { handle: extras.handle, variants: extras.variants.map((x) => ({ id: x.id, title: x.title })) } : null} />
            ) : (
              <p className="lede">To order one, call <a href={contact.phoneHref}>{contact.phone}</a> or email <a href={`mailto:${contact.email}`}>{contact.email}</a>.</p>
            )}
            <p className="note-s">{VAT_NOTE}</p>
            <p className="note-s">Just need one for a party? <a href="/keezer-hire">Hire a keezer</a> instead.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
