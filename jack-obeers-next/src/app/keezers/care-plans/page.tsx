import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { KeezerTop } from "@/components/KeezerBits";
import { CARE, PLAN_RULES, VAT_NOTE, gbp } from "@/lib/keezer-info";

export const metadata = pageMeta({ title: "Keezer Care plans", description: "Optional Keezer Care plans from Jack O’Beers: Essential Care £89 per year across mainland UK, Premium Care £199 per year with an annual home service within 30 miles.", path: "/keezers/care-plans" });

export default function Page() {
  const [ess, prem] = CARE.plans;
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }, { name: "Keezer Care Plans", path: "/keezers/care-plans" }])} />
      <main id="main">
        <KeezerTop eyebrow={CARE.heading} title={<>{CARE.tagline}</>} here="/keezers/care-plans" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <p className="lede">{CARE.intro}</p>
            <div className="kz-plans">
              {CARE.plans.map((p) => (
                <article key={p.id} className="kz-plan">
                  <h2 className="h3">{p.name} – {gbp(p.year)} per year</h2>
                  {p.blurb.map((b) => <p key={b}>{b}</p>)}
                  <p><b>Three-year package – {gbp(p.three)}. Save {gbp(p.save)}.</b></p>
                  <p className="note-s">Availability: {p.availability}</p>
                  <div className="kz-btns">
                    <a className="btn dk" href={`/keezers?plan=${p.id}-1#order`}>{p.button}</a>
                    <a className="btn" href={`/keezers/book-a-service?want=${p.id}-1`}>Already have a keezer?</a>
                  </div>
                </article>
              ))}
            </div>
            <table className="kz-table kz-compare">
              <thead><tr><th scope="col">Features</th><th scope="col">{ess.name}</th><th scope="col">{prem.name}</th></tr></thead>
              <tbody>
                <tr><th scope="row">Annual price</th><td>{gbp(ess.year)}</td><td>{gbp(prem.year)}</td></tr>
                <tr><th scope="row">Three-year package</th><td>{gbp(ess.three)}</td><td>{gbp(prem.three)}</td></tr>
                {CARE.features.map(([f, a, b]) => <tr key={f}><th scope="row">{f}</th><td>{a ? <span aria-label="Included">✓</span> : <span aria-label="Not included">—</span>}</td><td>{b ? <span aria-label="Included">✓</span> : <span aria-label="Not included">—</span>}</td></tr>)}
                <tr><th scope="row">Availability</th><td>{ess.availability}</td><td>{prem.availability}</td></tr>
              </tbody>
            </table>
            <h2 className="h3">Service plan conditions</h2>
            <ul className="kz-list">{CARE.conditions.map((t) => <li key={t}>{t}</li>)}</ul>
            <h2 className="h3">How plans work</h2>
            <ul className="kz-list">{PLAN_RULES.map((t) => <li key={t}>{t}</li>)}</ul>
            <p className="note-s">{VAT_NOTE}</p>
          </div>
        </section>
      </main>
    </>
  );
}
