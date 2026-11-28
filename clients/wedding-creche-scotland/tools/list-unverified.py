"""Write docs/UNVERIFIED.md: every claim still awaiting client confirmation, with where it appears.

Run:  python3 tools/list-unverified.py
Page items come from data-verify attributes, so the list can't drift from the site.
"""
import pathlib, re, collections

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
pages = ["index.html", "our-childcare/index.html", "enquire/index.html", "privacy/index.html", "404.html"]
where = collections.OrderedDict()
for rel in pages:
    for m in re.finditer(r'data-verify="([^"]+)"', (SITE / rel).read_text(encoding="utf-8")):
        where.setdefault(m.group(1), [])
        url = "/" + rel.replace("index.html", "")
        if url not in where[m.group(1)]:
            where[m.group(1)].append(url)

EXTRA = [
    ("Business", "Approval of all draft copy by Lesley", "Every page"),
    ("Business", "The Little Guest Experience: name, what it includes and whether it is a package or a description", "/ , /our-childcare/"),
    ("Business", "Complimentary personalised proposal as the main enquiry incentive (proposed, not agreed)", "/ , /our-childcare/ , /enquire/"),
    ("Business", "Parent provider name, history and how Wedding Crèche Scotland relates to it, including any link to Clarkston After School Service or Grow Childcare", "/ , /our-childcare/ , footer"),
    ("Regulation", "Whether wedding and event crèche provision is registered with the Care Inspectorate, under which service type, and the registration number", "Team section"),
    ("Regulation", "PVG membership, paediatric first aid and insurance claims for every team member, and the insurer and cover level", "Team section"),
    ("Regulation", "Staffing ratios or the method used to decide staff numbers", "Seating cards, FAQs"),
    ("Service", "Age range accepted, including the oldest age and whether babies under one are accepted", "FAQs, enquiry age bands"),
    ("Service", "Coverage across Scotland, including islands, travel charges and any minimum booking", "FAQs, coverage section"),
    ("Service", "Latest finish time for evening care, sleep provision and nappy changing", "Seating card: The Evening, FAQs"),
    ("Service", "How children's meals are arranged with venues and how allergy and medical information is collected and stored", "Seating card: Wedding Breakfast, FAQs, enquiry hint"),
    ("Service", "Usual reply time to enquiries (the draft says two working days)", "/enquire/"),
    ("Service", "Booking terms: lead times, deposits, cancellation", "FAQs"),
    ("Service", "Whether to publish a starting price or keep pricing to the proposal", "/our-childcare/ pricing"),
    ("Assets", "Approved team photograph (panoramic) with names and roles of everyone in it", "Team section"),
    ("Assets", "Approved event photography for the keepsakes. No identifiable children without written parental consent. No stock images presented as real events or staff", "Keepsakes"),
    ("Assets", "Logo, if one exists, or approval of the script wordmark", "Header, footer, favicon"),
    ("Legal", "Registered company name, number and address for the footer and privacy notice", "Footer, /privacy/"),
    ("Legal", "Privacy notice content: data controller, lawful basis, retention, processors, ICO registration", "/privacy/"),
    ("Legal", "Cookie and analytics approach, and whether a consent banner is needed for the chosen tool", "Cookie notice"),
    ("Technical", "Production domain (the prototype uses weddingcrechescotland.example as a placeholder)", "Canonical, Open Graph, sitemap, robots, structured data"),
    ("Technical", "Public enquiry email address (the prototype shows a placeholder)", "/enquire/ failure message"),
    ("Technical", "Enquiry delivery: endpoint, recipient inbox and spam protection (not built; enquiries are simulated)", "/enquire/"),
    ("Technical", "Analytics provider and account (the prototype only records events in the browser)", "analytics.js"),
    ("SEO", "Keyword Planner ranges from the supplied SEO research (not available to this builder; see docs/SEO.md)", "docs/SEO.md"),
    ("SEO", "Keyword split with the Grow Childcare builder", "docs/SEO.md"),
]

lines = ["# Unverified client information", "",
         "Nothing on this list is confirmed. Each item needs the client's answer, or evidence, before launch.",
         "On the prototype, tick **Show what still needs confirming** in the dark bar at the top of any page to see these outlined in place.",
         "If a claim turns out not to be true, remove the copy rather than soften it.", "",
         "## Marked on the pages", "", "Generated from `data-verify` attributes by `tools/list-unverified.py`.", "",
         "| # | What needs confirming | Where it appears |", "|---|---|---|"]
for i, (k, v) in enumerate(where.items(), 1):
    lines.append(f"| {i} | {k} | {', '.join(v)} |")
lines += ["", "## Wider questions for the client and project lead", "", "| Area | Question | Affects |", "|---|---|---|"]
for a, q, w in EXTRA:
    lines.append(f"| {a} | {q} | {w} |")
lines.append("")
(ROOT / "docs" / "UNVERIFIED.md").write_text("\n".join(lines), encoding="utf-8")
print(len(where), "page items,", len(EXTRA), "wider questions")
