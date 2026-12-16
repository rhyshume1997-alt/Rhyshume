# Preview niche blocks

## Contact form, step 1

The free preview form on `/contact` posts `trade` to `/api/contact` (form `preview`). The options are:

- Joiner or builder
- Electrician
- Plumber or heating
- Engineering or fabrication
- Personal trainer or coach
- Café or shop
- Something else

`api/contact.js` accepts only those values. The chosen line is emailed under "What they do". These labels are not keys in the preview-generator niche list below (`engineering`, `trades`, `hospitality`, `childcare`, `weddings`).

A niche block is added to the end of the API instructions when a niche is chosen
(`--niche engineering`, or the "niche" box in the Build preview Action). Every hard rule in the
base instructions still applies. A move is used only if the site gives the facts for it.

## Engineering, fabrication and manufacturing
- Get a quote button in the header and after each section (the page adds these)
- Phone and email bar at the top (the page adds this, only if found)
- Hero line about what they make and who it is for (only what the site says)
- Service cards with one line each (from the site)
- Closing ask block (the page adds this)
- No customer names or logos of third parties on cold previews
