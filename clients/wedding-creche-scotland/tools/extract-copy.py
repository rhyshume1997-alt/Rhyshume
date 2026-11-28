"""Build docs/COPY.md from the pages and scripts, so the copy deck always matches the site.

Run:  python3 tools/extract-copy.py
Lists every heading, paragraph, list item, FAQ, form label, hint, option, button, error and
confirmation message in page order. Anything awaiting client confirmation is marked
[TO CONFIRM: reason], taken from the nearest data-verify attribute. Prototype-only elements
(marked data-prototype) are left out, because they're removed at launch.
"""
import html.parser
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
PAGES = [
    ("Home", "index.html"),
    ("Our childcare", "our-childcare/index.html"),
    ("Enquire", "enquire/index.html"),
    ("Privacy notice (draft)", "privacy/index.html"),
    ("Page not found", "404.html"),
]
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
DROP = {"head", "script", "style", "svg", "header", "footer"}
LABELS = {"h1": "H1", "h2": "H2", "h3": "H3", "p": "Paragraph", "li": "List item", "summary": "FAQ question",
          "label": "Label", "legend": "Group label", "button": "Button", "a": "Link", "option": "Option",
          "dt": "Term", "dd": "Detail", "figcaption": "Caption"}
SPANS = {"kicker": "Label", "seat-num": "Card label", "seat-name": "Card name", "seat-hint": "Card line",
         "placecard-name": "Place card name", "order-num": "Step label", "hint": "Hint", "script": "Script line"}


class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    @property
    def cls(self):
        return set((self.attrs.get("class") or "").split())


class Tree(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", {}, None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


def text_of(n):
    out = []
    for k in n.kids:
        if isinstance(k, str):
            out.append(k)
        elif k.tag in DROP or "data-prototype" in k.attrs:
            continue
        else:
            t = text_of(k)
            out.append(t + (": " if k.tag == "strong" and t else ""))
    return re.sub(r"\s+", " ", "".join(out)).strip()


def verify_of(n):
    while n is not None:
        if isinstance(n, Node) and "data-verify" in n.attrs:
            return n.attrs["data-verify"]
        n = n.parent
    return None


def label_of(n):
    if n.tag == "span" and n.parent is not None and "footer-small" in n.parent.cls:
        return "Small print"
    if n.tag == "span":
        hit = n.cls & SPANS.keys()
        return SPANS[next(iter(hit))] if hit else None
    if n.tag == "div" and "faq-body" in n.cls:
        return None  # the <p> inside carries the text
    return LABELS.get(n.tag)


def walk(n, items):
    for k in n.kids:
        if isinstance(k, str):
            continue
        if k.tag in DROP or "data-prototype" in k.attrs or k.cls & {"skip-link", "proto-bar", "honey"}:
            continue
        if k.tag == "input" and k.attrs.get("placeholder"):
            items.append(("Placeholder", k.attrs["placeholder"], verify_of(k)))
        lab = label_of(k)
        if lab:
            t = text_of(k)
            if t:
                if k.tag == "p" and k.parent and "faq-body" in k.parent.cls:
                    lab = "FAQ answer"
                items.append((lab, t, verify_of(k)))
            if k.tag in ("li", "p", "button", "a", "summary", "label", "option", "dt", "dd", "figcaption", "h1", "h2", "h3"):
                continue  # don't list its children again
        walk(k, items)


def page_copy(rel):
    src = (SITE / rel).read_text(encoding="utf-8")
    t = Tree()
    t.feed(src)
    items = []
    walk(t.root, items)
    title = re.search(r"<title>(.*?)</title>", src).group(1)
    desc = re.search(r'<meta name="description" content="([^"]+)"', src).group(1)
    return title, desc, items


def js_messages(rel):
    text = (SITE / rel).read_text(encoding="utf-8")
    msgs = []
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'", text):
        s = m.group(1).replace("\\'", "'")
        if " " in s and re.match(r"[A-Z]", s) and not re.search(r"[<>{}=]|\[analytics\]", s):
            msgs.append(s)
    return msgs


def main():
    lines = [
        "# Wedding Crèche Scotland: copy deck",
        "",
        "Draft copy for client approval. Generated from the prototype by `tools/extract-copy.py`, so it matches the site word for word.",
        "Edit the pages, then run the script again rather than editing this file by hand.",
        "",
        "Items marked **[TO CONFIRM]** depend on facts the client still needs to confirm. The reason is in brackets.",
        "Nothing here is approved until Lesley signs it off. The free personalised proposal is a proposed incentive, not an agreed service.",
        "",
    ]
    for name, rel in PAGES:
        title, desc, items = page_copy(rel)
        lines += [f"## {name}", "", f"- **Page title:** {title}", f"- **Meta description:** {desc}"]
        for label, text, ver in items:
            flag = f" **[TO CONFIRM: {ver}]**" if ver else ""
            lines.append(f"- **{label}:** {text}{flag}")
        lines.append("")

    src = (SITE / "index.html").read_text(encoding="utf-8")
    t = Tree()
    t.feed(src.replace("<header", "<div data-x").replace("</header>", "</div>").replace("<footer", "<div data-y").replace("</footer>", "</div>"))
    shared = []
    for n in [x for x in t.root.kids if isinstance(x, Node)]:
        pass

    def find(node, key):
        if isinstance(node, Node):
            if key in node.attrs:
                return node
            for k in node.kids:
                r = find(k, key)
                if r:
                    return r
        return None
    lines += ["## Shared header and footer", ""]
    for key, name in (("data-x", "Header"), ("data-y", "Footer")):
        items = []
        walk(find(t.root, key), items)
        for label, text, ver in items:
            flag = f" **[TO CONFIRM: {ver}]**" if ver else ""
            lines.append(f"- **{name} {label.lower()}:** {text}{flag}")
    lines += ["- **Header note:** on phones the Our childcare link reads Childcare.", ""]

    lines += ["## Form messages and states (enquire.js)", ""]
    for s in js_messages("assets/js/enquire.js"):
        lines.append(f"- {s}")
    lines += ["- Sending…", ""]

    lines += ["## Cookie notice (analytics.js)", ""]
    a = (SITE / "assets/js/analytics.js").read_text(encoding="utf-8")
    for s in re.findall(r"<(?:h2|p|button)[^>]*>(.*?)</(?:h2|p|button)>", a):
        lines.append("- " + s.replace("\\'", "'"))
    lines.append("")

    lines += ["## Prototype-only text (removed at launch)", "",
              "- Private prototype. Draft copy for client approval. Enquiries are simulated and nothing is sent.",
              "- Show what still needs confirming",
              "- Prototype only: make the next send fail",
              "- Prototype: nothing was sent",
              "- Draft for approval. This notice is a structure, not legal advice. (privacy page banner)", ""]

    out = "\n".join(lines)
    assert "—" not in out and "–" not in out, "an em or en dash crept into the copy"
    (ROOT / "docs" / "COPY.md").write_text(out, encoding="utf-8")
    print("wrote docs/COPY.md,", out.count("\n- "), "items")


if __name__ == "__main__":
    main()
