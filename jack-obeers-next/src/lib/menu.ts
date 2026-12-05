/** The food and drinks menu, as Michael sent it (2 Dec 2026). Prices are as printed on his menu. The cold pie and the lunch deal are from his message. */
export type MenuLine = { name: string; note?: string; prices: { label?: string; price: string }[] };
export type MenuSection = { id: string; title: string; intro?: string; lines: MenuLine[]; after?: string };

export const LUNCH_DEAL = { price: "£10", what: "a hot pie and a beef broth soup with a pork and beef dumpling" } as const;

export const MENU: MenuSection[] = [
  {
    id: "hot-food",
    title: "Hot food",
    lines: [
      { name: "Beef and pork dumplings in broth", note: "Traditional beef and pork dumplings served in a warming broth with sourdough bread and butter.", prices: [{ label: "8 pieces", price: "£4.00" }, { label: "12 pieces", price: "£6.00" }] },
      { name: "Giant footlong German hot dog", note: "Giant German sausage in a soft roll, topped with sauerkraut, ketchup, mustard and crispy onions.", prices: [{ price: "£8.50" }] },
      { name: "Jarvis Pickle pie", note: "Artisan Scottish pie. Ask for today's flavours.", prices: [{ label: "Hot", price: "£6.95" }, { label: "Cold", price: "£5.95" }] },
    ],
    after: "Add garden peas or mushy peas, £0.80.",
  },
  {
    id: "boards",
    title: "Artisan sharing boards",
    lines: [
      { name: "British artisan cheese board", note: "A selection of three British cheeses, served with locally made oatcakes, grapes and chutney.", prices: [{ price: "£15.95" }] },
      { name: "Belhaven fish charcuterie", note: "A selection of premium smoked fish from Belhaven Smokehouse.", prices: [{ price: "£18.00" }] },
      { name: "British meat charcuterie", note: "Premium artisan cured meats from Lishman's of Ilkley and Hammond Charcuterie.", prices: [{ price: "£18.00" }] },
    ],
  },
  {
    id: "wine",
    title: "Wine and frizzante",
    lines: [
      { name: "Frizzante", prices: [{ label: "125 ml", price: "£4.00" }] },
      { name: "Georgian red wine", prices: [{ label: "175 ml", price: "£5.00" }, { label: "250 ml", price: "£6.50" }] },
      { name: "Georgian white wine", prices: [{ label: "175 ml", price: "£5.00" }, { label: "250 ml", price: "£6.50" }] },
    ],
  },
  {
    id: "warmers",
    title: "Winter warmers",
    lines: [
      { name: "Mulled wine", note: "Warming spiced wine, served hot.", prices: [{ price: "£6.00" }] },
      { name: "Jack's traditional Toodie", note: "Our traditional house recipe, served warm.", prices: [{ price: "£9.50" }] },
    ],
  },
];
