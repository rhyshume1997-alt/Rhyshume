# Local Business Site Design Playbook

Source: a study of the public "Construct Design" website library by Tobia Donadon (tobiadonadon.com/projects/construct/design), 9 Dec 2026.
Purpose: a how-to for building original, premium looking sites for small local clients (Rhys Hume web design).

## 0. What this is and what it is not

- Observed: I opened all 111 of the library's website designs in the live viewer (68 on the first two passes, the last 43 after creating a free account) and read each description and its controls. Apps (62) and components (261) were only sampled, see section 9. This is a look at the previews, not a code study.
- Not observed: any source code or build prompts. They sit behind a paid plan (from 15 euros a month). Nothing below is copied from Construct code. The build notes in sections 4 and 5 are general front end guidance written for this playbook.
- Licence as stated on the site: anything you make with the designs can be used in personal or commercial work with no credit, but you can't resell or share them as a kit. Rule for us: use these as study material, build our own versions, never paste their files into client work without a paid plan.
- Every demo business in the library is invented. Their prices, ratings, years in business and review counts are fake. Real client sites must never carry made up numbers.

## 1. What the good ones have in common

1. One huge headline that does the job of the logo. Short, plain claim ("Keep the weather out", "Plumbing, done right").
2. A real photo of the person or place doing the work, large, behind or beside the headline. No icons or stock illustration up top.
3. One working widget that does the site's main job. Not a form buried at the bottom.
4. One pinned scroll scene, where the page holds still while something changes as you scroll (a counter, a timeline, a before and after).
5. Trust numbers close to the hero (years, jobs, rating), small and plain.
6. One accent colour on a calm base, with the accent swappable in the demo (three swatches).
7. Short copy. A headline, one sentence and one button.
8. A phone friendly call button or quote button always in reach.
9. Each demo has a "scrolls itself" switch and a pace control. That is a demo feature so a visitor can watch the scroll scene without scrolling. We do not need it on client sites.

## 2. Widgets by trade (what the demo did, what we could build)

| Trade | What the demo showed | Our version |
|---|---|---|
| Roofing | Postcode "do you cover me" check, photo upload of the damage, price estimator in a written line | Postcode check against the client's real areas, photo upload on the enquiry form, estimator only if the client gives real price bands |
| Gardens | Postcode cover check, before and after, plan prices by season | Cover check, before and after from the client's real jobs |
| Plumbing and electrical | Request form with tap chips (what do you need), emergency strip, callback form, step by step call out | Chip form that sends an email, emergency number in the top bar |
| Dental and health | Tap a tooth planner, find a doctor, booking demo | Treatment picker that leads to an enquiry, not a fake booking |
| Restaurant and bar | Booking widget that finds a table, menu that scrolls itself | Link to the client's real booking system |
| Spa and sauna | Booking widget, gift card fill, carousel of treatments | Same, using the client's real booking tool |
| Hair and beauty | Booking, services, team and photos in a grid | Real team photos only |
| Accountants and law | Estimator, practice areas as an accordion, consultation form | Accordion plus a plain enquiry form |
| Engineering and precision tools | Product cards with add to cart, film strip, events, quote form (the Ferrant demo is a CNC tool maker) | Good model for JNR Engineering and Marpet: product or capability cards plus a quote form |

## 3. Layout recipe for a local client page

1. Top bar: business name, phone number, one button.
2. Hero: huge headline, one sentence, main button, widget beside or under it, real photo behind.
3. Trust strip: only facts the client has confirmed in writing.
4. Services as a list with thin rules, not a grid of identical cards.
5. Pinned scene: one idea that moves with the scroll (steps of how it works, before and after, or a counter).
6. Proof: real reviews with the client's permission, real photos.
7. Enquiry band with the form.
8. Footer with contact details, areas covered and privacy notice.

## 4. React building blocks to ask for

These are suggestions for how to build the same behaviours from scratch.

- Pinned scene: a tall wrapper with a sticky inner frame. A scroll progress value from 0 to 1 drives what shows. Use transform and opacity only.
- Scroll progress hook: read progress from scroll position inside the wrapper, update with requestAnimationFrame, no layout reads in the loop.
- Count up number: animates when it enters view, finishes on the exact real value.
- Chip form: tappable options that fill a hidden field, then a normal form post.
- Postcode check: front end matches against a list of covered outward codes the client gives us. Do not call it a guarantee.
- Before and after slider: two real photos, a drag handle, keyboard accessible.
- Accordion for services, with one open at a time.
- Accent swatch is a design tool only. On a client site pick the one accent and stop.

Quality rules for every block: respect reduced motion (turn the scroll scene into stacked static sections), keep it usable with the keyboard, test on a phone first, keep images lazy loaded, no layout shift.

## 5. Our own design rules (from Rhys's standing rules)

- No AI look: flat, left aligned, uneven spacing, no gradient text, no glows, no purple blue gradients, no pill buttons, no round icons above headings, no pure black or white.
- Animate only transform and opacity, ease out, no bounce, one staggered hero entrance.
- Fonts: pick the client's own fonts if they have them. Otherwise one heading font and one body font.
- Real photos only, with consent for any person in them. No AI pictures of children.
- No invented facts, prices, reviews, rankings or years. Missing content shows as a marked placeholder.
- Copy is written by Rhys and used exactly as given.

## 6. Prompt template for building a page from this playbook

"Build a one page site for [business] in [town]. Use the layout recipe in section 3 and the widget for [trade] from section 2. Use only these facts: [list]. Use placeholders for anything not listed. Photos: [slots]. One accent colour: [colour]. Follow the design rules in section 5 and the building blocks in section 4. Test at phone width first and give me desktop and phone screenshots at the top, middle and bottom of the scroll."

## 7. Photo and type moves worth borrowing (second pass)

Seen in the live previews. Most of these demos are tech or consumer brands, so only some suit a local client. What carries over:

| Move | Seen in | Local client use | Watch out |
|---|---|---|---|
| Giant headline with the subject overlapping the letters | Slate, Limelight, Vigil | A real photo of the owner or a finished job sits in front of or behind the business name | Needs a clean cut out or a photo with space. Do not fake it with AI |
| Photo shown through a frame (train window, round window) | Wayside, Nocturne | Van window, shop door or garden gate framing a real job photo | Keep it one frame, not a gimmick on every section |
| Hotspot labels pinned on a real photo | Slate | Joiner, builder, roofer: tap a spot on the job photo to see what was done there | Labels must be facts the client confirmed |
| Row of portrait or job photos that expands on scroll | Mantle | Team or finished jobs strip | Consent for every person shown |
| Serif headline with one italic phrase | Sora, Ora | Warm trades, cafes, wedding and events | Not for Lesley's sites, she asked for plain and old school |
| Scrapbook or paper layout (tape, polaroids, notes) | Juno | Craft, bakery, florist, childcare activities | Only with real photos, and never children without consent |
| Light or colour accent swatches | Vigil, Sora, Ora, Vesper, Limelight | Design tool only. Pick one and stop | |
| Live demo panel beside the hero | Quanta, Timbre | Not needed for local trades | Skip |
| Floating tiles and glass cards | Vesper, Stratus, Orla | Skip for local trades, this is the app and SaaS look | Clashes with the no gradients and no glows rule |

Rule of thumb from the second pass: the strongest local ideas are a large real photo, a big plain headline and one interactive thing on the photo. The glossy tech demos are not a good fit for a plumber or a nursery.

## 7b. Third pass: what the last 43 added for local clients

Most of the last 43 are tech, finance, fashion or brand showpieces. The ones worth using for local clients:

| Site | What it did | Local client use | Watch out |
|---|---|---|---|
| Harvest | Veg box with a plain headline about picked Tuesday, at your door Thursday, a box size slider and a subscribe or one off choice | Deli, farm shop, bakery, any client with a weekly order or a pick up day. A written timeline of the week is more convincing than a slogan | Only real delivery days and prices from the client |
| Coldfield | Full width farm landscape, one headline, three short facts at the bottom, one button | Simple trade or farm hero. Three confirmed facts under the headline is all the trust strip needs | Needs a real photo with space for the headline |
| Calder & Vane | Courtroom photo, headline, two big numbers, one Find a lawyer button | Law, accountancy, any professional service. Two stats near the top | The numbers in the demo are invented. Ours must be confirmed in writing |
| Solene | Giant lowercase business name under a photo, short line about hours and what you get | Spa, bathhouse, studio, salon. The name as the biggest thing on the page | Name must be legible at phone width |
| Alpina | Scenic photo, headline running behind the train, a tour length slider, book a cabin button | Holiday lets, B and Bs, tours. A slider that changes what the price covers | Do not fake availability |
| Bloom | Day chooser (Thu, tomorrow, today) beside a calm photo and a short promise | Any client who books by day. Show next available days as a plain choice | Link to the real booking tool |
| Ferment | Huge two word headline over the product, a short menu list with prices on the right | Wine bar, brewery, deli. Menu or price list sitting inside the hero | Real prices only |
| Madder and Pith | Product on a plain wall, colour or size chips, price, add to bag | Shops with a few products. Chips instead of dropdowns | Needs real stock and a real checkout |
| Furrow | Map pins with small info cards on an aerial photo | Garden, farm, landscaper, estate agent. Pins on a real photo of the job | Facts only |
| Marrow | Plain object (a door) placed in a flat field of colour, headline either side | Joiner, locksmith, builder. One real product photo on a clean background | Do not copy the lawn photo style, shoot our own |
| Dozen, Gassa, Kron, Haze, Gale | Poster style layouts with big colour blocks and heavy type | Skip for local trades, this is a brand studio look | Loud, and it clashes with Rhys's no AI look rules |
| Overdrive, Klef, Lumen, Signal, Relay, Canopy, Ledgerline, Pitch, Forge, Nova, Vault, Tidal, Nightshift, Kin, Farsight, Apogee, Sayso, Aerie, Halcyon, Commons, Ritaglio, Hana, Leo, Petal, Afterlight Archive | Tech, finance, creative portfolio or fantasy brand demos | Skip for local trades | |

Third pass rule of thumb: the useful local ideas are a plain written timeline (Harvest), the business name as the biggest thing (Solene), a day or option chooser that leads to the client's real booking tool (Bloom, Alpina), and a menu or price list inside the hero (Ferment).

## 8. Sites reviewed (all 111 websites)

First pass: Timbre, Prismfall, Pupil, Rootwork, Atelio, Furnace, Heliora, Duely, Sorrel, Aurin, Plume, Askel, Kiln, Fjord, Helixa, Ouvra, Signa, Odile, Corvane, Parity, Velour, Halyard, Spectra, Moss & Mortar, Retrace, Ferrant, Arcfield, Ridgeline Roofing, Thistle & Rake, Stonefold, Harlow & Vane, Tally & Pine, Voltline Electric, Calder Health, Marlo's, Lumen Dental Studio, Ember Bathhouse, Maison Olive, Fernway, Yarrow, Ferry.

Second pass: Refract, Saltbox, Rota, Auge, Cusp, Verso, Indaco, Aloft, Catena, Tessel, Ostra, Ondo, Vigil, Orla, Runa, Mantle, Sora, Ora, Limelight, Vesper, Juno, Stratus, Wayside, Halation, Nocturne, Slate, Quanta.

Third pass (after the free account): Coldfield, Afterlight Archive, Marrow, Calder & Vane, Overdrive, Kron, Klef, Gale, Haze, Farsight, Solene, Commons, Apogee, Sayso, Furrow, Ritaglio, Leo, Alpina, Hana, Petal, Aerie, Halcyon, Forge, Kin, Nightshift, Nova, Vault, Ciao, Pitch, Dozen, Gassa, Lumen, Madder, Pith, Maison Sel, Signal, Relay, Canopy, Ledgerline, Ferment, Harvest, Bloom, Tidal.

Not reviewed in full: most of the 62 apps and most of the 261 components (see section 9 for the sample).

## 9. Apps and components (sampled only)

Free Construct account created 9 Dec 2026. It opens all 434 designs in the preview, but code and prompts still need the paid plan (15 euros a month) apart from 4 free code copies. Nothing was scraped. This section is from looking at the previews, and it is a sample: about 20 of 62 apps and about 12 of 261 components. The rest are not reviewed.

Apps are phone screens, so only the patterns carry over to a local business site:

| Pattern | Seen in | Local client use |
|---|---|---|
| Booking in three steps: pick a thing (chips), pick a date (strip of days), pick a time (chips), then price and a book button with a deposit note | Tennis courts booking app | Any client with bookable slots. Link to their real booking tool, do not fake availability |
| Category chips above a plain list with a photo, name and price | Food ordering app | Cafe, deli, takeaway menus. Prices only from the client |
| One big headline with a short list of links under it | Marigold subscription app | Plain landing page structure |
| Event card (poster, date, RSVP) | Housewarming and Summer Social screens | Events page for a pub, nursery open day or wedding venue |

Components, the ones useful for local sites:

| Component | What it did | Local client use |
|---|---|---|
| Numbered services list | Rows with thin rules, a small photo that grows when the row opens | Section 3 step 4, services as a list not a grid |
| Dated schedule list | Rows with date, title, type and place, a photo that follows the cursor | Term dates, events, opening times as a plain table with an optional photo |
| Our work rows | Coloured rows with an arrow, one row fills on hover | Portfolio or job list for a trade |
| Big word carousel | One huge word with arrows and a 01 of 03 count | Three values or three promises, only with real wording |
| Footer layouts | Four link columns, small legal line | Contact, areas covered, privacy notice |
| Date wheel picker | Scrolling month, day, year wheels | Skip, a normal date input is better on a phone |
| Venn diagram, charts, dot matrix weather | Decorative or app dashboard pieces | Skip for local trades |

## 10. If you want the code level study

The Construct code is paid and the licence says no sharing as a kit, so we did not extract it. The reverse engineer anything skill only runs on your home laptop. If you want deeper study later, run it there on the live preview pages for behaviour only (scroll triggers, easing, timing), write our own version, and never paste their files into a client build.

## 11. Trial brief: redesigning Lesley's three drafts with this playbook

Purpose: see whether the playbook gives a different result on the current drafts. Facts come only from Lesley's facts register in the repo and from what she has actually said. Anything not confirmed shows as a marked placeholder.

What Lesley has actually asked for (use as hard limits):
- She likes plain, old school sites and picked the Mix and clean design.
- Clarkston After School Service: wording changes only. Walking bus text, Healthy Eating in Schools and Setting the Table guidance with allergies, a How do I book section, and registration and amendment fee wording moved into the fees section.
- She wants a call next week.

Use these parts of the playbook for her sites:
- Section 3 layout recipe, steps 1, 2, 3, 4, 6, 7 and 8 (skip the pinned scene unless she says yes).
- Section 7b: Harvest style written timeline for How do I book (steps in plain words), Solene style name as the biggest thing for Grow Childcare, Bloom style day chooser only if there is a real booking route.
- Section 9: numbered services list and the plain dated schedule list for session times and term dates, only from confirmed facts.
- Section 5 design rules for everything.

Do not use for her sites: scroll films, glass cards, glows, scrapbook layouts with children's photos, serif italic flourishes, or any demo number.

Prompt to paste (fill the brackets):

"Redesign the [Grow Childcare / Clarkston After School Service / Wedding Crèche Scotland] draft. Keep the Mix and clean direction. Use the playbook sections 3, 5 and 7b. Use only facts from the facts register and what Lesley has confirmed. Mark any missing fact as a visible placeholder. No invented numbers, reviews, prices or years. Plain, old school feel. Give me the current draft and the new version side by side at phone width and desktop width, plus a short list of what changed and why."

How to judge the trial: if the output changes the layout and feel but breaks any of her limits above, the playbook is steering too far and we trim it. If it only changes colour and fonts, the playbook is not adding anything for her kind of site, and it is better kept for trade and premium clients.

