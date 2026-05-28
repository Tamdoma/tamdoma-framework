# Meta Slice

Shared runtime extractor for rendered HTML metadata used by `test-verify` and `dev-build-astro` local gates.

## Contract

- Scan built `dist/**/*.html` files only.
- Fail closed when `dist/` is missing, is not a directory, or contains no `.html` files.
- Normalize text by collapsing whitespace, `&nbsp;`, and Unicode non-breaking spaces.
- Derive route keys from HTML file paths: `index.html` becomes `/`, nested `index.html` files become their directory route, and standalone HTML files keep their filename route.
- Emit one record per route with `route`, `title`, `description`, `h1_count`, `h1_first_nonempty_text`, and `robots_content`.
- Count only non-empty normalized H1 text.

## Ownership

`test-verify/scripts/extract-meta-slice.js` wraps this library for JSONL extraction. `dev-build-astro/scripts/verify-h1-meta-content.js` uses the same library for local post-build H1 verification.
