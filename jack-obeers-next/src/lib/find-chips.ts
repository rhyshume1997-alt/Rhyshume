/**
 * The flavour words "Find me a beer" understands, and a way to read them out of a tap's own description. A tap with a built-in flavour
 * profile uses that profile. A tap without one uses only the words that actually appear in its description, so nothing is made up.
 */
export const DARK = ["dark", "rich", "barrel aged", "chocolate", "toasted malt", "oak"];
export const BITTER = ["bitter", "hoppy", "resinous", "pine", "piney", "dry", "dry finish", "spicy"];
export const SWEET = ["sweet", "mild sweetness", "caramel", "honey", "vanilla", "bubblegum", "orange soda"];
export const FRUITY = ["fruity", "cherry", "citrus", "grapefruit", "lemon", "lime", "mango", "orange", "papaya", "passionfruit", "pineapple", "raspberry", "stone fruit", "tropical", "juicy", "tart", "orange soda"];

const ALL = Array.from(new Set([...DARK, ...BITTER, ...SWEET, ...FRUITY]));
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The flavour words that appear, as whole words, in a piece of text. */
export function chipsFromText(text: string): string[] {
  const t = text.toLowerCase();
  return ALL.filter((w) => new RegExp(`(^|[^a-z])${esc(w)}($|[^a-z])`).test(t));
}

/** A tap that "Find me a beer" can point at. Information only: a tap is not bought with the basket. */
export type FindTap = { name: string; brewery: string; abv: number; p500: number | null; takeaway: boolean; chips: string[] };
