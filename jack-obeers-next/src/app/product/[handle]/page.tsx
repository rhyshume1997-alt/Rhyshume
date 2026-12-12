import type { Metadata } from "next";
import { Description } from "@/components/Description";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Frame } from "@/components/Frame";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { JsonLd } from "@/components/JsonLd";
import { canBuyNow, checkoutOn, getCatalogue, safePairings, similarInStock } from "@/lib/catalogue";
import { lowStock, stockOf } from "@/lib/cards";
import { AddToBasket } from "@/components/AddToBasket";
import { HamperPicks } from "@/components/HamperPicks";
import { pickSpec } from "@/lib/hamper-picks";
import { pickVariant, sizeManaged, sizesOf } from "@/lib/variants";
import { breadcrumbSchema, productDescription, productPrice, productSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";

export const revalidate = 300;

async function find(handle: string) {
  const catalogue = await getCatalogue();
  const p = catalogue.all.find((x) => x.handle === handle && PAGE_CATEGORIES.includes(x.category));
  return { catalogue, p };
}

const RANGE = { beer: ["Beer", "/beers"], cider: ["Cider", "/ciders"], wine: ["Wine", "/wines"], hampers: ["Hampers", "/beer-gift-boxes"], deli: ["Deli", "/#deli"], art: ["Art and merch", "/art-and-merch"], merch: ["Art and merch", "/art-and-merch"] } as const;
/** Drinks, hampers, deli, art and merch each get a product page. Events and memberships have their own pages. */
const PAGE_CATEGORIES = ["beer", "cider", "wine", "hampers", "deli", "art", "merch"];

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { p, catalogue } = await find((await params).handle);
  if (!p) return { title: "Not found", robots: { index: false } };
  const { price } = productPrice(p);
  const bits = [p.style, p.abvNum !== null ? `${p.abvNum}% ABV` : ""].filter(Boolean).join(", ");
  const desc = `${p.name}${bits ? ` (${bits})` : ""} at Jack O’Beers and Deli, Milngavie. £${price.toFixed(2)}. ${productDescription(p)}`.slice(0, 200);
  return pageMeta({ title: `${p.name}${p.style ? `, ${p.style}` : ""}`, description: desc, path: `/product/${p.handle}`, noindex: !catalogue.live });
}

/** One product: the facts, the price, and structured data with the Shopify price and stock. Server rendered. */
export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const { catalogue, p } = await find((await params).handle);
  if (!p) notFound();
  const path = `/product/${p.handle}`;
  const { price, available } = productPrice(p);
  const range = RANGE[p.category as keyof typeof RANGE] || RANGE.beer;
  // Hamper choices: the real beers and wines that are on sale now (nothing from the fridges yet).
  const spec = pickSpec(p.handle, p.category);
  const onSale = (cat: string) => [...new Set(catalogue.all.filter((x) => x.category === cat && x.variants.some((v) => v.available)).map((x) => x.name))].sort((a, b) => a.localeCompare(b));
  const pickBeers = spec?.beers ? onSale("beer") : [];
  const pickWines = spec?.wines ? onSale("wine") : [];
  const buyNow = canBuyNow(p);
  const low = sizeManaged(p.variants) ? null : lowStock(pickVariant(p.variants));
  const pairs = safePairings(p.profile);
  const alts = available ? [] : similarInStock(p, catalogue.products);
  return (
    <>
      <JsonLd data={[productSchema(p, path), breadcrumbSchema([{ name: "Home", path: "/" }, { name: range[0], path: range[1] }, { name: p.name, path }])]} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono"><a href={range[1]}>{range[0]}</a>{p.brewery ? ` · ${p.brewery}` : ""}</p>
            <h1 className="h2">{p.name}</h1>
          </div>
        </section>
        <section className="cream prod" style={{ background: "var(--cream)" }}>
          <div className="wrap prod-grid">
            {p.image && <Frame className="prod-img"><Image src={p.image} alt={`${p.name}${p.brewery ? `, ${p.brewery}` : ""}`} width={640} height={640} sizes="(max-width: 52rem) 100vw, 40vw" priority /></Frame>}
            <div className="prod-body">
              <p className="prod-meta">
                {p.abvNum !== null && <span>{p.abvNum}% ABV</span>}
                {p.style && <span>{p.style}</span>}
              </p>
              <p className="prod-price">£{price.toFixed(2)} <small>{p.shopState === "soon" ? "Coming soon" : available ? (stockOf(p) !== null && (stockOf(p) as number) >= 1 ? "In stock" : "Available") : "Sold out"}</small>{low !== null && <span className="pg-low">Only {low} left</span>}</p>
              {p.blurb && <div className="lede"><Description text={p.blurb} /></div>}
              {p.profile && (
                <ul className="pg-flav" aria-label="Flavours">
                  {p.profile.flavour.map((f) => <li key={f}>{f}</li>)}
                </ul>
              )}
              {pairs.length > 0 && <p className="pg-goes"><b>Suggested with</b> {pairs.join(", ")}</p>}
              {available && spec ? (
                <HamperPicks handle={p.handle} name={p.name} stock={stockOf(p)} spec={spec} beers={pickBeers} wines={pickWines} showBuy={checkoutOn() && buyNow} />
              ) : (
              <div className="pg-btns prod-btns">
                {p.shopState !== "soon" && available ? (
                  <>
                    <AddToBasket handle={p.handle} name={p.name} stock={stockOf(p)} sizes={sizesOf(p.variants)} />
                    {checkoutOn() && buyNow ? <button type="button" className="pg-btn solid" data-buy={p.handle}>Buy now</button> : null}
                  </>
                ) : (
                  <button type="button" className="pg-btn solid" disabled>{p.shopState === "soon" ? "Coming soon" : "Sold out"}</button>
                )}
              </div>
              )}
                            <p className="note-s">18+ only, please drink responsibly.</p>
              <p><a href={range[1]}>← All {range[0].toLowerCase()}</a></p>
            </div>
          </div>
        </section>
        {alts.length > 0 && (
          <section className="cream" style={{ background: "var(--cream)", paddingBottom: "3rem" }}>
            <div className="wrap">
              <h2 className="h3">{p.shopState === "soon" ? "Not on sale yet. Try one of these instead" : "Sold out? Try one of these instead"}</h2>
              <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))" }}>
                {alts.map((a) => (
                  <li key={a.handle}>
                    <a href={`/product/${a.handle}`} style={{ display: "grid", gap: ".4rem", textDecoration: "none", color: "inherit" }}>
                      {a.image && <Image src={a.image} alt="" width={240} height={240} sizes="14rem" style={{ width: "100%", height: "auto" }} />}
                      <b>{a.name}</b>
                      <span>{[a.brewery, a.style, a.abvNum !== null ? `${a.abvNum}%` : ""].filter(Boolean).join(" · ")}</span>
                      <span>£{productPrice(a).price.toFixed(2)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
