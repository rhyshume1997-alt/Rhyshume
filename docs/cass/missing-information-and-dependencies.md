# CASS: missing information, conflicts and dependencies

Captured 2026-11-28 from the live site. Nothing below is decided. "Lesley" means the CASS contact who confirms content, as named in the brief.

## A. Conflicts on the existing site (need a decision, not a guess)

| # | Topic | What the site says | Where |
|---|---|---|---|
| C1 | Breakfast club start | "from 7.30am" | Home, /our-services |
| | | "7:45-9am" (Mon to Fri) | /contact-us |
| | | Holiday full day starts 7.45am | /prices |
| C2 | Number of settings | "6 services" / "6 separate branches" | Home, /our-services |
| | | "each of our five settings" | Home (Our Mission) |
| C3 | Holiday club closure | "closing only for public holidays and over the Christmas holiday break" | /holiday-club |
| | | "excluding public holidays and the week between Christmas and New Year" | /our-services |
| C4 | Holiday club scope | "year round care" | /holiday-club |
| | | "full day cover during East Renfrewshire Council school holidays" | /our-services |
| C5 | Prices | "applicable from 1st January 2027" (today is 28 Nov 2026). Which prices apply now? | /prices |
| C6 | "Term time" vs "non term time" families | Holiday full day is £40 or £45 depending on which. Not defined anywhere. | /prices |
| C7 | History | "Established 2014" / "running since 2014", but the Carlibar registration number looks like 2025 and Giffnock 2023 | /our-services |
| C8 | Business address in structured data | "119 A Busby Rd", no town or postcode. Matches none of the six venues. | Home JSON-LD |

## B. Missing content (nothing to publish yet)

1. Service manager name, role and photo for each of the six services, plus the holiday club. None are on the live site. Needed for the directory and the lanyard rail.
2. Opening times per service (once C1 is settled), and whether each service offers breakfast club, after school care and holiday cover. The live site states this site-wide only.
3. Street address and postcode for the Carlibar venue. The live site only says "Located in Carlibar Primary School".
4. Approved short introduction for each manager (badge back).
5. Written permission for every staff portrait and any photo of children. The live site's gallery and testimonials sections render empty, and its images are stock or unlabelled. There are no approved CASS photographs in this repo.
6. Testimonials, if any, with permission to quote.
7. FAQ answers: only questions CASS can answer from its own handbook. Pulling from the Family Handbook needs a copy.
8. Recruitment: who receives applications, what roles are open, whether the "We're Hiring" form stays.
9. Holiday club: its own enquiry inbox and booking route. Today it is hello@ with no Famly link.

## C. Routing and integrations (decide before anything is wired)

- Enquiries: confirm each service manager's inbox. The existing per-service mailboxes (riverside@ and so on) are the likely target but belong to the client to confirm.
- Existing Famly enquiry form: keep the exact URL working. Decide whether the new form sits beside it or later replaces it.
- Recruitment form currently takes CV attachments. Attachments hold personal data, so the new route needs a data protection decision. The prototype takes no file uploads.
- Payment references on /prices (Edenred, Sodexo, Tax-Free Childcare reference) and Care Inspectorate numbers are held back from the prototype until confirmed. They are in `services.draft.json` marked as held back.
- Protected infrastructure: domain registrar, DNS (especially MX records), and email hosting stay untouched. I cannot see DNS from this environment, so the record set has to come from CASS or the domain owner before any migration plan is approved.
- External citations: Giffnock Primary's school blog lists CASS's Giffnock email and phone. Schools and directories likely cite other contact details, so no mailbox or number should change as part of the redesign.

## D. Dependencies I was told exist but are not in this repo

| Item | Status |
|---|---|
| Original `TeamLanyardRail` React component and its dependency list | Not found in the repo, its history or this machine. Cannot be adapted until supplied. |
| Component licence | Cannot be verified without the source. |
| Project lead's architecture and file ownership boundaries | Not found. The repo is Rhys Hume's own site, so I do not know which folders the Wedding Crèche Scotland and Grow Childcare builders own. |
| Discovery notes | Not found. |
| SEO research (sampled local search observations) | Not found. |
| Grow typography (for the Manrope / DM Sans comparison) | Not found. |
| Search Console export (up to 12 months) | Not available here. Needs the property owner to add access or export queries and pages. |
| Agreed viewport sizes | Not supplied. I propose 375, 768 and 1280 wide, plus 1920 as a check. Please confirm. |
| Impeccable | A skill pack installed with `npx impeccable install` (impeccable.style). Not installed here. I will verify the critique, audit and detector overlay commands when I install it, before I report any result. |

## E. Technical notes about the existing site

- Built on GoDaddy Websites + Marketing (generator tag `Go Daddy Website Builder 8.0.0000`). It cannot host a custom static or React build. Moving to a new build means moving hosting, which means a DNS change. That needs the client's approval, a rollback plan and an email-safe DNS review. Not done and not proposed for now.
- No analytics tag is visible in the static HTML, although the cookie banner mentions analytics. GoDaddy may inject its own. This needs confirming in the account.
- Only five URLs are in the sitemap. Trailing-slash variants such as `/our-services/` return 200. I did not check which canonical that variant carries. `/404` is disallowed in robots.txt.
- Google can only show what it has indexed, and I cannot see that from here. A web search for `site:` returned nothing useful, so the indexed URL list needs Search Console.
