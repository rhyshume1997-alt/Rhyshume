import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { KeezerTop } from "@/components/KeezerBits";
import { ServiceForm } from "@/components/KeezerForms";
import { PLAN_CHOICES, SERVICES, SERVICES_NOTE, VAT_NOTE } from "@/lib/keezer-info";
import { turnstileSiteKey } from "@/lib/turnstile";

export const metadata = pageMeta({ title: "Book a keezer service", description: "Keezer servicing from Jack O’Beers: one-off professional service £249, call-outs, beer line cleaning, relocation and Keezer Care plans for existing customers.", path: "/keezers/book-a-service" });

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const want = String((await searchParams).want || "");
  const initial = [...SERVICES.map((s) => s.id), ...PLAN_CHOICES.map((p) => p.id)].includes(want) && want !== "none" ? want : "";
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }, { name: "Book a Service", path: "/keezers/book-a-service" }])} />
      <main id="main">
        <KeezerTop eyebrow="Additional Services" title={<>Book a Service</>} here="/keezers/book-a-service" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <p className="lede">Already have a keezer? Enquire about or book servicing here, or add a Keezer Care plan.</p>
            <table className="kz-table">
              <thead><tr><th scope="col">Service</th><th scope="col">Price</th></tr></thead>
              <tbody>{SERVICES.map((s) => <tr key={s.id}><th scope="row">{s.label}</th><td>{s.price}</td></tr>)}</tbody>
            </table>
            <p className="note-s">{SERVICES_NOTE} {VAT_NOTE}</p>
            <h2 className="h3" id="book">Book a Service</h2>
            <ServiceForm siteKey={turnstileSiteKey()} initial={initial} />
          </div>
        </section>
      </main>
    </>
  );
}
