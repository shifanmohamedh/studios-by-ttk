#!/usr/bin/env python3
"""Builds the static pages from src/ into the project root.

Usage:  python3 build.py

Tokens understood in src/*.html:
  <!-- @head -->, <!-- @header -->, <!-- @footer -->   shared partials
  {{cur:NAME}}        becomes aria-current="page" on the page called NAME
  {{img:ID|alt text|sizes|eager}}   responsive <img> for assets/img/ID-m/-l.webp
  {{gallery}}         portfolio grid (see GALLERY below)
"""
import os, re
from html import escape

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
IMG = os.path.join(ROOT, "assets", "img")
# Per-image focal points ("x% y%"), generated from face detection; used as object-position
# so every crop keeps faces and heads in frame. Edit src/focus.json to fine-tune one photo.
import json
# Public address of the deployed site (GitHub Pages project site). Used for canonical/og URLs and the 404 page.
SITE_URL = "https://shifanmohamedh.github.io/studios-by-ttk/"
BASE_PATH = "/studios-by-ttk/"
FOCUS = json.load(open(os.path.join(ROOT, "src", "focus.json")))


def webp_size(path):
    """Read width/height from a WebP header without Pillow."""
    with open(path, "rb") as f:
        d = f.read(40)
    chunk = d[12:16]
    if chunk == b"VP8 ":
        w = int.from_bytes(d[26:28], "little") & 0x3FFF
        h = int.from_bytes(d[28:30], "little") & 0x3FFF
    elif chunk == b"VP8L":
        b = d[21:25]
        w = 1 + (((b[1] & 0x3F) << 8) | b[0])
        h = 1 + (((b[3] & 0xF) << 10) | (b[2] << 2) | ((b[1] & 0xC0) >> 6))
    else:  # VP8X
        w = 1 + int.from_bytes(d[24:27], "little")
        h = 1 + int.from_bytes(d[27:30], "little")
    return w, h


def srcset(pid):
    """Unique-width srcset from the -s / -m / -l variants that exist."""
    seen, out = set(), []
    for suf in ("s", "m", "l"):
        rel = f"assets/img/{pid}-{suf}.webp"
        if os.path.exists(os.path.join(ROOT, rel)):
            w, _ = webp_size(os.path.join(ROOT, rel))
            if w not in seen:
                seen.add(w); out.append(f"{rel} {w}w")
    return ", ".join(out)


def img(pid, alt, sizes="100vw", eager=False):
    m = f"assets/img/{pid}-m.webp"
    w, h = webp_size(os.path.join(ROOT, m))
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img src="{m}" srcset="{srcset(pid)}" sizes="{sizes}" style="--f:{FOCUS.get(pid, "50% 40%")}" '
            f'width="{w}" height="{h}" alt="{escape(alt)}" {load} decoding="async">')


def deferred_img(pid, alt, sizes="100vw"):
    """Image whose sources are filled in by JS after page load (hero slides 2+)."""
    m = f"assets/img/{pid}-m.webp"
    w, h = webp_size(os.path.join(ROOT, m))
    return (f'<img data-src="{m}" data-srcset="{srcset(pid)}" sizes="{sizes}" style="--f:{FOCUS.get(pid, "50% 40%")}" '
            f'width="{w}" height="{h}" alt="{escape(alt)}" decoding="async">')


def hero(pid, alt, mode="lazy"):
    """Hero slide: phones get a portrait cut (pid-port-*.webp) when one exists, wider screens the full frame.
    mode: "eager" for the first slide (LCP), "defer" for slides whose sources JS fills in after load."""
    port = [f"assets/img/{pid}-port-{s}.webp" for s in ("m", "l")
            if os.path.exists(os.path.join(ROOT, f"assets/img/{pid}-port-{s}.webp"))]
    pset, seen = [], set()
    for rel in port:
        w, _ = webp_size(os.path.join(ROOT, rel))
        if w not in seen:
            seen.add(w); pset.append(f"{rel} {w}w")
    attr = "data-srcset" if mode == "defer" else "srcset"
    source = (f'<source media="(max-width: 760px)" {attr}="{", ".join(pset)}" sizes="100vw" '
              f'style="--f:{FOCUS.get(pid + "-port", "50% 30%")}">') if pset else ""
    if mode == "defer":
        im = deferred_img(pid, alt, "100vw")
    else:
        im = img(pid, alt, "100vw", eager=(mode == "eager"))
    return f"<picture>{source}{im}</picture>"


def preload(pid, sizes):
    return (f'<link rel="preload" as="image" type="image/webp" imagesrcset="{srcset(pid)}" '
            f'imagesizes="{sizes}" fetchpriority="high">')


def minify_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{}:;,>])\s*", r"\1", css)
    return css.replace(";}", "}").strip()


def minify_js(js):
    # conservative: drop full-line comments and leading indentation only
    lines = [l.strip() for l in js.splitlines()]
    return "\n".join(l for l in lines if l and not l.startswith("//") and not (l.startswith("/*") and l.endswith("*/")))


# id, category, caption/alt
GALLERY = [
    ("p02", "weddings", "Couple seated at a carved temple doorway, yellow walls"),
    ("p10", "portraits", "Brahmin bride lit by a single beam of light"),
    ("p17", "weddings", "Groom holding the bride close against a red wooden door"),
    ("p01", "portraits", "Bride covering one eye with a hennaed hand"),
    ("p05", "weddings", "Nikah portrait, groom in a navy suit and bride in gold"),
    ("p03", "couples", "Couple walking on the sand at ECR"),
    ("p12", "weddings", "Couple under an arched alcove in warm light"),
    ("p11", "weddings", "Couple holding hands during a ritual, faces close"),
    ("p29", "portraits", "Bride in temple jewellery, looking down and smiling"),
    ("p13", "couples", "Couple sitting forehead to forehead by the sea"),
    ("p21", "weddings", "Newly married couple in garlands at a temple door"),
    ("p37", "weddings", "Bride laughing during the turmeric bathing ritual"),
    ("p16", "weddings", "Groom kneeling to adjust the bride's saree"),
    ("p28", "portraits", "Bride in profile against a dark background"),
    ("p22", "couples", "Couple standing back to back against a red wall"),
    ("p08", "weddings", "Bride reflected in a mirror, palms joined"),
    ("p15", "weddings", "Groom embracing the bride at a wooden door"),
    ("p19", "weddings", "Couple in floral garlands, bride leaning on groom"),
    ("p26", "couples", "Couple in yellow under fairy lights"),
    ("p27", "weddings", "Groom kissing the bride's cheek"),
    ("p34", "portraits", "Bride fixing her earring, gold jewellery"),
    ("p00", "weddings", "Groom pointing up at the temple tower beside his bride"),
    ("p04", "couples", "Couple standing on the beach in white"),
    ("p20", "portraits", "Bride touching her hair, soft side light"),
    ("p62", "kids", "Father lifting his daughter high by a window"),
    ("p56", "kids", "Little girl in a lilac dress holding a cookie"),
    ("p36", "kids", "Boy in a red hat and scarf grinning at the camera"),
    ("p71", "kids", "Baby crawling after a red balloon"),
    ("p50", "kids", "Boy in a red hat making a peace sign"),
    ("p70", "kids", "Boy in a maroon suit at his birthday party"),
    ("p76", "kids", "Toddler in lilac laughing at her party"),
    ("p45", "events", "Bharatanatyam dancer on stage before a temple backdrop"),
]

CATS = [("all", "All"), ("weddings", "Weddings"), ("couples", "Couples"),
        ("portraits", "Bridal portraits"), ("kids", "Kids & birthdays"), ("events", "Events")]


def gallery():
    counts = {c: sum(1 for g in GALLERY if g[1] == c) for c, _ in CATS}
    counts["all"] = len(GALLERY)
    btns = "\n".join(
        f'      <button type="button" data-filter="{c}" aria-pressed="{"true" if c == "all" else "false"}">{escape(n)}<sup>{counts[c]}</sup></button>'
        for c, n in CATS)
    figs = []
    for pid, cat, cap in GALLERY:
        w, h = webp_size(os.path.join(ROOT, f"assets/img/{pid}-m.webp"))
        wide = " is-wide" if w / h > 1.15 else ""
        figs.append(
            f'    <figure class="tile{wide}" data-cat="{cat}">\n'
            f'      <a href="assets/img/{pid}-l.webp" data-lightbox="work" data-caption="{escape(cap)}">'
            f'{img(pid, cap, "(max-width: 560px) 50vw, 33vw" if not wide else "(max-width: 560px) 100vw, 66vw")}</a>\n'
            f'      <figcaption>{escape(cap)}</figcaption>\n'
            f'    </figure>')
    return (f'<div class="filters" role="group" aria-label="Filter photographs">\n{btns}\n    </div>\n'
            f'    <p class="label" id="filter-status" aria-live="polite" style="margin:0 0 18px">{len(GALLERY)} photographs shown</p>\n'
            f'    <div class="masonry">\n' + "\n".join(figs) + "\n    </div>")


def build():
    css = open(os.path.join(ROOT, "assets", "css", "site.css"), encoding="utf-8").read()
    open(os.path.join(ROOT, "assets", "css", "site.min.css"), "w", encoding="utf-8").write(minify_css(css))
    js = open(os.path.join(ROOT, "assets", "js", "site.js"), encoding="utf-8").read()
    open(os.path.join(ROOT, "assets", "js", "site.min.js"), "w", encoding="utf-8").write(minify_js(js))
    parts ={n: open(os.path.join(SRC, "partials", n + ".html"), encoding="utf-8").read()
             for n in ("head", "header", "footer")}
    for fn in sorted(os.listdir(SRC)):
        if not fn.endswith(".html"):
            continue
        page = fn[:-5]
        html = open(os.path.join(SRC, fn), encoding="utf-8").read()
        for n, body in parts.items():
            html = html.replace(f"<!-- @{n} -->", body)
        html = html.replace("{{gallery}}", gallery())
        html = re.sub(r"\{\{preload:([^|}]+)\|([^}]+)\}\}", lambda m: preload(m.group(1), m.group(2)), html)
        html = re.sub(r"\{\{cur:(\w+)\}\}", lambda m: ' aria-current="page"' if m.group(1) == page else "", html)
        html = re.sub(r"\{\{hero:([^}]+)\}\}", lambda m: hero(*m.group(1).split("|")), html)
        html = re.sub(r"\{\{dimg:([^}]+)\}\}", lambda m: deferred_img(*m.group(1).split("|")), html)
        html = re.sub(r"\{\{img:([^}]+)\}\}", lambda m: img(*[
            (p == "eager") if i == 3 else p for i, p in enumerate(m.group(1).split("|"))]), html)
        canon = SITE_URL if page == "index" else f"{SITE_URL}{page}.html"
        html = html.replace("{{canonical}}", canon).replace("{{site_url}}", SITE_URL)
        if page == "404":  # served at any URL depth, so use absolute paths under the site's base path
            html = (html.replace('"assets/', f'"{BASE_PATH}assets/').replace(", assets/", f", {BASE_PATH}assets/")
                        .replace('href="favicon.ico', f'href="{BASE_PATH}favicon.ico'))
            for pg in ("index", "work", "contact"):
                html = html.replace(f'href="{pg}.html', f'href="{BASE_PATH}{pg}.html')
        with open(os.path.join(ROOT, fn), "w", encoding="utf-8") as f:
            f.write(html)
        print("built", fn)


if __name__ == "__main__":
    build()
