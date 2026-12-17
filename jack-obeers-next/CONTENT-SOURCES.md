# Where each part of the site gets its content, and how an edit reaches the site

Audit of 17 December 2026. The rule: whichever place Michael edits, the site must show the same thing. Where a place is not wired to the site, it is listed under "Not joined up".

## Joined up (edit in either place, the site follows)

| Content | Edited in | Reaches the site |
|---|---|---|
| Products: beer, cider, wine, deli, hampers, art, merch, events (the type decides the page) | Shopify admin, or Owners > Products (which writes to Shopify) | Shopify edits within about 5 minutes. Owners edits refresh the whole site at once. |
| Live / Coming soon / Out of stock / Not live | Shopify, or the Owners buttons (same Shopify product) | As above |
| Tap list (On tap, and the Beers, Ciders or Wines page by each tap's type) | Owners > What is on tap | Refreshes On tap, Beers, Ciders and Wines at once. A tap whose name matches a Shopify product shows once. |
| Menu, About us, hours, delivery areas, banner, contact (footer), offers, events | Owners section | Refreshes at once |

## A product that does not show

Shopify only gives the site Active products published to the Headless channel. Draft and Archived never reach it. An Active product also needs a type the site knows (Beer, Cider, Wine, Deli, Hamper, Artwork, Merchandise, Event, with some variants such as Draught, Perry, Rosé). The Owners product list now warns on any product whose type is not recognised.

## Not joined up (decisions needed, nothing changed yet)

1. Phone, email and address are fixed in `src/lib/brand.ts` and used on many pages (sticky bar, heroes, menu, order page, hampers, privacy, llms.txt, schema). Owners > Contact only changes the footer and notification emails.
2. "23 taps" is written in about ten places (home, menu, bottle shop, draught club, West Highland Way, llms.txt, page descriptions). The tap list can hold any number, so these can disagree with it.
3. The FAQ answer on opening hours is fixed text (Wednesday to Monday, 11am to 7pm), while the hours shown in the footer come from Owners > Hours.
4. Product types with no page on the site (spirits, soft drinks, glassware, gift cards, kombucha and so on) are never shown. They need a page, or a type of their own.
5. Tap beers are not in "Find me a beer" or the site search, which only read Shopify products.
6. If the owners settings cannot be read from Shopify, the site falls back to the built-in tap list, menu and hours instead of failing. The failure is logged.
