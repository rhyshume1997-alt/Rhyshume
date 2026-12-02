/**
 * Trademark and copyright wording, in one place so the footer, the header and the /legal page always say the same thing.
 *
 * The (TM) mark is an UNREGISTERED trade mark claim. It needs no registration and no one's permission: it tells people the shop uses
 * the name and the bull as its brand. It is NOT the registered mark (R in a circle). Nothing on this site uses the registered mark, and
 * nothing here says the name is registered. If Michael ever registers it, change `registered` to true with the registration number and
 * the wording on /legal follows.
 * 2 Dec 2026: Michael said the application has been SUBMITTED, which is not the same as registered. Until it is granted and he gives the
 * registration number, the site must use the plain trade mark sign and must not say registered.
 */
export const LEGAL = {
  owner: "Jack O’Beers and Deli",
  /** The first year the shop traded online. Shown as © 2026. */
  year: 2026,
  registered: false as boolean,
  registrationNumber: null as string | null,
} as const;

export const TM = LEGAL.registered ? "®" : "™";

export function copyrightLine(now: Date = new Date()): string {
  const y = Math.max(LEGAL.year, now.getUTCFullYear());
  return `© ${y === LEGAL.year ? y : `${LEGAL.year} to ${y}`} ${LEGAL.owner}. All rights reserved.`;
}

export const TRADEMARK_LINE = LEGAL.registered
  ? `Jack O’Beers${TM} is a registered trade mark of ${LEGAL.owner}${LEGAL.registrationNumber ? ` (${LEGAL.registrationNumber})` : ""}.`
  : `Jack O’Beers${TM} and the Jack the bull logo are trade marks of ${LEGAL.owner}. A trade mark application has been submitted.`;
