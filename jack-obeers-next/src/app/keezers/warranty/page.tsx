import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { KeezerTop } from "@/components/KeezerBits";
import { WarrantyForm } from "@/components/KeezerForms";
import { WARRANTY } from "@/lib/keezer-info";
import { turnstileSiteKey } from "@/lib/turnstile";

export const metadata = pageMeta({ title: "Keezer five-year warranty", description: "Every Jack O’ Beers Keezer comes with a complimentary five-year warranty. What is covered, what is excluded, and how to register.", path: "/keezers/warranty" });

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }, { name: "Five-Year Warranty", path: "/keezers/warranty" }])} />
      <main id="main">
        <KeezerTop eyebrow={WARRANTY.heading} title={<>{WARRANTY.tagline}</>} here="/keezers/warranty" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <p className="lede">{WARRANTY.intro}</p>
            <div className="kz-two">
              <div><h2 className="h3">What&apos;s covered</h2><ul className="kz-list kz-yes">{WARRANTY.covered.map((t) => <li key={t}>{t}</li>)}</ul></div>
              <div><h2 className="h3">What&apos;s excluded</h2><ul className="kz-list kz-no">{WARRANTY.excluded.map((t) => <li key={t}>{t}</li>)}</ul></div>
            </div>
            {WARRANTY.notes.map((t) => <p key={t}>{t.includes("sales@jackobeers.com") ? <>For warranty assistance, please contact <a href="mailto:sales@jackobeers.com">sales@jackobeers.com</a> with your order number and a description of the issue.</> : t}</p>)}
            <h2 className="h3" id="register">Register your warranty</h2>
            <p className="note-s">Registration is optional and does not determine warranty eligibility.</p>
            <WarrantyForm siteKey={turnstileSiteKey()} />
          </div>
        </section>
      </main>
    </>
  );
}
