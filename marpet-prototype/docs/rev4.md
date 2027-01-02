# Rev 4 homepage design study

Private design preview only. The Rev 4 brief replaces the Rev 3 homepage's visual direction. Every other page keeps its Rev 3 styling and content.

Reference package: the private Rev 4 handoff package (kept outside this repository). The ZIP was rebuilt from the README, the SHA-256 check returned OK, and it was extracted outside this project. Before building I read everything in the package: `Opus Brief.txt`, `Media Notes.txt`, `preview.html`, `Desktop.png`, `Mobile.png`, `Desktop.mp4`, `Mobile.mp4` and the four pieces of artwork.

## What the homepage is now

| Section | Built from | Notes |
|---|---|---|
| 01 Emblem hero | `logo.webp` full width, live HTML headline, the company SVG in the header | Steel on the right, with the lower weld and plate edge in frame. The pale section opens from the plate edge along a slope. On phones the whole emblem sits below the text. Navigation keeps Services, Our work, About, Team and Contact, and Request a quote (`contact.html#enquiry`) is visible from the first frame. |
| Opening | `weld.webp` cut to `logo.webp` | See "The opening" below. |
| 02 What we make | One Marpet photograph seen through the MF symbol | The clip paths are the first five paths of `site/assets/img/logo-traced.svg` (three bars and the two bars of the F), read from the file at build time. All four pieces clip the same image geometry, so together they show one continuous photograph. The seven rows are real links to the service pages. Hover, keyboard focus or a first tap chooses a row; a second tap opens the page. "Ask about this work" goes to `contact.html#enquiry`. On phones the chosen photograph and description stay pinned in view while the list scrolls past. |
| 03 Weld detail and workshop story | `weld.webp` full width, then live text | The contact point stays in frame on phones too. The approved About facts (incorporated 1997, time-served tradesmen, reputation) and the three process steps are kept, along with materials, sectors and area. |
| 04 In production | All 11 Marpet project photographs on `rail.webp` | The rail is fixed decorative foreground, and the photographs sit on it. They only move when someone browses: swipe, trackpad, Previous and Next project buttons, arrow keys on the focused track, or mouse drag. Each caption links to its project page. Each photograph opens the existing viewer, and focus returns to the photograph when it closes. A photograph that fails to load is labelled and links to its project page instead of opening an empty viewer. Vertical scrolling is never taken over. "All 11 projects" goes to Our work. |
| Customers and sister company | Approved content | The customer list, JNR Engineering as sister company, and the LinkedIn note (page address still to be added). |
| 05 Nameplate | `plate.webp`, used once | Real `tel:` and `mailto:` links on the clear metal. Request a quote goes to `contact.html#enquiry`, not the prototype's mailto. On phones the heading and quote link sit above the plate, which then carries the phone number and email, as in the mockup. |
| Footer | Nameplate row plus the full existing footer | The brand, address and Back to top row from the mockup, above every existing column, the legal line (SC172812, VAT) and the privacy link. |

The blue accent (`#234edf`, `--r4-blue`) and the mockup's sample copy were offered for review only. The blue is used as proposed. All copy on the page is approved copy from `content/`, except the design's own headings ("Metalwork made to fit", "What we make", "From drawing to factory floor", "In production", "What do you need made?") and the two lines the brief gives for the workshop story. No new business claims.

## The opening

**There is no moving weld footage.** The opening is an editorial cut between two stills, as the brief allows:

1. `weld.webp`, the close-up, fades up from black and pushes in slowly for 1.2 s.
2. It cuts to `logo.webp`, framed so that the weld at the foot of the first bar sits where the close-up's bead was. Position, length and angle are matched, and the angle difference is taken out during the pull-back.
3. The camera pulls back (1.65 s, expo in/out) to exactly the hero's own framing. The headline rises line by line, then the lead and link follow.
4. The layer hands over to the page's own image on the same pixels, and its inline styles are removed.

About 3.3 s in total. It is silent, plays once per session (`sessionStorage mp-open4`; `?intro` forces it, `?static` skips it) and can be skipped with the Skip button, scrolling, the wheel, touch, Escape, Page Down or the space bar. It doesn't play with reduced motion or data saver. If both stills aren't decoded within 900 ms, the finished hero is shown instead. No spark, arc or light is drawn: the light in the first shot is the one in the still.

The close shot is soft because `logo.webp` is enlarged about 3× at the cut. A genuine, authorised close-up of the emblem being welded would replace step 1 and remove that softness.

## Privacy of the artwork

The four pieces of artwork are AI-generated concept material: visual branding only. They are never in the project gallery, never described as Marpet's premises or work, and never on any page but the homepage. A unit test enforces this.

The Rhyshume repository is **public**, so the artwork is *not committed*: `marpet-prototype/site/assets/rev4/` is excluded through `.git/info/exclude`, which is itself uncommitted. A fresh checkout therefore renders the homepage without its steel images, and `links and assets resolve` fails on `index.html` until the files are copied in from the handoff package. Public use needs Rhys's approval.

## Remaining differences from the mockups

- **Services mask shape.** The mockup approximates the MF symbol with straight polygons in a 1.68:1 box. The brief asked for the exact symbol paths, which give rounded ends and a 2.05:1 shape, so the mark is a little shorter than in the mockup at the same column width.
- **Service descriptions** are the approved `lead` text, not the mockup's sample lines. Image per service: conveyors use IMG_0272 (as in the mockup); the rest use each service's approved hero photograph.
- **Extra approved content**, not in the mockup, is kept in the design's typographic language: the About facts, the three process steps and facts, the customer list, JNR and LinkedIn, and the full footer. The page is therefore longer than the mockup (5,566 px against 4,255 px at 1440 wide).
- **Gallery** shows all 11 real projects. The mockup's "Stainless steel side table" isn't in the approved record, so it's left out.
- **Nameplate link** reads "Request a quote" and goes to the enquiry form, instead of "Email us for a quote".
- **Header.** The phone number is left out of the homepage header, as in the mockup; it's on the nameplate and in the footer. Team and Contact are added.

## Checks

- `npm run typecheck`: 0 errors
- `npm test`: 145/145 (homepage tests rewritten for Rev 4: artwork only on the homepage and never as a photograph; all projects on the rail with viewer links; seven service links; the mask built from the brand paths; tel, mailto and enquiry route; every nav destination; no demonstration mailto)
- `node test/browser.cjs`: 340/340, including axe at desktop, tablet and phone. New checks: opening start, skip by scroll and by button, length, once per session, slow-connection fallback; the continuous photograph in the mask; hover, focus and Enter on services; Previous/Next, arrow keys and reaching the last project; vertical wheel over the gallery; viewer focus return; the failed-photograph path; the nameplate links and the enquiry route; the phone menu and Escape; first tap chooses without moving the page, second tap opens; reduced motion; no JavaScript.
- Root `node --test test/*.test.js`: 154/154
- Inspected at 360, 390, 768, 1440 and 1920 px with no sideways scroll. Tablet type has minimum sizes.

No enquiry was submitted. Nothing was deployed, merged or shared.
