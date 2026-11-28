# Wedding Crèche Scotland: private visual prototype

Status: **private prototype, not for publication.** Every page is `noindex`. This folder is excluded from the rhyshume.co.uk deployment through `.vercelignore`. Enquiries are simulated, and nothing is sent anywhere.

Professional wedding and event childcare across Scotland, run by an established childcare provider. The site's job is to bring in good-quality wedding childcare enquiries. The proposed signature offer is **The Little Guest Experience**, and the central message is that every little guest deserves a place at the celebration.

## Run it

```bash
cd clients/wedding-creche-scotland && npx --yes serve -l 4321 site
```

Open http://localhost:4321. Tick **Show what still needs confirming** in the dark bar to see every unconfirmed claim outlined in place.

## Pages

| URL | Contents |
|---|---|
| `/` | Welcome sign and signature offer, the professional childcare introduction, the seating board, keepsakes, team and trust, how it works, FAQs, RSVP invitation |
| `/our-childcare/` | What we provide, how it works, wedding nanny or wedding crèche, the team, coverage across Scotland, how pricing works, FAQs |
| `/enquire/` | RSVP enquiry form with error, sending, success and failure states, plus what happens next |
| `/privacy/` | Draft privacy notice structure (needs the client's details and a data protection review) |
| `/404.html` | Not found |

## Architecture (subject to the project lead's approval)

No architecture document from the project lead was available in the repository or on any branch, so this build follows the conventions already in this repo: static HTML, CSS and vanilla JS, no framework, no build step, self-hosted fonts and a private, non-indexed location. Everything for this client sits inside `clients/wedding-creche-scotland/`, so it can move to its own repository or hosting project without untangling anything. Nothing outside this folder was changed, apart from one line in the root `.vercelignore`.

```
site/        the website, deployable as-is to any static host
  assets/    css, js, fonts (with OFL licences), img
docs/        copy deck, components, SEO, unverified information, QA, launch checklist, screenshots
tests/       static tests, browser tests, screenshot scripts, launch gate
tools/       partial sync, copy deck and unverified list generators, OG image source
```

## Documents

- `docs/COPY.md`: every heading, paragraph, FAQ, label, button and message, for approval
- `docs/UNVERIFIED.md`: everything that needs the client's confirmation
- `docs/COMPONENTS.md`: design tokens and component documentation
- `docs/SEO.md`: keyword map, metadata, structured data and analytics events
- `docs/QA.md`: test results, the Impeccable quality gate and the findings left in on purpose
- `docs/LAUNCH.md`: what has to change before this can go live
- `docs/screenshots/`: every page at 360, 390, 768, 1440 and 1920px, plus interaction states

## Fonts

- **Pinyon Script** (SorkinType), SIL Open Font License 1.1
- **DM Sans** (Colophon / Google), SIL Open Font License 1.1

Both are self-hosted, with licences in `site/assets/fonts/`. Allura, Italianno, Mrs Saint Delafield and Great Vibes were also compared at real sizes. Pinyon read most like real copperplate wedding calligraphy and held up at card sizes. Great Vibes was ruled out because this repo's wedding photography concept already uses it.
