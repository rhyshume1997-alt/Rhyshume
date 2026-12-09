# Lesley Website Concepts: Design Experiment Rev 1

Rhys's brief, 9 Dec 2026, followed by the lead's notes for builders. Read both in full, and read `Local_Business_Site_Design_Playbook_v4.md` in this folder.

## Rhys's brief (verbatim)

Act as a senior creative director, website designer and frontend developer.
I want three new experimental website previews for:

* Clarkston After School Service
* Grow Childcare
* Wedding Crèche Scotland

These are internal design experiments for me to review. Preserve every existing preview so I can compare the results. Nothing is being launched or sent to Lesley.

### 1. Read and inspect first
Read the following documents in full:

* Local Business Site Design Playbook v4
* Website Creative Director Master
* Website Master Standards
* Website Consistency Auditor
* Lesley's existing briefs, feedback and facts register

Inspect the latest repositories, branches, existing previews, photographs, fonts, colours and components.
The previous minor refinements were committed under:

* CASS: `f965b66`
* Grow: `6026968`
* Wedding: `ca6d93c`

Verify whether these are still the relevant versions before building.
Use the latest existing website copy as the source of truth. Retain Lesley's requested wording changes, section order and service information.

### 2. Creative direction
The new designs should feel warm, fuzzy, welcoming and professional.
Imagine the feeling a parent gets when walking into a familiar, welcoming childcare environment where they feel comfortable leaving their child.
I want that feeling communicated through the composition, photography, typography, physical materials and interactions.
Lesley likes relatively plain, traditional websites. Respect that preference while demonstrating what a more considered, professionally designed website could look like.
Use Tobia Donadon's Construct Design library and our Local Business Site Design Playbook as inspiration for composition and design craftsmanship.
Build original implementations rather than copying existing designs.
I want to see an actual visual redesign, not simply different colours, slightly larger fonts or increased padding.

### 3. Individual website directions

**Clarkston After School Service.** Creative concept: A familiar place for your child to grow.
Make this feel like an established, approachable childcare service with real people behind it.

* Lead with a large, readable headline and genuine approved photography
* Use the existing linen, fern, olive and terracotta palette
* Introduce softer photographic framing and natural compositions
* Make the school finder and enquiry journey immediately understandable
* Present services using editorial rows, photography and subtle dividing lines
* Retain the staff lanyard concept where it complements the design without becoming distracting
* Present the existing booking instructions as an attractive, easy to follow written journey
* Make the team section feel personal rather than corporate
* Retain all existing client requested wording and information

The website should appeal to parents, without looking like a website designed for children.

**Grow Childcare.** Creative concept: Growing together.
Make Grow feel like an established childcare organisation that brings its services together under one identity.

* Explore making the Grow Childcare name a prominent part of the opening composition
* Retain the botanical identity and existing natural green palette
* Give the botanical stem illustration a meaningful relationship with the different services
* Use generous editorial layouts with genuine photography
* Make the distinction between the organisation and its individual services immediately clear
* Create distinctive service introductions rather than generic rectangular cards
* Retain the existing sister website links and contact information

This should feel slightly more sophisticated and established than CASS while retaining the same underlying warmth.

**Wedding Crèche Scotland.** Creative concept: Little guests, big memories.
Make the website feel like a beautifully considered wedding experience that genuinely includes children.

* Retain the existing ivory, blush, champagne and cocoa palette
* Use the visual language of printed wedding stationery, textured paper and genuine wedding photography
* Explore a more immersive opening composition with larger photography
* Keep the seating plan, invitation and envelope concepts, refining their execution where appropriate
* Use the established readable serif typography consistently throughout
* Reserve decorative script for appropriate brand details
* Make the childcare experience easy to understand
* Keep the enquiry action visible and accessible
* Make the enquiry form feel integrated into the wedding stationery concept without compromising usability

Avoid making the website look like a generic wedding planner template.

### 4. Design rules
Apply the Local Business Site Design Playbook, particularly sections 3, 5, 7b, 9 and 11.

* Large, confident and readable typography
* Genuine photography with appropriate permissions
* Warm, existing brand colours
* Varied section compositions
* Subtle paper and fabric inspired textures where appropriate
* Clear primary buttons with satisfying visual feedback
* Purposeful spacing and consistent alignment
* Familiar navigation
* Mobile layouts designed intentionally
* Accessible text contrast and controls

Avoid:

* Generic AI website aesthetics
* Repetitive rounded cards
* Glass effects, glows and decorative gradients
* Excessive animations
* Script headings that are difficult to read
* Artificial photographs of children
* Unnecessary decorative icons
* Forced scroll animations
* Invented testimonials, credentials or statistics

Keep the existing brand palettes. If you believe an alternative palette would materially improve a concept, present it separately rather than replacing the established one.

### 5. Copy and functionality
Use the current website copy.
You may improve how it is presented through layout, hierarchy and typography, but preserve its meaning and Lesley's requested wording.
Do not invent business information.
Retain all existing pages, working navigation, forms, enquiry routing, accessibility features, facts register protections and prototype safeguards.
All enquiries must remain simulated. No real emails, bookings or payments should be triggered.

### 6. Build separate previews
Create an isolated experimental branch or worktree for each website.
Label each version clearly as Design Experiment Rev 1.
Preserve the current previews and their URLs.
Create three separate Vercel preview deployments using the existing authorised preview workflow. Keep them access protected and excluded from search indexing.
Do not merge into the existing branches, deploy to production, change domains or introduce paid services.
I want working, browsable websites rather than static mockups.

### 7. Review your own work
Before handing the websites back, inspect the actual rendered results at 360px, 390px, 768px, 1440px and 1920px.
Check typography, spacing, alignment, photo cropping, overlapping elements, mobile overflow, button states, navigation, enquiry forms and existing functionality.
Compare each new design against its existing version.
Challenge your own creative decisions. If the new version looks like a generic AI template, revise it before handing it back.
Run the existing repository checks and relevant automated tests.
Never claim a test passed unless you ran it and have the evidence.

### 8. Final handover
Return:

* Existing preview URL for each website
* New experimental preview URL for each website
* Desktop and mobile screenshots comparing both versions
* A short explanation of the creative decisions
* What you preserved
* What you changed
* Actual test results and any outstanding issues

Be decisive with the creative execution. I want to explore what these websites could look like when the new design playbook is applied thoughtfully.
Do not ask me to choose between minor design decisions during the build. Make reasonable experimental choices within the existing client constraints and document them.
These are exploratory drafts. I will decide what, if anything, we bring back into Lesley's existing websites.

## Lead's notes for builders (these override nothing in the brief; they resolve gaps)

1. **Base versions.** The SHAs `f965b66`, `6026968` and `ca6d93c` don't exist in any repo the lead can reach. Build from the current heads Lesley was sent today:
   - CASS `cass/options` @ `16d9605`
   - Grow `grow/options` @ `7caeb12`
   - Wedding `wedding/options` @ `e7f83f2`
2. **Missing documents.** "Website Creative Director Master" was never received (see the source-pack README). "Website Master Standards" and "Website Consistency Auditor" aren't in any repo here. Work from this brief, the playbook, the existing builder briefs and the facts register. Say in your handover that you didn't have them.
3. **Branch.** Create `<site>/experiment-rev1` (`cass/`, `grow/`, `wedding/`) from the base above. Push only that branch, to the explicit public URL `https://github.com/rhyshume1997-alt/grow-childcare-websites-public`. Never push to `<site>/options`, `<site>/pr` or `main`. No force pushes.
4. **Changes.** Only `apps/<site>/` changes. No package or lockfile changes; ask the lead first if you truly need one. No new paid services.
5. **Label.** Every page shows a small, clear "Design Experiment Rev 1" label. Place it so it doesn't break the composition: a slim top strip or a corner tag is fine.
6. **Enquiries forced simulated in code.** The CASS preview project has live-email settings that reach real staff. On the experiment branch, enquiries must be simulated whatever the environment variables say. Hard-wire this in the experiment build, so no `*_ENQUIRY_LIVE`, Resend or route setting can send anything. Wedding keeps its booking system off the same way. Add a test that proves it.
7. **Noindex.** Every page carries meta `noindex, nofollow`, and robots.txt disallows everything, on every host. (The lead handles access protection on Vercel.)
8. **Copy and facts.** Today's launch-clean copy is the source of truth. Missing facts stay hidden; don't bring back placeholders. Never invent anything. If one of Lesley's requested changes in playbook section 11 (walking bus, Healthy Eating in Schools and Setting the Table with allergies, How do I book, the registration and amendment fee wording in fees) isn't already in the current copy, don't write it. List it as outstanding.
9. **Photos.** Only photos already approved in the repo. No AI images, no stock photos of children.
10. **Craft rules.** These still apply:
    - Emil press feedback: scale(0.97), no `transition: all`.
    - Hover only on hover-capable pointers.
    - Respect reduced motion.
    - Equal heights in a row.
    - 80px rhythm on desktop, 48px on phone.
    - Impeccable must pass.
11. **Don't deploy.** The lead deploys. When done, push, then report:
    - the SHA;
    - your creative decisions;
    - what you preserved and what you changed;
    - the exact test commands and results;
    - the screenshot paths;
    - any outstanding issues.
    Take screenshots of the current and experimental versions at 360, 390, 768, 1440 and 1920. Keep them under 8000px tall, or slice them. Commit them only if they're small, or say where they are; the lead will rebuild and screenshot anyway.
