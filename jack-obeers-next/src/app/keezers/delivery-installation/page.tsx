import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { KeezerTop } from "@/components/KeezerBits";
import { DELIVERY, DELIVERY_COPY, DELIVERY_INFO, DELIVERY_NOTE, INSTALL, gbp } from "@/lib/keezer-info";

export const metadata = pageMeta({ title: "Keezer delivery and installation", description: "Keezer delivery throughout mainland UK, free collection from Milngavie, two-person local delivery within 30 miles and professional installation for £49.", path: "/keezers/delivery-installation" });

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }, { name: "Delivery & Installation", path: "/keezers/delivery-installation" }])} />
      <main id="main">
        <KeezerTop eyebrow="Delivery & Installation" title={<>{DELIVERY_COPY.heading}</>} here="/keezers/delivery-installation" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <p className="lede">{DELIVERY_COPY.intro}</p>
            <p>{DELIVERY_COPY.pallet}</p>
            <h2 className="h3">Delivery charges</h2>
            <table className="kz-table">
              <thead><tr><th scope="col">Delivery option</th><th scope="col">Price</th></tr></thead>
              <tbody>{DELIVERY.map((d) => <tr key={d.id}><th scope="row">{d.label}</th><td>{d.price ? `${d.from ? "From " : ""}${gbp(d.price)}` : "FREE"}</td></tr>)}</tbody>
            </table>
            <p className="note-s">{DELIVERY_NOTE}</p>
            <h2 className="h3">{INSTALL.title}</h2>
            <p>{INSTALL.where}</p>
            <p><b>Includes:</b></p>
            <ul className="kz-list">{INSTALL.includes.map((t) => <li key={t}>{t}</li>)}</ul>
            <p>{INSTALL.settling}</p>
            <h2 className="h3">Important delivery information</h2>
            <ul className="kz-list">{DELIVERY_INFO.map((t) => <li key={t}>{t}</li>)}</ul>
            <p><a className="btn dk" href="/keezers#order">Shop Keezers</a></p>
          </div>
        </section>
      </main>
    </>
  );
}
