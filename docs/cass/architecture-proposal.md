# CASS: architecture proposal for approval

Status: **proposal, not approved.** The brief says the prototype follows architecture approval, and the project lead's architecture was not in the repo, so this is my recommendation to be accepted, changed or replaced. Nothing here changes the live site, DNS, email or any production integration.

## 1. Approach in one paragraph

A static, server-rendered site. Every service fact is in the first HTML response. The directory is native HTML (`<details>`), so it works without JavaScript. The lanyard rail is the only React piece, mounted as one island on top of a plain HTML staff list that already carries the names, roles, services and contact links. If the island fails or the visitor prefers reduced motion, they still get the full information.

## 2. Decisions I need from the project lead

| # | Decision | My recommendation |
|---|---|---|
| D1 | Where does the CASS build live? | A separate folder, `sites/cass/`, with its own build and its own noindex Vercel preview project. Never under the public rhyshume.co.uk root. Not touching `docs/`, `api/`, or any other builder's folders. Please confirm the file ownership boundaries, because I cannot see them. |
| D2 | Static HTML plus one React island, or a full React/Vite app? | Static plus island. It keeps the SEO surface simple and fast. Final call needs the original `TeamLanyardRail` source and its dependency list. |
| D3 | Does CASS stay on GoDaddy for now? | Yes. The prototype lives on a private preview URL. Any move off GoDaddy is a separate approved migration with a DNS and email review. |
| D4 | Typography | Compare Manrope and DM Sans on real CASS copy at 375 and 1280 wide and pick one. I have not seen the Grow typography. Self-host, so no Google Fonts request. |
| D5 | Viewports for testing | 375, 768, 1280, plus a 1920 check. Please confirm or give the agreed sizes. |
| D6 | New pages beyond the existing five | Only if they are justified by confirmed content: breakfast club, after school care, recruitment. Default is to keep them as home page sections. |

## 3. Page map (existing URLs unchanged)

| Path | Role |
|---|---|
| `/` | Hero ("Familiar faces, happy afternoons." and "Find your local service"), service finder entry, childcare overview, managers (lanyard rail), life at CASS noticeboard, parent information, FAQ, recruitment, contact |
| `/our-services` | Full directory (the six services plus holiday club), one expandable row each, anchor links (`#riverside` and so on) |
| `/holiday-club` | Expanded: who it is for, hours, price (once confirmed), how to enquire, held at Riverside |
| `/prices` | Kept as a plain FAQ page. Prices appear only once the January 2027 question is answered |
| `/contact-us` | Service picker, enquiry form, existing Famly link, hello@ for general questions |

No location pages are created purely for SEO.

## 4. Service directory

- One `<details>` per service in the initial HTML, with the summary showing the name and schools served. Panel: schools served, venue and address, opening times, services, manager, contact actions (email, call, enquire). No cards, no icon sets, one expand chevron, hairline dividers.
- Keyboard: native `Enter` and `Space` on the summary, Tab order unchanged, visible focus ring. Optional `name` attribute for single-open grouping if CASS prefers it.
- Reduced motion: height animation only when `prefers-reduced-motion: no-preference`. Otherwise it opens instantly.
- Direct links: each row has an `id`. A short script opens the matching row on load and on `hashchange`. Without JavaScript the anchor still scrolls to the row, which stays readable.
- A small "find your school" filter over the ten school names, as progressive enhancement. It scrolls to and opens the right service. It never hides content that search engines need.

## 5. Staff lanyard rail

I cannot start until I have the original component. Plan once I do:

1. Read the whole implementation: physics, drag, retractable cord, badge flip, mobile carousel, dependencies and licence. If the licence does not allow production reuse by CASS, I stop and report.
2. Keep the physical movement, cord, flip and carousel. Remove fake QR codes, barcodes and generated ID numbers. Disable auto-flip.
3. Front: approved portrait, name, role, service. Back: approved short introduction and contact route. Demonstration names and photographs never appear.
4. Contact actions for each manager live in an HTML list outside the animated component.
5. Until portraits and names are approved, the rail shows clearly marked placeholder badges ("Manager name to be confirmed", no photograph), visible only in the private prototype.
6. Tests: pointer and touch drag, vertical page scroll on touch not trapped by the rail, keyboard operation of flip and carousel, focus order, reduced motion (static layout, no physics), and frame rate on a throttled CPU.

## 6. Life at CASS noticeboard

A restrained board of printed-photograph frames with short captions, built from a plain JSON list of approved photos. Without approved photos it renders nothing. No identifiable photographs of children and no invented activities.

## 7. Enquiry experience

- One form: parent name, email, phone (optional), child's school (select), message. The school choice picks the service and so the recipient.
- Routes: six service managers, holiday club, recruitment. A `routing.json` maps each to an inbox. In the prototype the form posts to a function that validates, records the intended recipient in the response and does not send mail, so no real inbox is contacted.
- Acknowledgement panel and clear error states, tested with JavaScript off (server-side redirect with `?sent=1` / `?error=1`, the same pattern the parent repo uses).
- Spam protection through the same pattern as the parent repo (honeypot plus rate limit, with Turnstile or reCAPTCHA decided by CASS).
- Existing Famly enquiry form stays linked on the services and contact pages.
- No accounts, payments or booking.
- Recruitment takes no CV upload in the prototype. How CVs are received is a data protection decision for CASS.

## 8. Visual system

Warm cream background, natural sage and muted fern surfaces, deep forest green text and primary action, a restrained muted red for small accents and error states. Check text contrast at 4.5:1 and large text and controls at 3:1 before the palette is final. One sans serif family, no stock illustrations, no cartoon children, no primary colours. Motion limited to the directory expand, a small hover or focus response, and the lanyard.

## 9. Testing and gates

| Gate | How |
|---|---|
| Layout | Playwright screenshots at 375, 768, 1280 and 1920 for every page |
| Accessibility | axe-core on every page and viewport, manual keyboard pass, screen reader spot check on the directory, reduced motion emulation |
| Performance | Lighthouse mobile run, plus CPU-throttled frame rate for the lanyard |
| Impeccable | Install, verify the commands that actually exist, then run critique, audit and the detector overlay on each page and viewport. Limit: seven detector findings per page and viewport, zero unresolved serious accessibility or usability issues. Exceptions documented, checks never disabled. |
| Content | Every fact checked against `services.draft.json`. Anything conflicting or unconfirmed shows as a placeholder in the prototype and is listed in the register. |
| Safety | Prototype is `noindex`, has no real inbox wired, and no DNS or email change |

## 10. What I will not do without approval

- Choose between conflicting opening times, service counts or prices.
- Publish manager names, photographs, Care Inspectorate numbers, payment references or any figure not confirmed by CASS.
- Use demonstration staff names or photographs from the original component.
- Change the live site, DNS, email settings or production integrations.
- Create redirects. None are needed if the five paths stay.

## 11. Deliverables after approval

Private prototype with working directory and adapted lanyard, screenshots at every viewport, draft copy and a separate copy review document, URL inventory (done), SEO evidence (started), test results, and the missing information register (done, kept up to date).
