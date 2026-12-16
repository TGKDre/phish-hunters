#!/usr/bin/env python3
"""Builds the public Phishers demo pages from src/*.page.html (Python port of build.ps1).

    python3 build.py

Output: ../dist/index.html, escape.html, spot.html, habits.html, potm.html

Each page: <!--META--> key=value lines (target=swa limits a page to one target), <!--CSS-->,
<!--BODY-->, <!--JS-->. {{FILE:name}} includes a file from src; {{URL_<id>}} comes from
urls.demo.json; {{LOGO}} is the mark. <!--ART-->..<!--/ART--> is kept, <!--SWA-->..<!--/SWA--> dropped.
"""
import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / "dist"

NAV = [("hub", "Home"), ("escape", "Escape room"), ("spot", "Spot the phish"),
       ("habits", "Security habits"), ("potm", "Phish of the month")]

LOGO = ('<svg viewBox="0 0 48 44" aria-hidden="true"><path d="M2.5 42 8.5 34.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'
        '<path class="rod" d="M8.5 34.5 30 3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
        '<g class="reel"><circle cx="11.6" cy="38" r="3.4" fill="none" stroke="currentColor" stroke-width="1.4"/>'
        '<path class="crank" d="M11.6 38 14.6 40.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>'
        '<circle cx="11.6" cy="38" r=".9" fill="currentColor"/></g><g class="catch">'
        '<path class="ln" d="M30 3 37 16.5" stroke="currentColor" stroke-width=".8"/>'
        '<g transform="translate(24.06 17.66) scale(.62)"><circle cx="9" cy="18" r="7" fill="#f28726"/>'
        '<circle class="d3" cx="21.5" cy="20.5" r="6" fill="#0021a0"/><circle cx="26" cy="10" r="3" fill="#1a9e94"/>'
        '<circle cx="17" cy="7" r="4.5" fill="#e0483b"/></g>'
        '<path d="M37 16.5v5a2.4 2.4 0 0 1-4.8 0v-1.6l1.4 1.2" fill="none" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
        '<path d="M37 16.5v5a2.4 2.4 0 0 1-4.8 0v-1.6l1.4 1.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g></svg>')

FAVICON = "data:image/svg+xml," + __import__("urllib.parse").parse.quote(
    LOGO.replace("currentColor", "#232729").replace("var(--bg)", "#f6f5f1"), safe="")


def sect(t, name):
    m = re.search(r"<!--%s-->(.*?)(?=<!--(?:CSS|BODY|JS)-->|\Z)" % name, t, re.S)
    return m.group(1).strip() if m else ""


def keep(t):
    t = re.sub(r"<!--SWA-->.*?<!--/SWA-->", "", t, flags=re.S)
    return t.replace("<!--ART-->", "").replace("<!--/ART-->", "")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    urls = json.loads((SRC / "urls.demo.json").read_text(encoding="utf-8"))
    css = (SRC / "common.css").read_text(encoding="utf-8")
    common = ((SRC / "common.js").read_text(encoding="utf-8") + "\n"
              + (SRC / "lb-artifact.js").read_text(encoding="utf-8"))

    for f in sorted(SRC.glob("*.page.html")):
        t = f.read_text(encoding="utf-8")
        mm = re.search(r"<!--META(.*?)-->", t, re.S)
        meta = {}
        if mm:
            for line in mm.group(1).splitlines():
                m = re.match(r"^\s*(\w+)=(.*)$", line)
                if m:
                    meta[m.group(1)] = m.group(2).strip()
        if meta.get("target") and meta.get("target") != "artifact":
            continue
        pid = meta["id"]
        t = t[t.index("-->") + 3:]
        pcss = sect(t, "CSS")
        body = keep(sect(t, "BODY"))
        js = sect(t, "JS")
        js = re.sub(r"\{\{FILE:([\w.-]+)\}\}",
                    lambda m: (SRC / m.group(1)).read_text(encoding="utf-8").strip(), js)
        links = "".join(
            '<a href="{{URL_%s}}" aria-current="page">%s</a>' % (k, label) if k == pid
            else '<a href="{{URL_%s}}">%s</a>' % (k, label)
            for k, label in NAV)
        lib = "" if pid == "hub" else common
        script = "<script>\n{\n%s\n%s\n}\n</script>" % (lib, js) if js else ""
        search = (meta.get("search") or "").replace('"', "&quot;")
        title = meta["title"] if pid == "hub" else "%s | Phishers" % meta["title"]
        html = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">
<link rel="icon" href="%s">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Outfit:wght@200;300;400;500&display=swap" rel="stylesheet">
<style>
%s
%s
</style>
</head>
<body>
<header class="bar"><a class="brand" href="{{URL_hub}}">%s Phishers</a><nav aria-label="Phishers games">%s</nav></header>
%s
%s
</body>
</html>
""" % (title, search, FAVICON, css, pcss, LOGO, links, body, script)
        html = html.replace("{{LOGO}}", LOGO)
        for k, v in urls.items():
            html = html.replace("{{URL_%s}}" % k, v)
        if "{{" in html:
            left = re.findall(r"\{\{[^}]*\}\}", html)
            raise SystemExit("%s has unfilled placeholders: %s" % (pid, left))
        name = "index" if pid == "hub" else pid
        (OUT / ("%s.html" % name)).write_text(html, encoding="utf-8")
        print("built %s.html (%d chars)" % (name, len(html)))


if __name__ == "__main__":
    main()
