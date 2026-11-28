# Components

Plain HTML, one stylesheet (`site/assets/css/site.css`) and four small scripts. No framework, no build step. Every component works without JavaScript; scripts only add behaviour.

## Design tokens

Defined once in `:root` in `site.css`.

| Token | Value | Use |
|---|---|---|
| `--ivory` | `#fbf7f0` | Page background |
| `--cream` / `--linen` | `#f4ece0` / `#ece2d3` | Alternate bands, the seating table |
| `--card` | `#fffdf9` | Stationery: signs, cards, prints |
| `--ink` / `--ink-soft` | `#3a2f2a` / `#66574f` | Text. Both pass WCAG AA on every background used |
| `--peach`, `--peach-ink` | `#eebfa3`, `#9a4e33` | Accents. `--peach-ink` is the only peach used for text |
| `--blush` | `#f2dcd6` | Print tones, the little guests' card |
| `--sage`, `--sage-pale`, `--sage-ink` | `#b5bfa6`, `#e3e7da`, `#4b5a44` | Ribbons, placeholders. `--sage-ink` for buttons and focus rings |
| `--lift-1` to `--lift-3` | layered box-shadows | Paper resting on a surface: a contact shadow, a short one and a long soft one |
| `--paper-grain` | inline SVG noise | A 7% grain on every paper surface. No gradients anywhere |

**Type.** Pinyon Script (wedding calligraphy) for headings, card names and captions, never below about 20px and never for body text or anything functional. DM Sans (variable, optical sizing on) for everything practical. Tracked small caps in DM Sans are kept to card labels and form group labels, not stacked above headings. Pinyon's ampersand and capital S are weak, so script text avoids ampersands.

**Shapes.** Corners are square or 2px. Stationery gets hairline double frames (`border` plus an inset `outline`), not rounded cards.

## Components

### Prototype bar `.proto-bar` (prototype only)
Dark strip above the header. Its checkbox toggles review mode (`html.review`), which outlines every `[data-verify]` element and shows the reason in a tag underneath. `?review=1` turns it on from a link. Removed at launch.

### Header `.site-header`, brand `.brand`
Sticky, with a hairline once you scroll (`.is-stuck`). The brand is a script wordmark over tracked "Scotland". Below 480px the nav link shortens to "Childcare" so it fits at 360px. Shared across pages through `<!-- partial:header -->`. Edit it in `index.html` and run `python3 tools/sync-partials.py`.

### Welcome sign `.welcome`, `.sign`
The hero, set as a wedding welcome sign: card stock, double frame, the H1 in script, a printed flourish, the support line and two buttons. No entrance animation, so the message and the enquiry button are there on first paint (tested at 360×640, 390×844 and 1440×900). A botanical sprig (`.sprig`, inline SVG line art) sits on the corner.

### Folded place card `.placecard`
Carries the signature offer, The Little Guest Experience. A card face with a crease line and the back panel showing underneath (`::after`), rotated a few degrees. It overlaps the sign's corner on wide screens and sits under the sign on phones.

### Order-of-service card `.service-card`
Centred list with hairline rules and small-caps item titles, like a printed order of service.

### Seating board `[data-seating]`
The signature interaction. Six folded escort cards (`.seat`) are laid on a linen table: the ceremony, drinks reception, wedding breakfast, speeches, the evening, and the little guests' table (`.seat-feature`, peach crease). Picking one shows "the back of the card" (`.seat-panel`): a short lede, then what the little guests do, what you and your guests get, and how we plan it.

- **Accessibility.** An ARIA tab set: `role="tablist"`, `tab`, `tabpanel`, roving tabindex. Arrow keys move and select (they wrap), Home and End jump to either end, and Tab moves into the open panel. Selection follows focus.
- **Touch.** Cards are full buttons of at least 140px. `touch-action: manipulation` removes tap delay. On phones, the panel scrolls into view after a tap if it's off screen.
- **Motion.** Hover lifts and tilts a card by under half a degree (fine pointers only). The chosen card lifts and shows a sage ribbon at its foot. The panel turns in over 320ms. All of it is off under reduced motion.
- **No JavaScript.** All six panels render in order, so nothing is hidden. With JavaScript, CSS hides the other panels from first paint, so the layout doesn't jump.
- **Analytics.** `seating_card_select` with the moment id.

### Keepsakes `.prints`, `.print`
Six Polaroid-style prints with a handwritten caption, each with its own small rotation and offset. They lift and straighten on hover. On first view they settle from a slightly steeper angle (transform only, so they're never invisible). The stand-in line illustrations are inline SVG with `role="img"` and a label. To use a photograph, put an `<img>` (square, with real alt text) inside `.print-image`.

### Team `.team`, `.panorama`, `.credentials`
A framed panoramic photo slot (3:1, or 16:9 on phones) with a caption, then the team copy and a credentials list with line icons. Every credential is marked for confirmation.

### Order of the day `.order`
The five-step process as a centred order of service, with step labels and script step names.

### FAQs `.faq`
Native `<details>` and `<summary>`. Keyboard and screen-reader support comes from the browser, and they work without JavaScript. `faq_open` is tracked.

### RSVP invitation `.envelope`, `.rsvp-card`
The closing call to action: an RSVP card standing in an open envelope. The envelope's back, flap and pocket are CSS shapes (`clip-path`), and the card's text sits above the pocket line.

### RSVP enquiry form `[data-enquiry-form]`
A framed card with four groups: the day, the little guests, your details, anything else.

- **"Not decided yet" boxes.** These disable the date or venue field. The date one reveals an optional "Roughly when?" field.
- **Validation.** Nothing is marked wrong until the first send. Then a focused error summary links to each field, and each field re-checks as it changes, so errors clear as they're fixed. Past dates and malformed emails get specific messages.
- **States.** Sending ("Sending…", `aria-busy`), success (a focused thank-you card with next steps and a reminder that the date isn't reserved), and failure (a focused alert above the button, with every answer kept).
- **Privacy.** A hint asks people not to put medical details in the message box. There's a honeypot field. No payment, account or calendar.
- **Simulation.** `?simulate=failure` or the prototype checkbox forces a failed send.

### Cookie notice `.consent`
Built by `analytics.js` only when the chosen provider needs consent. Allow or No thanks. "Cookie settings" in the footer reopens it. Events triggered before a choice are held in memory, sent if the visitor allows, and dropped if they decline.

## Scripts

| File | Job |
|---|---|
| `analytics.js` | Consent, the event whitelist, the debug provider |
| `prototype.js` | Review mode toggle (prototype only) |
| `site.js` | Current nav link, header hairline, seating board, keepsake settle, analytics hooks |
| `enquire.js` | Form behaviour and the simulated send |

## Tools

| Command | What it does |
|---|---|
| `npm run serve` | Serves `site/` at http://localhost:4321 |
| `npm test` | Static checks (SEO, links, copy rules, labels, analytics privacy) |
| `node tests/e2e.js` | Browser checks: keyboard, touch, no-JS, reduced motion, form states, consent, axe |
| `node tests/shoot.js` / `tests/shoot-states.js` | Screenshots at every viewport, and of the interactive states |
| `python3 tools/sync-partials.py` | Copies the shared header, footer and prototype bar to every page |
| `python3 tools/extract-copy.py` | Rebuilds `docs/COPY.md` from the pages |
| `python3 tools/list-unverified.py` | Rebuilds `docs/UNVERIFIED.md` |
| `node tests/launch-check.js` | Launch gate. Fails until the prototype layer is gone |

Playwright isn't a dependency. The tests use the copy that's preinstalled on the machine (`NODE_PATH=/opt/node22/lib/node_modules`).
