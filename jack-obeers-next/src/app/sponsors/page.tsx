import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { BasketBehaviour } from "@/components/BasketBehaviour";
import { Sponsors } from "@/components/Sponsors";
import { getShopContact } from "@/lib/contact";


export const metadata = pageMeta({ title: "Sponsorship and community", description: "The clubs and groups Jack O’Beers and Deli is involved with in and around Milngavie, including West of Scotland and Western Wildcats.", path: "/sponsors" });

export default async function Page() {
  const { email: EMAIL } = await getShopContact();
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Sponsorship", path: "/sponsors" }])} />
      <main id="main">
        <section className="page-top">
          <div className="wrap">
            <p className="mono">Community</p>
            <h1 className="h2">Who we sponsor</h1>
          </div>
        </section>
        <section className="cream page-pad" style={{ background: "var(--cream)", paddingTop: "3rem" }}>
          <div className="wrap">
            <Sponsors heading={false} />
            <p style={{ marginTop: "1.6rem" }}>Run a club or a local event? <a href={`mailto:${EMAIL}?subject=Sponsorship`}>Email the shop</a> and tell us about it.</p>
          </div>
        </section>
      </main>
      <BasketBehaviour solid={true} />
    </>
  );
}
