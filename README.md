# Rhys Hume

## Built with Grok

This project was built mostly with [Grok](https://grok.com) by xAI, used for architecture, code generation and iteration, with ChatGPT and Claude used to finish and polish it.

Static site for Rhys Hume, Glasgow, hosted on Vercel at https://www.rhyshume.co.uk. HTML and CSS, no framework. One small script, `nav.js`, opens and closes the menu on phones; without it the nav stays visible.

Pages: `index.html` (the home page, with its own `home.css` and `home.js`), `engineering.html`, `websites.html`, `automation.html`, `tolra.html`, `csv.html`, `about.html`, `contact.html`, `privacy.html`, `404.html`, `work/jnr-engineering.html`, `council-digital-grants/index.html`, `insights/index.html` and one article. Shared styles are in `styles.css`. `vercel.json` turns on clean URLs, so `/websites` serves `websites.html`.

Fonts are self-hosted in `fonts/` (Archivo, Newsreader, IBM Plex Sans, IBM Plex Mono, latin subsets, SIL Open Font License), so pages make no requests to Google Fonts.

SEO files: `sitemap.xml`, `robots.txt`, `llms.txt`.

## Contact forms

The contact form and the council digital grants form post to `api/contact.js`, a Vercel function that emails the enquiry through Resend and sends the visitor back to the page with `?sent=1#sent` (only once Resend has accepted the email) or `?error=1#not-sent`. Set these in Vercel (Project Settings, Environment Variables) before deploying:

- `RESEND_API_KEY` (required): API key from resend.com
- `CONTACT_TO` (required): where enquiries go, `rhyshume1997@gmail.com`
- `CONTACT_FROM` (optional): the sender, on the domain verified in Resend. Defaults to `Rhys Hume <hello@rhyshume.co.uk>`.
- `TURNSTILE_SECRET_KEY` (required): secret key of the Cloudflare Turnstile widget for rhyshume.co.uk. Mark it Sensitive. Without it the form refuses every send.
- `CONTACT_QUARANTINE_TO` (optional): where suspected sales pitches are emailed for review, marked `[SPAM REVIEW]`. If it is not set they come to `CONTACT_TO`.

Spam protection is described in `docs/anti-spam.md`. Names only are listed in `.env.example`.

## Notes

Images are listed in `images/README.md`. Slots still waiting on content are marked with `RHYS TO SUPPLY` or `RHYS TO CONFIRM` comments in the HTML.

## Testimonials

The homepage, `websites.html` and `personal-trainers.html` each have a `section.testimonials`. It renders nothing while it is empty. The slots are HTML comments: three `<figure class="testimonial">` blocks with `[QUOTE]`, `[NAME]`, `[BUSINESS]` and `[LOCATION]`. The stylesheet hides the section unless a real `figure.testimonial` is in the page (`:not(:has(.testimonial))`).

To publish one:

1. Use a quote the person has agreed you can put on rhyshume.co.uk. Do not draft a quote yourself.
2. Uncomment one figure and replace the placeholders. Leave the unused figures commented out.
3. Do not add Review or aggregateRating JSON-LD until that real review is on the page. A note in the same HTML comment says how a Review node would name the author and `https://www.rhyshume.co.uk/#service` once you have one. Do not invent a rating.

## Tests

`node --test test/*.js`
