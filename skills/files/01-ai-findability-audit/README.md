# AI Findability Audit

Day 1 of the [build-ai](https://github.com/rhyshume1997-alt/build-ai) skill series.

A portable Agent Skill that audits a business website for whether search engines and AI assistants can find, read, and accurately represent the firm. It produces an evidence-backed report, the questions customers would ask before they had heard of the business, and a prioritised fix list.

## Who it is for

- Website and automation builders who already offer search or enquiry work and want a repeatable AI-visibility audit
- Small trades, engineering, and manufacturing firms whose next customer may ask an assistant, not only Google
- Developers maintaining a client site who need a checklist before changing robots.txt, metadata, or service pages

## Use cases

- A first-pass audit of a new client site before any redesign
- A re-check after a site migration, domain change, or major content rewrite
- Preparing a findability report a firm can keep, with fixes scoped by page
- Drafting service-page and structured-data changes, then waiting for approval before anything goes live

## What it does not do

- It does not guarantee rankings, citations, or that any assistant will recommend the firm
- It does not submit enquiry or contact forms
- It does not treat a one-off prompt to ChatGPT, Claude, Perplexity, or Gemini as official search results
- It does not invent addresses, phone numbers, services, or case studies

## How to use it

1. Copy this folder to `.claude/skills/01-ai-findability-audit/` (or `~/.claude/skills/`) and keep the file named exactly `SKILL.md`.
2. In Claude Code, ask: "Audit https://example.com for findability in [town], for a [type of firm]." Or invoke `/01-ai-findability-audit`.
3. Review the report. If you want fixes applied, say so, and approve any push or deploy separately.

The frontmatter `name` is `01-ai-findability-audit` so it matches this directory. If you install it under a shorter folder name, change `name` to match that folder.

## How to sell it as a service

Offer it as a scoped audit, not as a traffic guarantee.

A practical package is:

- A written findability report (pages opened, access issues, identity consistency, customer questions, fix list)
- Optional implementation of the agreed fixes on a branch or staging site
- An optional re-audit after the fixes are live

Price from the actual scope (number of pages, whether implementation is included, whether a re-audit is included). Do not quote a made-up hourly saving or a promised lift in AI citations. Get the firm's approval before any live-site change or any public write-up of the findings.

## Compatibility

The skill follows the [Agent Skills](https://agentskills.io/specification) format (`SKILL.md` with `name` and `description` frontmatter), so it is written to be usable in tools that load that format.

- **Claude Code:** copy the folder into `.claude/skills/` or `~/.claude/skills/` and keep the filename `SKILL.md`.
- **GitHub Copilot and other Agent Skills hosts:** use the same `SKILL.md`. Exact install paths vary by product; follow that product's skill or plugin docs.
- **Grok:** a connected X post from Grok stated that Grok Build can auto-load Claude / `.agents` paths, or you can drop the skill folder into `~/.grok/skills/`. Confirm against current Grok Build docs if the path has changed.

Official format references: [Agent Skills specification](https://agentskills.io/specification) and [Claude Code skills](https://code.claude.com/docs/en/skills).

## Inspiration

These are X posts actually read while researching the series, not endorsements, and not sources to copy from verbatim:

- [Shreyas on a Findable Claude Code skill](https://x.com/shreyasnivas/status/2112653757330629043)
- [JordanVossAI on an AI visibility audit for local service firms](https://x.com/JordanVossAI/status/2126818135185465745)
- [Prasenjit Sarkar on AI search not crawling like Google, and geo-audit scoring](https://x.com/stretchcloud/status/2111359809266028726)
- [shreyvijayvargiya on discovery through AI search as well as Google](https://x.com/treyvijay/status/2127410361779339442)
- [mojesko on SKILL.md running in ChatGPT, Cursor, and Copilot](https://x.com/mojeskoqq/status/2113623185316884826)
- [Tokens BD on Agent Skills as a portable format](https://x.com/tokensbd/status/2121194607656730643)
