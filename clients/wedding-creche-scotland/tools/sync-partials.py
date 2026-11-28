"""Copy the shared header, footer and prototype bar from site/index.html into every other page.

Each shared block sits between <!-- partial:NAME --> and <!-- /partial:NAME --> markers.
Edit the block in site/index.html, then run:  python3 tools/sync-partials.py
No build step is needed to serve the site: this only keeps the static files in step.
"""
import pathlib, re, sys

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
NAMES = ["protobar", "header", "footer"]
src = (SITE / "index.html").read_text(encoding="utf-8")

def block(text, name):
    m = re.search(r"<!-- partial:%s -->.*?<!-- /partial:%s -->" % (name, name), text, re.S)
    if not m:
        sys.exit("index.html is missing the %s partial" % name)
    return m.group(0)

blocks = {n: block(src, n) for n in NAMES}
changed = 0
for page in sorted(SITE.rglob("*.html")):
    if page.name == "index.html" and page.parent == SITE:
        continue
    text = page.read_text(encoding="utf-8")
    new = text
    for n in NAMES:
        new = re.sub(r"<!-- partial:%s -->.*?<!-- /partial:%s -->" % (n, n), lambda m: blocks[n], new, flags=re.S)
    if new != text:
        page.write_text(new, encoding="utf-8")
        changed += 1
        print("updated", page.relative_to(SITE))
print("%d page(s) updated" % changed)
