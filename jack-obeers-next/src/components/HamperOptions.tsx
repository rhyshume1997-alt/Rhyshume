import Image from "next/image";
import { Mount } from "@/components/Photo";
import { CHRISTMAS_HAMPERS, CHRISTMAS_HAMPERS_UNTIL } from "@/lib/christmas-hampers";
import { HAMPER_OPTIONS } from "@/lib/hamper-options";
import { londonDate } from "@/lib/london";
import { getShopContact } from "@/lib/contact";


/** The set hampers and the Christmas hampers, as plain cards. Ordering is by phone or email until they are Shopify products (see src/lib/hamper-options.ts). */
/** `shopTitles` are the titles of hampers already in Shopify. A card whose title matches one is left out, because the real product is shown instead. */
export async function HamperOptions({ shopTitles = [] }: { shopTitles?: string[] }) {
  const { phone: PHONE, phoneHref: PHONE_HREF, email: EMAIL } = await getShopContact();
  const have = new Set(shopTitles.map((t) => t.trim().toLowerCase()));
  const xCards = CHRISTMAS_HAMPERS.filter((h) => !have.has(h.title.toLowerCase()));
  const setCards = HAMPER_OPTIONS.filter((o) => !have.has(o.title.toLowerCase()));
  const christmas = londonDate() <= CHRISTMAS_HAMPERS_UNTIL && xCards.length > 0;
  return (
    <>
      {christmas && (
        <div className="xhampers">
          <h3 className="h3">Christmas hampers</h3>
          <p>On now until the end of December.</p>
          <div className="xhampers-in">
            <Mount variant="a" caption="A Christmas hamper">
              <Image src="/media/photos/christmas-hamper-918.webp" alt="A red Christmas hamper tray with craft beer cans and bottles, snacks and festive treats" width={918} height={688} sizes="(max-width: 40rem) 100vw, 34rem" />
            </Mount>
            <ul className="hlist hamper-list hamper-options" aria-label="Christmas hampers">
              {xCards.map((h) => (
                <li key={h.key} className="hcard">
                  <h3>{h.title}, £{h.price}</h3>
                  <p>{h.what}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {setCards.length > 0 && <ul className="hlist hamper-list hamper-options" aria-label="Hamper options">
        {setCards.map((o) => (
          <li key={o.key} className="hcard">
            <h3>{o.title}</h3>
            <p>{o.what}</p>
          </li>
        ))}
      </ul>}
      {(christmas || setCards.length > 0) && <p className="hamper-order">To order one, call <a href={PHONE_HREF}>{PHONE}</a> or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Click and collect is free. Local delivery is £3.50, or £5 for a £30 hamper.</p>}
    </>
  );
}
