import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { MerchCard } from "@/components/MerchCard";
import { getCatalogue, type Product } from "@/lib/catalogue";
import { sizeLabel } from "@/lib/variants";
import { getShopContact } from "@/lib/contact";


export const metadata = pageMeta({ title: "Artwork and merchandise, Milngavie", description: "Artwork and Jack O’Beers merchandise from the shop in Milngavie. Prints, clothing and more, with the price of every item.", path: "/art-and-merch" });
export const revalidate = 300;

/**
 * Artwork and merchandise come from Shopify products whose product type is "Artwork" or "Merchandise". Nothing is written here about any
 * item: the name, picture, description, artist or maker (the Shopify vendor), variants, prices and stock are all Shopify's.
 */
function cardOf(p: Product) {
  return {
    handle: p.handle,
    name: p.title,
    credit: p.category === "art" && p.brewery ? `By ${p.brewery}` : p.brewery,
    image: p.image,
    description: p.blurb || "",
    variants: p.variants.map((v) => ({ id: v.id, label: sizeLabel(v, p.variants) || v.title, price: v.price, available: v.available, stock: typeof v.stock === "number" ? v.stock : null })),
  };
}

export default async function Page() {
  const { phone: PHONE, phoneHref: PHONE_HREF } = await getShopContact();
  const catalogue = await getCatalogue();
  const art = catalogue.all.filter((p) => p.category === "art" && !p.sample);
  const merch = catalogue.all.filter((p) => p.category === "merch" && !p.sample);
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Artwork and merchandise", path: "/art-and-merch" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Art and merch</p>
            <h1 className="h2">Art and merch</h1>
          </div>
        </section>
        <section className="cream page-pad" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap">
            {!art.length && !merch.length && (
              <p className="lede">Nothing is listed online right now. Call <a href={PHONE_HREF}>{PHONE}</a> or ask at the counter.</p>
            )}
            {art.length > 0 && (
              <>
                <h2 className="h3" id="art">Artwork</h2>
                <ul className="merch-list" aria-labelledby="art">{art.map((p) => <MerchCard key={p.handle} {...cardOf(p)} />)}</ul>
              </>
            )}
            {merch.length > 0 && (
              <>
                <h2 className="h3" id="merch" style={{ marginTop: art.length ? "2.5rem" : 0 }}>Merchandise</h2>
                <ul className="merch-list" aria-labelledby="merch">{merch.map((p) => <MerchCard key={p.handle} {...cardOf(p)} />)}</ul>
              </>
            )}
            <p className="note-s">Delivery or click &amp; collect is chosen at checkout. Pop in or call if you would like to see an item first.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
