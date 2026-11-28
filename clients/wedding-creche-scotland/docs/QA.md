# QA report

Run on 28 November 2026 against the local static server (`npx serve site`, port 4321). Chromium 158 through the preinstalled Playwright 1.63. Impeccable 4.12.0 (engine 0.1.31).

## Summary

| Gate | Result |
|---|---|
| Static tests (`npm test`) | **15 / 15 pass** |
| Browser tests (`node tests/e2e.js`) | **32 / 32 pass**. Raw output: `docs/e2e-results.json` |
| axe-core 4.10.3, every page at 390 and 1440px, plus the form's error and thank-you states | **0 serious or critical issues**. One minor issue was found on the home page and fixed (see below) |
| Impeccable detector, 5 pages × 5 viewports (25 scans) | **1 finding per page per viewport** (maximum allowed: 7). It's the same finding everywhere and is intentional (see below) |
| Impeccable detector overlay, 4 pages × 2 viewports | Matches the CLI: 1 finding plus 2 advisories on home. Captures in `docs/screenshots/overlay/` |
| Main repository suite (`node --test` at repo root) | **319 / 319 pass**, including this project's 15 |
| Launch gate (`node tests/launch-check.js`) | **Fails, as intended**: 6 blockers (the prototype layer, unconfirmed claims, the placeholder domain, simulated sending, debug analytics) |

## What the browser tests cover

- No sideways scrolling and no console errors on any page at 360, 390, 768, 1440 or 1920px.
- The headline and the enquiry button are fully visible, with no animation, at 360×640, 390×844 and 1440×900.
- Seating board, keyboard: arrows (wrapping), Home and End, Tab into the panel, one card in the tab order.
- Seating board, touch: iPhone 13 emulation, tap selects, the detail scrolls into view, tap targets of at least 44px.
- Without JavaScript, all six moments and all six keepsakes are visible.
- Under reduced motion, nothing is held back and there's no panel animation.
- Enquiry form: the empty send gives a focused summary of 6 errors with working links, and errors clear as they're fixed. The "not decided yet" path succeeds. Past dates and malformed emails get specific messages. A successful send shows a focused thank-you card. A failed send keeps every answer, focuses the explanation and re-enables the button. The honeypot is ignored and not counted.
- Analytics privacy: the form is filled with identifiable values (name, email, phone, venue, message and the children bands), and none of them appear in the recorded events.
- Consent: nothing is recorded before consent. Held events are released when the visitor allows. The notice stays closed once a choice is made. Cookie settings reopens it, and declining stops recording.

## Performance (local, uncompressed, 390px)

| Page | Requests | Transfer | CLS |
|---|---|---|---|
| `/` | 7 | 138 KB | 0.000 |
| `/our-childcare/` | 7 | 126 KB | 0.000 |
| `/enquire/` | 8 | 122 KB | 0.000 |
| `/privacy/` | 7 | 112 KB | 0.000 |

About 100 KB of each page is the two font files, which are preloaded and cached after the first page. There are no images apart from the favicon, and no third-party requests. Paint timings on localhost were under 100ms, which says nothing about real networks: measure again on the production host.

## Impeccable quality gate

### Commands checked

The `impeccable` package wasn't installed on this machine. Version 4.12.0 was installed into a scratch folder, so nothing was added to this repository. `impeccable help` lists 25 commands. The ones used here:

- `detect`: run on source files, and on rendered pages through Chromium's DevTools port (`--cdp`). URL mode can't start Chromium as root without `--no-sandbox`, and it returns an empty result when that happens. The first URL run "passed" with zero findings for exactly that reason. It was caught, and every result below comes from scans that ran.
- the `detect.js` overlay through `impeccable live-server`, injected into a fresh tab.
- `critique`, with `typeset` and `clarify` as lenses: run as an isolated design review (Assessment A) by a separate agent that didn't see the detector output, as `critique.md` requires.
- `audit`: technical checks, using the evidence on this page (axe, the performance figures, the responsive and no-JS tests).

### Detector history

| Run | Findings | Main rules |
|---|---|---|
| 1. Source files, before fixes | 53 (plus 3 advisory) | `kicker-above-heading` × 18, `hero-eyebrow-chip` × 5, `cramped-padding` × 23 (source-mode estimates), `undersized-ui-text` × 7 |
| 2. Rendered pages, all viewports, after removing kickers and enlarging labels | 1 to 6 per page and viewport | `cream-palette` everywhere, `nested-cards` on home, `line-length` on privacy |
| 3. After flattening the seating board and narrowing the privacy measure | **1 per page and viewport** | `cream-palette` |

Fixes made because of the detector (no rules were disabled and no ignore files were added):

- Removed the tracked-caps labels stacked above headings on every page. The useful words moved into the headings: "Wedding nanny or wedding crèche?" is now the H2, which also helps search.
- Raised the escort-card and place-card labels from 10.6px to 11.5px.
- Took the seating cards off a framed board, which made three layers of card, and laid them straight onto the linen section.
- Narrowed the privacy notice to about 70 characters a line.
- Extended `text-wrap: pretty` to list items and hints, to cut single-word last lines.

### Findings left in on purpose

| Finding | Pages | Why it stays |
|---|---|---|
| `cream-palette` (warning): cream/beige page background | All | The brief specifies ivory and cream as the base. Impeccable's own guidance says "the brief wins" for pinned palettes. Contrast is checked by axe on every page. |
| `shape-assembled-illustration` (advisory): Polaroid line drawings | Home | Deliberate stand-ins until approved event photography exists. The brief forbids identifiable children without approval and stock photos presented as real events. Swap instructions are in `LAUNCH.md`. |
| `straggler` (advisory) on a few list items | Our childcare | Depends on viewport width. `text-wrap: pretty` is applied, and the remaining cases are browser line-breaking at particular widths. |

### Accessibility notes

- Fixed: axe flagged `landmark-complementary-is-top-level` (minor) on the home page's "On the day" card, which was an `<aside>` nested inside a section. It's now a `<div>`.
- Script type is only used for headings and names, at 20px or more. Every function (buttons, labels, errors, navigation) uses DM Sans.
- Focus is visible on every control: a 2px sage ring, plus a field halo on inputs.
- Known limit: with JavaScript off, the seating cards keep their tab roles but don't switch, because all the panels are already shown in order. With JavaScript on, they behave as a full tab set.

### Design review (Impeccable critique, Assessment A)

Added once the isolated review completes.
