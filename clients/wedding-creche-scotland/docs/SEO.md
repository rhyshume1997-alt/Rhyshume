# SEO plan and implementation evidence

Status: prototype. Every page carries `noindex, nofollow` until launch (see `LAUNCH.md`). The production domain is unknown, so `https://www.weddingcrechescotland.example` stands in everywhere and is caught by `tests/launch-check.js`.

## Sources

The brief refers to supplied SEO research, two reusable search source documents and Google Keyword Planner ranges. **None of these were in the repository, on any branch, or anywhere this builder could reach.** No search volumes are quoted below, and none should be quoted on the site, until those ranges are supplied. The keyword map is built from search intent only. Once the ranges arrive, fill in the empty column. Don't round them or turn a range into a single number.

Public competitor check (28 Nov 2026, web search): no existing site for "Wedding Crèche Scotland" was found. Scottish results for the category are a mix of wedding nanny services, event childcare agencies and directory listings. That supports owning "wedding crèche" and "wedding childcare" as the core terms, and meeting "wedding nanny" searchers with fair, useful guidance rather than claiming to be one.

## Keyword map

One page per intent. No thin location pages: coverage across Scotland is handled in copy on `/our-childcare/`, not by a page per town.

| Search intent | Example queries | Page | Where it's targeted | Keyword Planner range |
|---|---|---|---|---|
| Wedding childcare (core) | wedding childcare scotland, childcare for weddings | `/` | Title, description, H1 support line, intro | Awaiting supplied research |
| Wedding crèche (brand and core) | wedding creche, wedding crèche scotland, creche for wedding | `/` and `/our-childcare/` | Brand name, title on `/our-childcare/`, "A wedding crèche" comparison | Awaiting supplied research |
| Mobile crèche | mobile creche scotland, mobile creche hire | `/our-childcare/` | Title, description, "A crèche at your venue" copy | Awaiting supplied research |
| Event childcare | event childcare scotland, childcare for events | `/` and `/our-childcare/` | Home title, coverage section mentions christenings, parties and corporate events | Awaiting supplied research |
| Wedding nanny (educational) | wedding nanny scotland, wedding nanny or creche | `/our-childcare/` | H2 "Wedding nanny or wedding crèche?", fair comparison, FAQ "Do you provide wedding nannies?" | Awaiting supplied research |
| Kids at weddings (planning) | kids at wedding ideas, kids table wedding | `/` | Seating cards, "A table of their own" | Awaiting supplied research |
| Enquiry (transactional) | wedding creche quote, book wedding childcare | `/enquire/` | Title, description | Awaiting supplied research |

### Wedding nanny searches

The page never says Wedding Crèche Scotland provides wedding nannies, and never suggests nannies are less qualified. The comparison says both can be excellent, describes when each suits a couple, and offers to point people elsewhere if a nanny is the better fit. That meets the searcher's need honestly, and is the content most likely to earn the click.

### Coordination with the Grow Childcare builder

Proposed split, for the project lead to confirm with the Grow builder:

- **Wedding Crèche Scotland owns:** wedding childcare, wedding crèche, wedding nanny (educational), mobile crèche, event childcare, kids at weddings.
- **Grow Childcare avoids:** wedding and event terms in titles, H1s and H2s. If Grow mentions events at all, it links to Wedding Crèche Scotland rather than competing with it.
- **Shared parent provider:** if both businesses belong to the same provider, one consistent Organization entity (name, URL) should be used in both sites' structured data, with `parentOrganization` added once the relationship is confirmed.

Nothing has been agreed yet. No Grow builder session was reachable during this build.

## Technical foundations implemented

| Item | Evidence |
|---|---|
| Unique titles (25 to 65 characters) | `tests/static.test.js`, test 1 |
| Unique meta descriptions (90 to 160 characters) | `tests/static.test.js`, test 1 |
| Absolute canonical URL on each indexable page | `tests/static.test.js`, test 2 |
| Open Graph (title, description, URL, image, size, alt, locale, site name) and Twitter large card | `tests/static.test.js`, test 2. Image: `site/assets/img/og-default.jpg`, 1200 × 630, 59 KB |
| `lang="en-GB"` | `tests/static.test.js`, test 2 |
| One H1 per page, skip link, `<main>` landmark | `tests/static.test.js`, test 3 |
| XML sitemap with the four indexable pages, no 404 | `site/sitemap.xml`, test 5 |
| robots.txt pointing to the sitemap | `site/robots.txt`, test 5 |
| No broken internal links or anchors | test 6 |
| No third-party requests. Fonts self-hosted | test 7 |
| Content in the initial HTML (seating cards, FAQs, comparison) | test 9. Also e2e "without JavaScript all six moments and the keepsakes are visible" |
| Clean, readable URLs | `/our-childcare/`, `/enquire/`, `/privacy/` as folders with `index.html`, so they work on any static host |

### Structured data

Only verified facts are included. The test suite fails if `address`, `telephone`, `priceRange`, `aggregateRating`, `review` or `openingHours` appear, because none of them are confirmed.

| Page | Types |
|---|---|
| `/` | `Organization` (name, URL, logo, areaServed Scotland), `WebSite` |
| `/our-childcare/` | `Service` (serviceType, areaServed, provider), `BreadcrumbList` |
| `/enquire/` | `BreadcrumbList` |
| `/privacy/` | `BreadcrumbList` |

Not added, on purpose:

- `ChildCare` / `LocalBusiness`: these expect an address and opening hours, and there's no public premises to list. Revisit if the client has a registered address they're happy to publish.
- `FAQPage`: Google only shows FAQ rich results for a small set of authoritative sites now, so it adds weight without benefit. The FAQs are plain HTML and fully crawlable.
- `areaServed` stays at country level until coverage (islands included) is confirmed.

## Analytics events

Configured in `site/assets/js/analytics.js`, subject to approval of a provider and to consent. Events go nowhere until a visitor allows analytics. Only whitelisted, non-personal properties can be sent, and the e2e test fills the form with identifiable values and checks none reach the event log.

| Event | When | Properties |
|---|---|---|
| `cta_click` | Any enquiry button or link with `data-track` | `location` (hero, header, rsvp_invite …) |
| `seating_card_select` | A visitor picks a moment on the seating board | `moment` |
| `faq_open` | An FAQ is opened | `question` (a short id) |
| `enquiry_start` | First interaction with the form | `form_version` |
| `enquiry_validation_error` | Send pressed with problems | `field_count`, `form_version` |
| `enquiry_submit_attempt` | Send pressed with a valid form | `form_version` |
| `enquiry_success` | The enquiry was accepted (the conversion) | `form_version` |
| `enquiry_failure` | Sending failed | `reason`, `form_version` |

Honeypot submissions from bots are never counted as enquiries.
