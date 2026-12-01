import { BasketBehaviour } from "@/components/BasketBehaviour";
import { forBasket, getCatalogue } from "@/lib/catalogue";
import { isIndexable } from "@/lib/site";
import { LookGuard } from "@/components/LookGuard";

export const metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default async function NotFound() {
  const catalogue = await getCatalogue();
  return (
    <>
      {/* A 404 reached from inside a page (a missing product) is drawn without the layout's head scripts: set the look here (see LookGuard). */}
      {!isIndexable() && <LookGuard />}
      <main id="main">
        <section className="page-top compact">
          <div className="wrap">
            <h1 className="h2">That page is not here.</h1>
          </div>
        </section>
        <section className="cream" style={{ background: "var(--cream)", padding: "3rem 0" }}>
          <div className="wrap">
            <p className="lede">Try the <a href="/beers">beer range</a>, <a href="/faq">questions and answers</a>, or go back to the <a href="/">home page</a>.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
