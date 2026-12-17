import { ADDRESS_LINE as BUILT_IN_ADDRESS_LINE, PHONE } from "@/lib/site";

/**
 * Plain answers for people and for AI answer engines. Short, one fact each, in Michael's plain tone.
 * `confirm` marks answers Michael still needs to confirm. They are listed in MICHAEL-NEEDS.md and are not shown on the page.
 */
export type Faq = { q: string; a: string; confirm?: boolean };

/** The answers, with the shop phone number as the owners last set it (Owners > Contact). */
export function faqFor(PHONE: string, ADDRESS_LINE: string = BUILT_IN_ADDRESS_LINE): Faq[] {
  return [
  { q: "Where is Jack O’Beers and Deli?", a: `You'll find us at ${ADDRESS_LINE}. We're only a stone's throw from the start of the West Highland Way.` },
  { q: "How far are you from the start of the West Highland Way?", a: "About 200 metres, according to the West Highland Way listing.", confirm: true },
  {
    q: "What is takeaway draught beer?",
    a: "We've got 23 taps on the wall, plenty to choose from. Choose a beer or cider and we'll fill a 500ml bottle for you straight from the keg. No foam, no fuss. We do the same for wine, so if beer or cider isn't your choice you can still take something good home.",
  },
  { q: "How long does takeaway draught beer keep?", a: "A sealed bottle keeps for up to two weeks." },
  { q: "What are your opening hours?", a: "We are open Wednesday to Monday, 11am to 7pm, and closed on Tuesday.", confirm: true },
  { q: "Do you sell cans and bottles?", a: "Yes. Our fridges are full of craft beer, cider and wine, including cans. You can also take home a fresh bottle filled from the taps." },
  { q: "Do you sell wine and cider?", a: "Yes, both, and frizzante. Our wines include Georgian wines such as Tsinandali and Saperavi. Cider is on the taps and in the fridge." },
  {
    q: "What deli food do you sell?",
    a: "We have a selection of pork pies, salami beer sticks, cheeses, oatcakes, chutneys, chilli jams and popcorn, everything you could want with a beer, wine, cider or whatever suits your taste. If you're popping by, stay a while and try our soups, dumplings and pies, with charcuterie on the side.",
  },
  {
    q: "Can I order online?",
    a: `Yes, you can. Fill your basket and order online, and we deliver locally or you can collect. If that's not your thing and you're in the area, pop into the shop or give us a call on ${PHONE}.`,
    confirm: true,
  },
  { q: "What is the minimum order?", a: "The minimum order is £35. The basket tells you how much more to add." },
  {
    q: "Do you deliver?",
    a: "We deliver locally to Milngavie, Baljaffray and Strathblane, but not across the UK or abroad. Delivery runs Wednesday to Monday, 2pm to 9pm, with last orders at 7pm. It's £3.50, and the minimum order is £35. The £30 hampers are £5 to deliver, with no minimum.",
    confirm: true,
  },
  {
    q: "Can I collect my order from the shop?",
    a: `Yes. Click and collect stays as an option: order online, then collect from 13 Station Road in opening hours. Photo ID may be asked for when you collect alcohol.`,
    confirm: true,
  },
  {
    q: "What is the Draught Club?",
    a: "The Draught Club is our monthly membership. The Regular is £24.99 a month and The Legend is £39.99 a month. Members get 10% off all fills, members-only beers and priority access to events. Ask in the shop or call to join.",
  },
  ];
}

/** With the built-in phone number, for anything that has no owner settings to read. */
export const FAQ: Faq[] = faqFor(PHONE);
