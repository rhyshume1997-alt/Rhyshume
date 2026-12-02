/**
 * Postcode eligibility for local delivery. CONFIGURATION ONLY, NOT ENFORCEMENT.
 *
 * The list is a PROPOSAL awaiting Michael's confirmation (see DELIVERY_POSTCODES). Nothing on the site calls it yet: it is ready to be wired in once a list is approved.
 * Nothing here invents coverage: no postcode is accepted unless it is in the supplied list.
 *
 * IMPORTANT: this runs on the website. It can only tell a visitor what the list says. It cannot stop anyone reaching Shopify's
 * checkout, and Shopify's own shipping settings decide what a checkout will accept. Any message built on this must say so
 * (see DELIVERY-PLAN.md). Never describe it as a restriction.
 *
 * List entries may be written three ways (spaces and case are ignored):
 *   a whole postcode ("G62 8PG"), a postcode sector (written WITH a space: "G62 8", every postcode starting that way), or an outward
 *   code ("G62", every postcode in that district). Use the most specific form Michael can give.
 */
// PROPOSED by Rhys (29 Nov 2026) and narrowed 2 Dec 2026 after Michael said to remove Blanefield and Killearn. NOT yet confirmed by Michael.
// Milngavie and Baljaffray are at sector level (G61 4 also covers other parts of Bearsden).
// Strathblane is now listed as whole postcodes, because the G63 9 sector also holds Blanefield and Killearn. These are the unit postcodes
// whose village label was seen as Strathblane (public postcode listings, plus Google Maps street checks on 2 Dec 2026: 9AA, 9AH, 9BD, 9BY, 9BZ, 9JQ, 9EU). THIS IS A PARTIAL LIST: about 45
// unit postcodes are labelled Strathblane and not all could be read. Michael should confirm it or send his own list.
export const DELIVERY_POSTCODES: string[] = [
  "G62 6", "G62 7", "G62 8", "G61 4",
  "G63 9DE", "G63 9DF", "G63 9DG", "G63 9DH", "G63 9DJ", "G63 9DQ", "G63 9DW", "G63 9ED", "G63 9EH", "G63 9EJ", "G63 9EL", "G63 9EN", "G63 9WN", "G63 9YZ", "G63 9BE", "G63 9AA", "G63 9AH", "G63 9BD", "G63 9BY", "G63 9BZ", "G63 9JQ", "G63 9EU",
];

export type PostcodeResult =
  | { status: "invalid" } // not shaped like a UK postcode
  | { status: "unconfigured" } // no approved list yet: says nothing about eligibility
  | { status: "listed"; matched: string } // the supplied list covers it
  | { status: "not-listed" }; // the supplied list does not cover it

const FULL = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/; // outward + inward, spaces removed
const squash = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** A tidy form such as "G62 8PG", or null when the text is not shaped like a UK postcode. */
export function normalisePostcode(input: string): string | null {
  const m = FULL.exec(squash(input || ""));
  return m ? `${m[1]} ${m[2]}` : null;
}

/**
 * Does one list entry cover this postcode? The entry is classified from how it is written, so "G61" (a whole district) cannot be
 * confused with "G6 1" (one sector of the G6 district): a sector is written with a space between the outward code and its digit.
 */
function covers(entry: string, pc: string): boolean {
  const full = squash(pc);
  const outward = full.slice(0, -3);
  const raw = entry.trim().toUpperCase();
  const sector = /^([A-Z]{1,2}\d[A-Z\d]?)\s+(\d)$/.exec(raw);
  if (sector) return outward === sector[1] && full.charAt(outward.length) === sector[2];
  const e = squash(raw);
  if (FULL.test(e)) return e === full; // a whole postcode
  if (/^[A-Z]{1,2}\d[A-Z\d]?$/.test(e)) return e === outward; // an outward code (a district)
  return false;
}

export function checkPostcode(input: string, list: readonly string[] = DELIVERY_POSTCODES): PostcodeResult {
  const pc = normalisePostcode(input);
  if (!pc) return { status: "invalid" };
  if (!list.length) return { status: "unconfigured" };
  const hit = list.find((e) => covers(e, pc));
  return hit ? { status: "listed", matched: hit } : { status: "not-listed" };
}
