/** Which range page a tap is also listed on. Pure, so the owners form (a client component) can use it too. */
export const TAP_KINDS = ["beer", "cider", "wine"] as const;
export type TapKind = (typeof TAP_KINDS)[number];
export const isTapKind = (v: unknown): v is TapKind => typeof v === "string" && (TAP_KINDS as readonly string[]).includes(v);

/**
 * The owner picks the type on each tap, and that always wins. Older taps with no choice saved are read from the words in the name and
 * style: a cider or perry goes to Ciders, a wine (or a named wine grape or sparkling wine) to Wines, and everything else is a beer.
 */
export function tapKind(t: { name: string; style: string; kind?: unknown }): TapKind {
  if (isTapKind(t.kind)) return t.kind;
  const s = `${t.style} ${t.name}`.toLowerCase();
  if (/\b(cider|perry)\b/.test(s)) return "cider";
  if (/\b(wine|prosecco|frizzante|cava|champagne|rosé|rose|merlot|malbec|pinot|sauvignon|chardonnay|shiraz|rioja|riesling|spritz)\b/.test(s)) return "wine";
  return "beer";
}
