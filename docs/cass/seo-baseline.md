# CASS: SEO baseline and migration protection

Evidence captured 2026-11-28. Raw pages are in `evidence/live-snapshot-2026-11-28/`. Per-page metadata is in `url-inventory.csv`.

## What I could verify

- Five indexable URLs in the sitemap: `/`, `/our-services`, `/holiday-club`, `/prices`, `/contact-us`. Each has a self-referencing canonical.
- `robots.txt` blocks only `/404`.
- Pages are server-rendered by GoDaddy, so the text is in the initial HTML.
- Only the home page has structured data: one `LocalBusiness` block with a Busby Road address and coordinates. It has no phone, opening hours, postcode, locality or country (`addressCountry` is empty), and its `@id` is an odd `http://…com` string.

## What I could not verify (needs Search Console or the SEO research)

- Which pages Google has indexed, and any rankings. A web search for `site:` returned nothing usable. Observed rankings in the supplied SEO research are sampled, not guaranteed, and that research is not in this repo.
- Queries, clicks and impressions by page for the last 12 months.
- Whether GoDaddy injects analytics.
- Redirect behaviour for `http://`, `www.` and trailing-slash URLs. Requests through the proxy were intermittently reset, so I do not trust my one result: `/our-services/` returned 200.

## Observations on the existing pages

| Page | Observation |
|---|---|
| `/` | Title is only the brand name (30 characters). No H1 that says what the service is. The H2 "Providing out of school care for families across East Renfrewshire" carries the useful words. Photo Gallery and Testimonials headings have no visible content. Two alt texts describe a landscape with mountains and a lake, so these are placeholder images. |
| `/our-services` | Best page for local intent: it names all ten schools, the six services, hours and addresses. Title "After School Childcare Services" is good but has no place name. Service blocks are plain text under bold headings, not individually linkable. |
| `/holiday-club` | Very thin (about 90 words). Title mentions Clarkston, but the page names no dates, ages, price, or how to book beyond an email address. This is the clearest content gap and fits your holiday club opportunity. |
| `/prices` | Useful FAQ style content. Prices are labelled "from 1st January 2027", which is ambiguous today. No FAQ markup. |
| `/contact-us` | Title duplicates the home page (brand only). Meta description is generic and promises "Clarkston" care only. |

## Rules for the rebuild

1. Keep all five URLs exactly as they are. No redirect is needed if the paths do not change, so I propose none.
2. Do not create one page per school or town just for search. The directory on `/our-services` carries every service with a stable anchor (`/our-services#riverside`), and the home page links to those anchors.
3. Any new page (breakfast club, after school care, recruitment) is additive. It needs a reason beyond keywords and CASS's confirmed facts, and it needs the sitemap, internal links and a title written from the inventory.
4. If hosting changes, run a before and after crawl of the five URLs and the anchors, compare titles, descriptions, canonicals and status codes, and block launch on any difference nobody approved.
5. No change to DNS or email while any of this is a prototype.

## Foundations I will build once architecture is approved

- Unique title and description per page, written from the existing ones so their strengths carry over, with East Renfrewshire and the school names added where they are true.
- JSON-LD: one `Organization`, one `ChildCare` (a `LocalBusiness` type) per service with address, telephone and email, `areaServed`, and `openingHoursSpecification` only after hours are confirmed. `FAQPage` only for questions visible on the page. No ratings or reviews unless real and permitted.
- Plain-language answers near the top of each page for the questions parents ask ("Which service covers my child's school?", "What time does breakfast club start?"), built from confirmed content so AI answer engines and Google quote correct facts.
- `sitemap.xml`, `robots.txt`, canonicals, `lang="en-GB"`, Open Graph images, and a proper 404.
- Analytics: privacy-first, consent-aware, tracking only directory opens, service enquiries, holiday and recruitment enquiries, phone and email clicks, and Famly clicks. Needs CASS's decision on tool and cookie wording.
- Search Console set up before any migration, so a before and after comparison exists.
