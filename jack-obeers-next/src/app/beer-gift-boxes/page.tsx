import { untilDate } from "@/lib/categories";
import { londonDate } from "@/lib/london";
import { hasChoices, pickSpec } from "@/lib/hamper-picks";
import { HamperOptions } from "@/components/HamperOptions";
import { AddToBasket } from "@/components/AddToBasket";
import { Landing } from "@/components/Landing";
import { getCatalogue } from "@/lib/catalogue";
import { stockOf } from "@/lib/cards";
import { pageMeta } from "@/lib/seo";
import { DELI_CABINET } from "@/lib/photos";
import { getShopContact } from "@/lib/contact";


export const metadata = pageMeta({
  title: "Beer gift hampers in Milngavie",
  description: "Beer gift boxes and hampers from Jack O’Beers and Deli, Milngavie. Order online for delivery to Milngavie, Baljaffray and Strathblane, or collect. Call 07405 480950.",
  path: "/beer-gift-boxes",
});

/** Switch to true once Michael has said which fridge beers go in the hampers. Kept off so it is not on the live site yet. */
const FRIDGE_PICK_LIVE = false;

const money = (n: number) => `£${n.toFixed(2)}`;

/** Hampers come from Shopify products typed as hampers. Nothing about what is in a box is written here: it comes from the product. */
export default async function Page() {
  const { phone: PHONE, phoneHref: PHONE_HREF } = await getShopContact();
  const catalogue = await getCatalogue();
  const allHampers = catalogue.all.filter((p) => p.category === "hampers");
  const hampers = allHampers.filter((p) => { const u = untilDate(p.tags); return !u || u >= londonDate(); });
  return (
    <Landing
      path="/beer-gift-boxes"
      crumb="Beer gift boxes and hampers"
      mono="Gifts"
      h1={<>Beer gift boxes <em>and hampers.</em></>}
      lede="Everybody loves a gift, so why not give something good? Here are our current hampers. They do change from time to time, so if you don’t see what you’re after, give us a call or drop us an email and we’ll help."
      photo={DELI_CABINET}
      sections={[
        { h: "Our hampers", body: <HamperOptions shopTitles={allHampers.map((p) => p.title)} /> },
        { h: "Current hampers", body: hampers.length ? (
          <ul className="gift-list">
            {hampers.map((p) => {
              const v = p.variants.find((x) => x.available) || p.variants[0];
              const on = p.variants.some((x) => x.available);
              return (
                <li key={p.handle}>
                  <a href={`/product/${p.handle}`}><b>{p.name}</b></a> {v ? <span>{money(v.price)}</span> : null}
                  {on ? (hasChoices(pickSpec(p.handle, p.category)) ? <a className="pg-btn solid" href={`/product/${p.handle}`}>Choose your picks<span className="vh"> for {p.name}</span></a> : <AddToBasket handle={p.handle} name={p.name} stock={stockOf(p)} />) : <span> Sold out</span>}
                </li>
              );
            })}
          </ul>
        ) : <p>There are no hampers listed online right now. Call <a href={PHONE_HREF}>{PHONE}</a> or come into the shop to ask about gifts.</p> },
        ...(FRIDGE_PICK_LIVE ? [{ h: "Pick your beers from the fridges", body: <p>Choose your hamper beers from the fridges in the shop, then tell us which ones when you order. Ask in the shop or call <a href={PHONE_HREF}>{PHONE}</a>.</p> }] : []),
        { h: "Add something from the deli", body: <p>The deli counter sells pork pies, salami beer sticks, cheeses, oatcakes, chutneys, chilli jams and popcorn.</p> },
      ]}
    />
  );
}
