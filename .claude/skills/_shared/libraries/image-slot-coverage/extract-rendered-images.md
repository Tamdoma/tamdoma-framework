# Extract Rendered Images

Rendered HTML parsing uses `node-html-parser`, already present in `package.json`.

The extractor:
- enumerates every `.html` file under the resolved build output
- derives routes using the same `index.html` convention as `.claude/skills/test-verify/scripts/extract-meta-slice.js`
- parses every literal `<img>` including self-closing `<img/>` and `<noscript>` images
- captures `src`, `alt`, `data-component`, and `data-slot`
- captures non-`img` elements with `data-slot="image"` for the v1 markup fallback
- captures every literal `<video>` (including in `<noscript>`) `poster`, `src`/`data-src`, and `<source>` bindings

The extractor does not inspect `<picture>` or SVG image nodes. CSS background images are read separately, in the browser, by the runner's second look for pages with a missing-picture finding (see INDEX.md).
