---
name: 01-ai-findability-audit
description: Audit a business website for whether search engines and AI assistants can find, read, and accurately represent it. Use when the user asks if a site is findable, wants an AI search or GEO/AEO visibility check, or needs a fix list for robots.txt, sitemaps, structured data, service pages, or customer questions an assistant would ask.
---

# AI Findability Audit

Run this skill when asked to check whether a website is findable by search engines and AI assistants, or to prepare an AI search visibility audit as a service.

## Rules

- Only report what you actually fetched or opened. If a page, file, or tool is blocked, say so and skip that check.
- Do not invent rankings, traffic, citations, or "ChatGPT already recommends this firm" results. A prompt you type into an assistant is not the same as what customers see.
- Do not promise that fixes will get the firm cited or ranked.
- Do not submit contact forms, quote forms, or any other form on the site.
- Do not push fixes to a live site or open a pull request against a client repo unless the user has explicitly approved that exact action. Default is: write the audit and, if asked, apply fixes on a local branch without pushing.
- Do not invent NAP details, services, accreditations, or case studies. If the site is unclear, record the gap.
- Keep findings specific and evidenced (URL, what you saw, why it matters, suggested fix).

## Inputs to collect first

Ask for anything that is missing:

1. The site URL (and any staging vs live distinction).
2. The town or service area the firm wants to be found in.
3. The main services they sell, in their words, if the homepage is vague.
4. Optional: a Google Business Profile link, a sitemap URL if it is not obvious, and any pages they consider most important.
5. Whether you should only audit, or also draft fixes (still not live unless approved).

If the user only gives a URL, proceed with a public audit and mark business facts taken only from the site.

## Workflow

Work through these steps in order. If a step fails, record the failure and continue.

### 1. Fetch the public surface

- Open the homepage and note title, H1, meta description, visible services, location, and contact details.
- Fetch `/robots.txt`. Record allow/disallow rules, sitemap declarations, and any crawl delay or bot-specific rules you can see.
- Fetch the sitemap(s) declared in robots.txt, plus common fallbacks such as `/sitemap.xml` if none is declared. List the URLs you will sample. If there is no sitemap, say so.
- Note whether important content is only available after JavaScript, login, or a cookie wall.

Do not brute-force hidden paths. Only use declared sitemaps, obvious footer/nav links, and URLs the user provided.

### 2. Check crawl and assistant access

For the homepage and each key page in the sample:

- HTTP status (200, redirect chain, 404, 5xx).
- Canonical URL, if present, and whether it matches the page you opened.
- Whether the page is blocked by robots.txt or a `noindex` / `nofollow` meta or header.
- Whether the main offer, location, and contact details appear in the HTML you actually received, not only in a screenshot of a rendered browser view. If you only have one of those, say which.

If you can check well-known crawler rules in robots.txt (for example Googlebot, or assistants' published user-agents), report what is allowed or disallowed. If you cannot verify a crawler, do not guess.

### 3. Sample the important pages

Build a short sample, not an endless crawl:

- Homepage
- Contact or enquiry page (read it; do not submit)
- One page per main service, if they exist
- About or company page, if it exists
- Any location or service-area page

For each, record: URL, purpose, H1, whether the service and location are stated in plain language, and any obvious missing proof (address, phone, email, opening hours, materials, certifications the firm claims elsewhere).

### 4. Structured data and identity consistency

- Look for JSON-LD or other structured data. Note the types you found (for example Organization, LocalBusiness, Service, FAQPage) and any broken or contradictory fields.
- Compare name, address, phone, and email across the homepage, contact page, footer, and structured data. List mismatches. Do not "fix" a phone number or address unless the user confirms the correct one.
- If a Google Business Profile link was provided, compare it with the site. If it was not, skip this and say it was not provided.

### 5. Customer questions

Write 5 to 8 questions a real customer would ask an assistant before they had heard of this firm. Ground them in the service and area you were given or that the site actually states. Examples of the shape, not the content: "Who can make X in [town]?", "Do they quote from a drawing?", "How do I enquire?".

Then, for each question, say whether a page on the site answers it clearly, weakly, or not at all, and quote or link the evidence. Do not claim an AI product currently gives that answer.

### 6. Optional assistant prompt test (clearly labelled)

If the user wants a "what does ChatGPT / Claude / Perplexity / Gemini say?" check, you may run a small prompt test. Label it as a one-off approximation, not a ranking. Record the exact prompt, the date (in the user's timezone if known), and a short summary of the answer. Never fabricate an assistant answer you did not run.

### 7. Prioritised fix list

Produce a table of fixes, ranked by likely usefulness and effort, with evidence. Typical useful fixes, only when the audit supports them:

- Unblock or correct robots.txt and sitemap issues
- Add or correct a sitemap
- Put the offer, location, and contact details in ordinary HTML
- Add or correct Organization / LocalBusiness / Service structured data from confirmed facts
- Write or tighten service pages that answer the customer questions
- Resolve title, H1, and meta description mismatches
- Resolve NAP inconsistencies after the user confirms the right details

Do not recommend buying backlinks, mass-generated blogs, or "add llms.txt and you will be recommended." Those are not reliable fixes.

## Output

Write a single audit the user can send or publish as a report:

1. **Scope** — URL, date, pages actually opened, what could not be checked.
2. **Snapshot** — what the firm appears to do, and where, based only on the site (and the profile, if provided).
3. **Access findings** — robots, sitemap, indexability, HTML vs JavaScript issues.
4. **Page sample** — one short row per page.
5. **Identity and structured data** — matches and mismatches.
6. **Customer questions** — the 5 to 8 questions and whether the site answers them.
7. **Optional prompt test** — only if run, clearly labelled.
8. **Fix list** — priority, effort (low/medium/high, not hours unless measured), evidence, suggested change.
9. **Out of scope** — anything you did not verify.

If the user also asked for fixes, attach a change list or a local branch summary. Still do not push or deploy without explicit approval.

## Edge cases

- **Site is down or blocked:** report the error and stop rather than inventing structure from a cached memory of the brand.
- **Very large site:** sample the homepage, contact page, and one page per main service. Say that it is a sample.
- **Ecommerce or brochure site with no location:** still audit access and clarity; skip local-profile checks you cannot do.
- **Multiple domains or www mismatch:** record redirect behaviour; do not assume which host is canonical without evidence.
- **User asks you to guarantee AI citations:** refuse the guarantee and stay with evidence and fixes.
