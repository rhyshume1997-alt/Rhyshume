import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { copyrightLine, LEGAL, TM, TRADEMARK_LINE } from "@/lib/legal";
import { EMAIL } from "@/lib/site";

export const metadata = pageMeta({ title: "Trademark and copyright", description: "Who owns the Jack O’Beers name, the Jack the bull logo and the words and design of this website, and what the trade mark sign means.", path: "/legal" });

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Trademark and copyright", path: "/legal" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Small print</p>
            <h1 className="h2">Trademark and copyright. <em>Who owns what.</em></h1>
          </div>
        </section>
        <section className="cream page-pad" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap">
            <h2 className="h3">The name and the bull</h2>
            <p>{TRADEMARK_LINE}</p>
            <p>You will see a small {TM} next to the name. It means we use <b>Jack O’Beers</b> and Jack the bull as our brand and we treat them as ours. Please do not use them in a way that suggests your business is ours, or is linked to us.</p>
            <h2 className="h3">What {TM} does and does not mean</h2>
            <p>{TM} is a plain claim of ownership. It does not need to be registered. It is <b>not</b> the same as the registered mark (a letter R in a circle), and we do not use that mark, because {LEGAL.registered ? `the name is registered${LEGAL.registrationNumber ? ` (${LEGAL.registrationNumber})` : ""}` : "the name is not registered as a trade mark"}. Registering it later would give stronger legal protection, and if that happens this page will say so.</p>
            <h2 className="h3">Copyright</h2>
            <p>{copyrightLine()} That covers the design of this site and the words and pictures we made for it.</p>
            <p>Product descriptions, pictures and logos supplied by breweries, cider makers and wine producers belong to them. We show the names and labels of the drinks we sell only so you can tell what you are buying.</p>
            <h2 className="h3">Asking to use something</h2>
            <p>Want to use our name, the bull or a picture from this site? <a href={`mailto:${EMAIL}?subject=Using%20your%20name%20or%20logo`}>Email the shop</a> and ask first.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
