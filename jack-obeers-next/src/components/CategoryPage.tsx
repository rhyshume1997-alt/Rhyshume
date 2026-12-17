import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { KegBlurb } from "@/components/KegBlurb";
import { ProductGrid } from "@/components/ProductGrid";
import { NewIn } from "@/components/NewIn";
import { checkoutOn, getCatalogue, newIn, profileFor, type Category } from "@/lib/catalogue";
import { rangeOf } from "@/lib/cards";
import { TapBeers, tapKind, tapsNotInShop } from "@/components/TapBeers";
import { getTaps } from "@/lib/settings-store";
import { chipsFromText, type FindTap } from "@/lib/find-chips";

/** One range on one screen: a compact grid, style chips that filter in place, Buy now on every card. */
export async function CategoryPage({ category, eyebrow, heading, noun }: { category: Category; eyebrow: string; heading: React.ReactNode; noun: string }) {
  const catalogue = await getCatalogue();
  const { cards, chips } = rangeOf(catalogue.all, category);
  // Each range also lists every drink on the owners' tap list that belongs to it (beer, cider or wine) and is not already one of the shop's own products.
  const range = category === "beer" || category === "cider" || category === "wine" ? category : null;
  const taps = range ? tapsNotInShop((await getTaps().catch(() => [])).filter((t) => tapKind(t) === range), catalogue.all.filter((p) => p.category === range).map((p) => p.title)) : [];
  // "Find me a beer" can also point at the beers on the tap list: by their flavour profile where the site has one, otherwise by the flavour words in their own description.
  const tapPicks: FindTap[] = category === "beer" ? taps.map((t) => ({ name: t.name, brewery: t.brewery, abv: t.abv, p500: t.p500, takeaway: t.takeaway, chips: profileFor(`${t.brewery} ${t.name}`, "beer")?.flavour ?? chipsFromText(t.desc) })) : [];
  const crumb = { beer: ["Beer", "/beers"], cider: ["Cider", "/ciders"], wine: ["Wine", "/wines"] }[category as "beer" | "cider" | "wine"] || ["Drinks", "/drinks"];
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: crumb[0], path: crumb[1] }])} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono">{eyebrow}</p>
            <h1 className="h2">{heading}</h1>
          </div>
        </section>
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap">
            {category === "beer" && <NewIn products={newIn(catalogue.all, "beer")} />}
            {cards.length === 0 ? <p className="lede">Nothing here yet.</p> : <ProductGrid cards={cards} chips={chips} checkoutOn={checkoutOn()} noun={noun} intro={category === "beer" ? <KegBlurb /> : undefined} segmented={category === "beer"} tapPicks={tapPicks} />}
            {range && <TapBeers taps={taps} category={range} canOrder={taps.some((t) => t.takeaway || t.deliver)} />}
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
