/**
 * Sponsors and sponsorships. Michael named West of Scotland and Western Wildcats. What each one is, which way the sponsorship goes
 * and its logo and web address are NOT supplied, so none of that is written here. Each entry shows its name only until you add the
 * optional fields (and only add a logo or link once the sponsor has given permission).
 *
 *   name   as the sponsor writes it
 *   note   one short line, written by the shop (optional)
 *   url    the sponsor's own web address (optional, opens in a new tab)
 *   logo   a file in public/media (optional), only with the sponsor's permission
 */
export type Sponsor = { name: string; note?: string; url?: string; logo?: string; logoAlt?: string };

export const SPONSORS: Sponsor[] = [{ name: "West of Scotland" }, { name: "Western Wildcats" }];

export const SPONSOR_HEADING = "Sponsorship and community";
export const SPONSOR_LEDE = "The clubs and groups we are proud to be part of.";
