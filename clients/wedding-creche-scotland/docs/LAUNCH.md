# Launch checklist

The prototype is private. Nothing here should happen without the project lead's go-ahead and the client's approval. `node tests/launch-check.js` must pass before launch. It fails on purpose today.

1. **Approvals.** Lesley approves the copy in `COPY.md` and decides on the free personalised proposal. Every item in `UNVERIFIED.md` is answered. Remove any claim that can't be confirmed.
2. **Remove confirmation markers.** Delete every `data-verify="…"` attribute once its claim is confirmed (or delete the claim).
3. **Remove the prototype layer.**
   - the `<!-- partial:protobar -->` block in `site/index.html`, then run `python3 tools/sync-partials.py`
   - every element with `data-prototype`, including the `noindex` robots meta, the "make the next send fail" checkbox, the "nothing was sent" stamp and the privacy draft banner
   - `site/assets/js/prototype.js` and its `<script>` tags
   - the `.proto-bar`, `.review`, `.proto-control` and `.proto-stamp` rules in `site.css`
4. **Domain.** Replace `https://www.weddingcrechescotland.example` everywhere (canonicals, Open Graph, sitemap, robots, structured data) and the placeholder email on `/enquire/`.
5. **Enquiries.** Replace `simulateSend()` in `site/assets/js/enquire.js` with a POST to the approved endpoint. Keep the honeypot and add server-side spam protection. The server must only return success once the email has been accepted for delivery. Configure live email only with approval.
6. **Analytics.** Choose and approve a provider. Set `CONFIG.provider` and `CONFIG.requiresConsent` in `analytics.js`, wire the provider call in `send()`, and update the cookie notice and the privacy notice to match.
7. **Photography.** Swap the Polaroid illustrations for approved photographs (`<img>` inside `.print-image`, square crop) and the team placeholder for the approved panorama (`<img>` inside `.panorama-frame`). No identifiable children without written parental consent.
8. **Final checks.** Run `npm test`, `node tests/e2e.js`, the Impeccable detector at every viewport, and `node tests/launch-check.js`. Then submit the sitemap in Google Search Console.
