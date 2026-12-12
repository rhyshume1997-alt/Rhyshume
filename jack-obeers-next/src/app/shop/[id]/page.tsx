import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { ProductGrid } from "@/components/ProductGrid";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { checkoutOn, getCatalogue, STYLE_CHIPS } from "@/lib/catalogue";
import { toCard } from "@/lib/cards";
import { getMenuContent, getShelves } from "@/lib/settings-store";
import { onShelf, shelfPath } from "@/lib/site-content";

export const dynamic = "force-dynamic";

async function load(id: string) {
  const shelves = await getShelves();
  return { shelves, shelf: shelves.find((s) => s.id === id && s.visible) };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { shelf } = await load((await params).id);
  if (!shelf) return { title: "Not found", robots: { index: false } };
  return pageMeta({ title: shelf.title, description: shelf.intro.slice(0, 160) || shelf.title, path: shelfPath(shelf) });
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { shelf } = await load((await params).id);
  if (!shelf) notFound();
  if (shelf.kind === "taps") redirect("/on-tap");
  if (shelf.kind === "order") redirect("/order-food");
  const catalogue = shelf.kind === "products" || shelf.categories.length ? await getCatalogue() : null;
  const products = catalogue ? catalogue.all.filter((p) => onShelf(p.tags, p.category, shelf)) : [];
  const cards = products.map(toCard);
  const chips = STYLE_CHIPS.filter((c) => products.some((p) => p.styles.includes(c)));
  const menu = shelf.kind === "menu" ? await getMenuContent() : null;
  const sections = menu ? menu.sections.filter((s) => s.shelf === shelf.id) : [];
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: shelf.title, path: shelfPath(shelf) }])} />
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <p className="mono">The shop</p>
            <h1 className="h2">{shelf.title}</h1>
            {shelf.intro && <p className="lede">{shelf.intro}</p>}
            {shelf.delivery && <p><a className="btn" href="/order-food">Order for collection or delivery</a></p>}
          </div>
        </section>
        {(sections.length > 0 || cards.length > 0 || shelf.kind === "products" || shelf.kind === "menu") && <section className="cream" style={{ background: "var(--cream)", paddingTop: "2rem" }}>
          <div className="wrap">
            {sections.map((s) => (
              <div className="menu-block" key={s.id}>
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
            {cards.length > 0 && <ProductGrid cards={cards} chips={[...chips]} checkoutOn={checkoutOn()} noun={shelf.title.toLowerCase()} />}
            {shelf.kind === "products" && cards.length === 0 && <p>Nothing in this section yet. Add a product on the owners page and choose this section.</p>}
            {shelf.kind === "menu" && sections.length === 0 && cards.length === 0 && <p>Nothing in this section yet. Add dishes on the owners page and set them to show under {shelf.title}.</p>}
          </div>
        </section>}
        {shelf.kind === "words" && !shelf.intro && <section className="cream" style={{ background: "var(--cream)", paddingTop: "2rem" }}><div className="wrap"><p>This page is ready for your words. Add them on the owners page.</p></div></section>}
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
