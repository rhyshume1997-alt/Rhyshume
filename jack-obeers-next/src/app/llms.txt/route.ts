import { SHOP } from "@/lib/brand";
import { NAME, abs } from "@/lib/site";
import { getShopContact } from "@/lib/contact";

export const dynamic = "force-static";

/** A short plain summary for AI answer engines. Same name, address and phone as the footer and the page schema. */
export async function GET() {
  const { phone: PHONE, email: EMAIL, addressLine: ADDRESS_LINE } = await getShopContact();
  const text = `# ${NAME}

> Independent craft beer, cider and wine shop and deli in Milngavie, near the start of the West Highland Way. Fresh draught beer to take away in 500ml bottles.

## The shop

- Address: ${ADDRESS_LINE}
- Phone: ${PHONE}
- Email: ${EMAIL}
- Opening hours: ${SHOP.hours}
- 23 taps on the wall. Beer, cider and wine can be transferred into a 500ml bottle to take home. A sealed bottle keeps for up to two weeks.
- Deli: pork pies, salami beer sticks, cheeses, oatcakes, chutneys, chilli jams and popcorn. A sit-in menu with soups, dumplings and pies.
- You can order online: fill your basket and we deliver locally to Milngavie, Baljaffray and Strathblane (Wednesday to Monday, 2pm to 9pm, £3.50, minimum order £35) or you can collect.

## Pages

- [Home](${abs("/")}): the shop, opening hours and the shelves
- [Beer](${abs("/beers")}): the beer range with prices and ABV
- [Cider](${abs("/ciders")}): the cider range
- [Wine](${abs("/wines")}): the wine range, including Georgian wines
- [Craft beer in Milngavie](${abs("/craft-beer-milngavie")}): craft beer from the taps and the fridges
- [Bottle shop in Milngavie](${abs("/bottle-shop-milngavie")}): bottles to take home and fresh fills
- [Beer gift boxes and hampers](${abs("/beer-gift-boxes")}): the current gift hampers
- [Walkers on the West Highland Way](${abs("/west-highland-way")}): near the start of the trail
- [Questions and answers](${abs("/faq")}): short answers about the shop
- [Events](${abs("/events")}): what is on and how to get a ticket
- [The Draught Club](${abs("/draught-club")}): monthly memberships
- [About us](${abs("/about")}): Michael and Tanya, who run the shop
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
