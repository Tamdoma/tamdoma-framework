# Final check E: built-output-gates round 2

`[r2]` changes only, checked at `def6a2465a`, 2026-11-18.

F1: none. The gap contract exists as described (`map-sitemap-membership.ts`, missing column branch and `resetMembership`), and no consumer validates `sitemap_membership` keys strictly; the test reads named fields only (`test/sitemap-membership.test.ts:82`, `:231`, practitioner). The completeness count errs conservative: rows below `Inlinks` report incomplete, never orphan.

F2: none. The record's `site` is the astro config value verbatim (`kit/pattern-build-origin.cjs:75`, practitioner), matching the injector globals' source. WHATWG equality holds for the cited pair (ran `new URL()` on both forms, identical `href`), and fixture and recording `@id` values are absolute URLs or token patterns resolved before comparison.

F3: none

F4: none (no r2 change)

F5: none. Byte equality between the kit and a kept fixture copy is the agreement test standing design prescribes for a kept second copy; the deliberate `document` break gives the e2e its broken case (4a).

F6: none (no r2 change)

F7: none. Keeping the no-match result preserves every caller in `structure-checks.js`, `css-checks.js` and `generate-status-pages.mjs`, which destructure `{frontmatter, body}` unguarded (practitioner).

F1: ok
F2: ok
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
