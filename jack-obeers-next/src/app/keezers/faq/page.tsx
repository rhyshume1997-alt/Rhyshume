import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, faqSchema } from "@/lib/schema";
import { pageMeta } from "@/lib/seo";
import { KeezerTop } from "@/components/KeezerBits";
import { getKeezerSale } from "@/lib/settings-store";
import { CARE, DELIVERY, DIMENSIONS, INSTALL, SERVICES, gbp } from "@/lib/keezer-info";

export const metadata = pageMeta({ title: "Keezer FAQ", description: "Answers about buying a Jack O’Beers keezer: delivery, collection, installation, the five-year warranty, Keezer Care plans and servicing.", path: "/keezers/faq" });
export const revalidate = 300;

/** Every answer restates Michael's keezer document or Owners > Keezer sales. Nothing here is new information. */
export default async function Page() {
  const s = await getKeezerSale();
  const [ess, prem] = CARE.plans;
  const price = (id: string) => { const d = DELIVERY.find((x) => x.id === id)!; return `${d.from ? "from " : ""}${gbp(d.price)}`; };
  const qa: [string, string][] = [
    ["How long until my keezer arrives?", `About ${s.leadWeeks} weeks. Delivery dates will be arranged directly with the customer.`],
    ["How much do I pay when I order?", `A ${s.depositPercent}% deposit on the keezer when you buy. The rest, with any delivery, installation and service plan you choose, is due before delivery.`],
    ["Where do you deliver?", `Throughout mainland UK. Within 30 miles of our Milngavie store we offer a dedicated two-person delivery service, including positioning of the keezer in an accessible ground-floor location. Further afield, we offer securely packaged, upright pallet delivery, which is kerbside only.`],
    ["How much is delivery?", `Collection from Milngavie is free. Local delivery is ${price("local-10")} up to 10 miles, ${price("local-20")} over 10 to 20 miles and ${price("local-30")} over 20 to 30 miles. Standard mainland UK delivery is ${price("uk")}, London and Cornwall ${price("london-cornwall")}, and the Scottish Highlands and remote mainland areas ${price("remote")}. All prices include VAT and are subject to postcode confirmation.`],
    ["Can I collect it?", "Yes. Collection from our shop in Milngavie is free."],
    ["How big is the keezer?", `${DIMENSIONS}. Customers must ensure suitable access before delivery. Deliveries involving stairs, restricted access or specialist handling require an individual quotation.`],
    ["Can you install it for me?", `Yes. Professional installation is ${gbp(INSTALL.price)}, available with our local delivery service within 30 miles of Milngavie. It includes ${INSTALL.includes.map((t) => t.toLowerCase()).join(", ")}.`],
    ["What does the warranty cover?", "Every keezer comes with a complimentary five-year warranty covering manufacturing and workmanship defects, the refrigeration system and compressor, the temperature controller, electrical components supplied by Jack O’ Beers, defective taps, regulators and fittings, and parts and labour for covered repairs. It begins on the date of delivery or collection."],
    ["Do I need to register my warranty?", "No. Registration is optional and does not determine warranty eligibility."],
    ["Do I need a service plan?", `No. Purchasing a service plan is entirely optional, and plans are independent of the five-year warranty. ${ess.name} is ${gbp(ess.year)} per year (${gbp(ess.three)} for three years) across mainland UK. ${prem.name} is ${gbp(prem.year)} per year (${gbp(prem.three)} for three years) within 30 miles, and adds an annual service visit at your home of up to 90 minutes.`],
    ["Can I add a plan later?", "Yes. Service plans are also available to purchase separately by existing customers, from the Book a Service page."],
    ["How much is a one-off service?", `A one-off professional keezer service is ${SERVICES[0].price}. On-site services are available within 30 miles of Milngavie; other locations are subject to availability and individual quotation.`],
    ["What comes with the keezer besides the warranty?", s.membership],
  ];
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Shop Keezers", path: "/keezers" }, { name: "Frequently Asked Questions", path: "/keezers/faq" }])} />
      <JsonLd data={faqSchema(qa.map(([q, a]) => ({ q, a })))} />
      <main id="main">
        <KeezerTop eyebrow="Keezers" title={<>Frequently Asked Questions</>} here="/keezers/faq" />
        <section className="cream pg-sec" style={{ background: "var(--cream)" }}>
          <div className="wrap pg-wrap keezer-sale">
            <dl className="kz-faq">{qa.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
          </div>
        </section>
      </main>
    </>
  );
}
