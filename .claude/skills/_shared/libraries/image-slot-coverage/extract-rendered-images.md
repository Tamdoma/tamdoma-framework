# Extract Rendered Images

Rendered HTML parsing uses `node-html-parser`, already present in `package.json`.

The extractor:
- enumerates every `.html` file under the resolved build output
- derives routes using the same `index.html` convention as `.claude/skills/test-verify/scripts/extract-meta-slice.js`
- parses every literal `<img>` including self-closing `<img/>` and `<noscript>` images
- captures `src`, `alt`, `data-component`, and `data-slot`
- captures non-`img` elements with `data-slot="image"` for the v1 markup fallback

The extractor does not inspect `<picture>`, `<source>`, CSS background images, or SVG image nodes in v1.
