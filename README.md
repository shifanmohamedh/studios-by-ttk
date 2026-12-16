# Studios by TTK — website

Wedding & family photography and films, Chennai. Live site: https://shifanmohamedh.github.io/studios-by-ttk/

Static site, no framework. Served by GitHub Pages from the `main` branch.

## Editing
1. Change the templates in `src/` (pages) and `src/partials/` (head, header, footer).
   Styles: `assets/css/site.css` · Script: `assets/js/site.js` · Portfolio list: `GALLERY` in `build.py`.
2. Run `python3 build.py` — it writes the root `*.html` pages and the minified `site.min.css` / `site.min.js`.
3. Commit and push; GitHub Pages republishes in about a minute.

Each photo's crop focus (`object-position`) lives in `src/focus.json` (generated from face detection) — tweak one line to re-aim a photo.

Preview locally: `python3 -m http.server 8642` then open http://127.0.0.1:8642/
