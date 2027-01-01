# Asset register, Creative Direction Rev 3

Internal record only. Nothing here is shown on the customer-facing site, and no stock credit appears there. Dates are the dates the licence or source was checked. The earlier register for the Marpet photographs is `docs/asset-register.md`.

## 1. Assets in use

| Local file | Source | Creator | Licence | Checked | Usage on site | Attribution |
|---|---|---|---|---|---|---|
| `site/assets/img/true/IMG_0272.webp` | Marpet photograph, `marpet.co.uk/images/IMG_0272.jpg` (1024x768, the largest available) | Marpet | Marpet's own (ownership to be confirmed by Marpet) | 1 Jan 2027 | Homepage hero and the opening sequence; caption says "Marpet photograph" | Not needed |
| `site/assets/img/true/IMG_0272-square.webp` | Crop of IMG_0272 (590x590) | Marpet | As above | 1 Jan 2027 | Phone hero (under 600 px wide) | Not needed |
| `site/assets/img/true/steel-sheet.webp` | Crop of the IMG_0272 side panel, rotated upright (226x770) | Marpet | As above | 1 Jan 2027 | The steel sheet that crosses the services photo stage (decorative, `alt=""`) | Not needed |
| `site/assets/img/true/steel-macro*.webp` | Crops of IMG_0272 | Marpet | As above | 1 Jan 2027 | Kept for the opening's weld slot fallback | Not needed |
| `site/assets/img/true/*.webp` (all other files) | Natural colour correction of each Marpet photograph by `tools/grade.py`, native resolution, no upscaling | Marpet | As above | 1 Jan 2027 | Every factual photograph on the site | Not needed |
| `site/assets/video/workshop-grinding.mp4` (840x790, 6 s, 1.78 MB), `workshop-grinding-mobile.mp4` (480 wide, 0.62 MB), `workshop-grinding.jpg` (poster) | Coverr, clip "Using an angle grinder", file `coverr-using-an-angle-grinder-60`, found via coverr.co search "welding" | Not stated on the Coverr page data | Coverr licence: free for commercial use, no attribution required | 1 Jan 2027 | Homepage process step 02 "Made in the workshop", muted loop while on screen. Cropped (x1060, y290) to remove the tool maker's logo; saturation reduced to sit with the Marpet photographs. It is never captioned or described as Marpet staff, premises or work | Not required; recorded here and in `content/media.json` (`stock` field) |

## 2. Assets reviewed and rejected

| Asset | Reason |
|---|---|
| Pixabay videos 15476 and 15477 (TIG welding, named in the brief) | Not obtained. Pixabay web pages return 403 to automated requests, and its API key can only be sent as a URL parameter, which this environment cannot inject. If you download the files yourself, they can go straight into the `home-weld` slot (see section 3). |
| Pexels video 36438777 and photo 29960487 (named in the brief) | Not obtained. Pexels pages return 403 to automated requests. The Pexels API key saved in the environment returns "Invalid API key", most likely because it was saved with a `Bearer` prefix: Pexels expects the raw key in the `Authorization` header. This needs fixing in the environment's network secret settings. |
| Pixabay photos 2147407 and 2147444 | As for the Pixabay videos. |
| Mixkit welding clips | Under the "Mixkit Restricted License": the free 720p download is for personal use only. Commercial use needs a paid licence, and nothing was bought. |
| Mixkit free-licence clips (construction welder 4125, lathe and milling 2230, 2233, 2250 and 2252, conveyors, sparks) | Machining belongs to JNR rather than Marpet, the construction welding is structural site work, and the conveyors show other companies' food lines. None matches Marpet's work closely enough to use. |
| Coverr "Welding metal" | Jewellery soldering, not sheet metal. |
| Coverr "Welding torch" | Oxy-fuel on rusty steel: wrong process and finish for a stainless fabricator. |
| Wikimedia Commons | The API returned 429 (too many requests) on the shared IP, twice. I didn't try to get around it. |
| AI reference board images | Style reference only. Not published, as instructed. |

## 3. Open slots for genuine or licensed footage

`content/media.json` holds every slot. Adding a `video` path switches the still to footage with no code change.

- `home-weld`: a TIG weld along a stainless seam, played inside the opening's strip. Empty. A genuine Marpet clip is preferred; a licensed stock clip would be illustrative only.
- `home-workshop`: currently the Coverr grinding clip. Replace it with Marpet workshop footage when available.
- All other slots use genuine Marpet stills.
