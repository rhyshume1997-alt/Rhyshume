# Creative Direction Rev 3: what changed, how it was tested, what is left

Branch `claude/beautiful-hawking-dh0pog`, folder `marpet-prototype/`. Development preview only: not merged, not deployed to production, nothing bought.

## Creative changes

**Colour and photographs.** The navy grade over every photograph has been removed. Each Marpet photograph now gets a natural correction (`tools/grade.py`: neutral white balance, quieter red floors and cyan belts, gentle contrast) at its native size. Sections are flat graphite with hairline rules. The palette is unchanged; it's used more sparingly (about 60 graphite, 30 steel grey text, 10 Marpet blue for actions).

**Type.** Archivo and Inter as before, but at medium and regular weights instead of 800. Eyebrows, navigation, links and buttons are in sentence case instead of spaced capitals.

**Opening (homepage, once per browser session).** It runs about 3.4 s, built entirely from a genuine Marpet photograph (IMG_0272, the brushed stainless conveyor side frame):
- 0–0.5 s: a narrow band opens on the fold edge of the steel panel, close and out of focus.
- 0.5–1.2 s: the steel comes into focus and a light travels along the edge. If a weld clip is added to the `home-weld` slot, it plays in the band here.
- 1.2–2.2 s: a bright seam runs along the fold edge and reveals the photograph behind it.
- 2.2–3.2 s: the camera pulls back to the whole frame, and the seam becomes the hero's divider line.
- 3.2–3.5 s: the headline rises out of the line, then the lead and buttons; a single sheen crosses the panel.

The final frame is the static hero. You can skip it with Skip, Escape, scrolling, the wheel or a touch drag, and Replay runs it again. Header navigation and the quote button work from the first frame. It is skipped for reduced motion, for `?static`, and on repeat visits in the same session. If the photograph hasn't arrived within 900 ms, the static hero is shown instead. No audio and no loading screen.

**Process.** Three steps: Designed (IMG_0276), Made in the workshop (Coverr grinding loop, stock, not captioned as Marpet), and Installed on site (IMG_0283). On the third step, scrolling widens a close detail out to the whole installation.

**Services index.** On desktop, a numbered editorial list sits beside one large photograph. Pointing at or tabbing to a service slides a strip of brushed steel (cut from the IMG_0272 panel) across the stage, wiping in that service's photograph; its description and links follow. Phones get a separate vertical list with a photograph per service and no hover.

**Our Work.** An exhibition of the genuine project photographs on a 12-column grid. Sizes vary with each photograph's real resolution, and none is shown beyond 1.25× its native width. Each photograph rises into view from its lower edge once. Project and service pages open a full-screen viewer (arrow keys, Escape, count, focus returned to the opener), capped at 1.5× native size.

**Removed.** Rendered steel plates and bolts, the JNR sliding doors, the blurred photographic backdrops, the alternating project rows, the noise texture and the coloured headline word.

## Technical changes

- `build.mjs`: forge hero markup, a head script that sets `forge-pending` before first paint (no flash), preloads for the hero photograph by width, `svx()` services index, exhibition `workCard`, lightbox galleries, new page header layout, deferred video posters and services steel sheet, `fetchpriority` on header photographs.
- `src/motion.js` → `site/assets/motion.min.js`: `forge()` timeline (geometry measured from the real photograph; the static layout is handed back to CSS at the end), `fabrication()` scroll moments.
- `site/assets/app.js`: `initHero()` (session, skip, replay, slow-connection fallback), `initSvx()` (Web Animations, interruptible, instant with reduced motion), `initLightbox()` (`<dialog>`), deferred posters.
- `site/assets/styles.css`: Rev 3 blocks appended at the end. Earlier rules are still there but overridden, so the history can still be compared.
- `serve.mjs`: also compresses SVG, as Vercel does, so local measurements match the host.
- Tests: the homepage, services and reduced-motion browser checks were rewritten for the new components. New checks cover the opening settling exactly on the panel's fold edge, once-per-session behaviour, the grinding loop playing on screen, photographs never shown above 1.25× native size, the services index on hover and keyboard, and every video being a registered media slot with stock source and licence recorded.
- Untouched: `src/viewer.js`, `site/assets/viewer.min.js`, `blender/`, and all 3D models and renders.

## Results (run on the final build)

| Check | Result |
|---|---|
| `npm run typecheck` | 0 errors |
| `npm test` | 144 passed, 0 failed |
| `node test/browser.cjs` (desktop, tablet, phone, reduced motion, axe on every page) | 322 passed, 0 failed |
| Root `node --test test/*.test.js` | 154 passed, 0 failed |
| Sideways overflow at 360, 390, 430, 768, 1280, 1440 and 1920 px (home, services, work) | 0 px everywhere |

## Performance (lab measurements, not real users)

These come from Lighthouse 12 on local Chromium against `serve.mjs` with compression. No field data exists, because the preview has no visitors. INP can't be measured in a lab, so Total Blocking Time is reported as the usual proxy.

| Page | Method | LCP | CLS | TBT | Score |
|---|---|---|---|---|---|
| Home, mobile, opening plays | simulated Slow 4G, 3 runs | 2.6, 2.6, 2.7 s | 0–0.008 | 50–60 ms | 96–97 |
| Home, mobile, opening plays | applied throttling, 2 runs | 2.9, 2.9 s | 0.01 | 290 ms | 85 |
| Home, desktop | simulated | 0.7 s | 0.008 | 0 ms | 99 |
| Our Work, mobile | simulated | 2.7 s | 0 | 10 ms | 96 |
| Project page, mobile | simulated | 2.8 s | 0 | 20 ms | 96 |
| Services, mobile | simulated | 3.6 s | 0 | 0 ms | 90 |

Before the fixes in this round, mobile LCP on the homepage was 4.4 s simulated. Unthrottled, the browser records the hero photograph as LCP at 120 ms on a phone and 160 ms on desktop, during the opening's first frames; the opening itself doesn't delay LCP.

- Against the mobile target (LCP under 2.5 s), the homepage, Our Work and project pages are close but over in the lab (2.6–2.9 s), and Services is clearly over (3.6 s). I didn't find the cause for Services in the time available.
- CLS (under 0.1) and the TBT proxy are comfortably within target.
- SEO scores 63 only because the preview is deliberately marked noindex.
- On desktop, Lighthouse flagged low contrast on the hero copy. It sampled the copy mid-fade during the opening; the settled hero passes axe in the browser suite.
- Lighthouse also flagged heading order around the JNR panel. The rendered sequence is valid (h1, h2, h3), so I left the markup as it is.

## Research

Seen in a browser in this session: Apple, Porsche, Tobia Donadon, Emil Kowalski, Impeccable, Godly (Recent) and Landingfolio. Some of their images were blocked by the network policy.

Not inspected: Awwwards (the site returned 502) and Pinterest (its images are served from a host this environment doesn't allow). I haven't drawn on either.

What I took from the references: one dominant image rather than collage, restraint in type weight, motion that finishes and hands back control, and short, physical microinteractions (buttons press down, the index responds to pointer and focus alike).

## Limitations and what is still needed

- **No genuine or licensed TIG welding footage** is in the site. The opening is photographic and works without it; the `home-weld` slot takes a clip when one exists.
- **Stock footage sources:**
  - The two Pixabay clips named in the brief need downloading by hand.
  - The Pexels key needs re-saving without the `Bearer` prefix in the environment settings.
- **The one stock clip** (Coverr, grinding) is illustrative. It should be replaced with Marpet workshop footage.
- **Marpet photographs top out at 1024 px wide.** Larger originals or a new shoot would let the hero and the exhibition grow on big screens; at the moment they are deliberately held at close to native size.
- **The yellow development bar** is still shown on the preview. It was hidden only in the screenshots.
- **Services mobile LCP** is over target (see Performance).
- **Still to confirm with Marpet:** that it owns the photographs, and that customer premises and products may be shown (as recorded in the earlier register).
