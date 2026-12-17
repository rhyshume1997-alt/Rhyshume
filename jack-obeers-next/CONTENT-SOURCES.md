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

## Joined up on 17 December 2026 (after the audit)

- Phone and email: every page, the FAQ, llms.txt and the schema now read Owners > Contact (`getShopContact` in `src/lib/contact.ts`). A test fails if any file goes back to the fixed numbers.
- "Find me a beer" also points at beers on the tap list, using a tap's flavour profile where the site has one, otherwise only the flavour words in its own description. Taps show "On tap right now" and an Order a bottle link, never an Add button.
- Tap lists cope with duplicate names, an unknown ABV (hidden, not shown as 0%) and an empty list.
- "23 taps" is correct and is kept. It is a selling point for the shop, not a count of what is pouring.
- Products that are in the shop but not sold online sit in Shopify as Draft, or are not published to the Headless channel. That is expected and they stay off the website.

## Still open

1. Address: Owners > Contact now has Street, Town and Postcode, and every page, the directions link, llms.txt, the FAQ and the schema follow it. Not covered: the written page titles and search descriptions (for example the bottle shop page) still say 13 Station Road, and the event schema's venue. The fixed map coordinates are left out of the schema once the address is changed, since they would point at the old place.
2. The FAQ opening-hours answer is fixed text but is marked "confirm" and is not shown on the page. The hours shown to customers come from Owners > Hours.
3. Product types with no page on the site (spirits, soft drinks, glassware, gift cards, kombucha and so on) are never shown. They need a page, or a type of their own.
4. If the owners settings cannot be read from Shopify, the site falls back to the built-in tap list, menu and hours instead of failing. The failure is logged.
