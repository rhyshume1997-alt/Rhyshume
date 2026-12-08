import { HAMPER_OPTIONS } from "@/lib/hamper-options";
import { EMAIL, PHONE, PHONE_HREF } from "@/lib/site";

/** The four set hampers, as plain cards. Ordering is by phone or email until they are Shopify products (see src/lib/hamper-options.ts). */
export function HamperOptions() {
  return (
    <>
      <ul className="hlist hamper-list hamper-options" aria-label="Hamper options">
        {HAMPER_OPTIONS.map((o) => (
          <li key={o.key} className="hcard">
            <h3>{o.title}</h3>
            <p>{o.what}</p>
          </li>
        ))}
      </ul>
      <p className="hamper-snacks">The snacks come from our deli counter: pork pies, salami beer sticks, cheeses, oatcakes, chutneys, chilli jams and popcorn.</p>
      <p className="hamper-order">To order one, call <a href={PHONE_HREF}>{PHONE}</a> or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Click and collect is free.</p>
    </>
  );
}
