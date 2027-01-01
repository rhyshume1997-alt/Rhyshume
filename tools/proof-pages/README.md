# Proof pages

Generate private pages at `/for/<business-slug>-<short-id>/`.

```
node tools/proof-pages.js tools/proof-pages/examples.json
```

JSON is an array of prospects. CSV uses the same column names.

Required: `name`, `town`, `trade`, `fault`, `screenshotDesktop`, `screenshotMobile`, `councilGrant` (use `none` if there is no grant), `slug`.

Optional: `id`, `fix`, `preview`, `previewUrl` (must be on https://www.rhyshume.co.uk/), `grantUrl`, `grantDeadline`, `grantChecked`, `checked`, `faultOn` (`phone`, `computer` or `both`), `example`. A `cost` field is ignored. Proof pages never show a price or any `£` amount.

The script compresses screenshots to WebP under 150KB, writes the pages, and writes `tools/proof-pages/index.json`. ffmpeg must be on the PATH.

These pages are noindex, stay out of the sitemap, and are never auto-expired. Do not add `/for/` to robots.txt.
