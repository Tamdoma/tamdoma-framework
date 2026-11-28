# Meta Slice

Shared runtime extractor for rendered HTML metadata used by `test-verify` and `dev-build-astro` local gates.

## Contract

- Scan built `dist/**/*.html` files only.
- Fail closed when `dist/` is missing, is not a directory, or contains no `.html` files.
- Normalize text by collapsing whitespace, `&nbsp;`, and Unicode non-breaking spaces.
- Derive route keys from HTML file paths via the shared `file-route` module's `fileRoute` (the route-key authority): `index.html` becomes `/`, nested `x/index.html` becomes `/x`, and standalone `x.html` becomes `/x`.
- Emit one record per route with `route`, `title`, `description`, `h1_count`, `h1_first_nonempty_text`, and `robots_content`.
- Count only non-empty normalized H1 text.

## Meta Mapping Parser

`meta-mapping.js` (beside `index.js`) parses a planning `meta-mapping.md` into plan records. It exports `parseMetaMapping(markdown)`, which returns a `Map` of normalized route key to `{route, title, description, h1, primary_keyword}` read from the Quick Reference Table and Page-by-Page Mapping tables, and `normalizeRouteKey(route)`, which lowercases, strips fragments, retains the leading slash, and trims trailing slashes except `/`. The summary table alone owns page membership: detail blocks enrich only rows the table holds, a `\|` inside a cell stays a literal `|`, and a backticked route keys to the same record as the plain route. On a table/detail divergence the Quick Reference table's non-empty `title`/`description`/`h1` win; detail-block values fill empty table cells only. The H1 column is found by its header name. A Quick Reference Table with no H1 column throws the exported `MetaMappingError` with code `META_MAPPING_H1_MISSING` and the hint to rerun seo-planning. `test-verify/scripts/meta-plan-summary.js` is the primary consumer.

## JSON-LD Walker

`jsonld-walker.js` (beside `index.js`) is the one home for reading JSON-LD out of built HTML. It exports `jsonLdNodes(root)`, which selects `script` nodes whose `type` lowercases to `application/ld+json`; `parseJsonLd(node, route)`, which unescapes `<\/script>` before `JSON.parse` and returns `{finding: "SCHEMA_JSONLD_PARSE:<route>:<message>"}` instead of throwing on unparseable content; `arrayFromType(value)`, which normalizes `@type` to a list (`[]` for non-string non-array); and `collectObjects(value, objects)`, which collects every object in document order, recursing through arrays and object values. `dev-build-astro/scripts/verify-schema-conformance.js` and `test-verify/scripts/verify-schema-required.ts` are the consumers.

## Ownership

`test-verify/scripts/extract-meta-slice.js` wraps this library for JSONL extraction. `dev-build-astro/scripts/verify-h1-meta-content.js` uses the same library for local post-build H1 verification.
