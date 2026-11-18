# Final-shape check: built-output-gates (Slot C, round 1)

- **F1:**
  - **Q3 `[corr B]` contradicts the mapper's gap contract and criterion 3 tests:** `map-sitemap-membership.ts:12,150-163`, `test/sitemap-membership.test.ts:188-194`, and `subroutines/validation/spider-findings-ingest.md:187` (`practitioner`, read 2026-11-18) require any missing `LINK_REQUIRED_COLUMNS` column to omit `sitemap_membership` completely and emit one `data_not_available` finding. `Source` cannot both sit in `LINK_REQUIRED_COLUMNS` and still emit `sitemap_membership`.
  - **Q3 `[corr D: truncated export]` leaves two unremoved pitfalls:** (1) `subroutines/validation/spider-findings-triage.md:119-122` (`practitioner`, read 2026-11-18; model-facing input to recorded `test/ingest-recording.test.ts:223`) has no triage row for `"link export incomplete"`, so emitting it in `findings[]` under `category: "sitemap-membership"` produces `unclassified-finding` items; keep it on `sitemap_membership` metadata or `data_not_available`, never as a `sitemap-membership` URL finding. (2) `"no Hyperlink rows at all"` still misflags a truncated export when a page has `Inlinks > 1` plus `1` self-`Hyperlink` row; test `totalHyperlinkRows < Inlinks` whenever non-self `Hyperlink` rows equal `0`.
- **F2:**
  - **Q2 `[corr C,D]` + `[corr D]` breaks `.claude/hooks/tests/schema-spine.test.ts:510-514` (`hooks:selftest`) and `schema-conformance` fixtures:** `schema-spine/fixture-site/astro.config.mjs:11-13` sets `site: 'https://spine.example.com'`, `trailingSlash: 'always'`, where `fileUrl('index.html', policy)` (`_shared/libraries/file-route/index.js:56-79`) yields `'https://spine.example.com/'`, while all four recorded worker pages (`fixtures/schema-spine/recordings/worker/output/site/src/pages/{index,contact,thank-you,services/drain-cleaning}.astro:12`, `practitioner`, read 2026-11-18; unpatchable per `standing-design.md:16`) emit `'https://spine.example.com#organization'` without `/`. Ignoring `routes[*].tokens["site-url"]` also breaks `scripts/fixtures/schema-conformance/local/` (`dist/.build-origin.json:2` has `https://example.com` vs `https://local.example/` in `schema-recommendations.md:35`). Removal: equate `origin + '#frag'` and `origin + '/#frag'` in `idMatcher`, and align `.build-origin.json` `site` in non-recorded fixtures.
- **F3:** none
- **F4:** none
- **F5:**
  - **Q1 `[corr D]` breaks Check 23 and `test:sb-mpa-meta`:** `test/mpa-navigation/run.js:295` runs Check 23 (`scripts/lib/architecture/motion-check.js:28`, `practitioner`, read 2026-11-18), which requires `from '../scripts/motion-observer.js'`, and `test/mpa-navigation/run-meta.test.mjs:16` copies `test/mpa-navigation/` alone to `os.tmpdir()` where `../../kit/pattern-motion-observer.js` is absent. Removal: keep `src/scripts/motion-observer.js` in the fixture and assert byte-equality with `kit/pattern-motion-observer.js` in `run.js` when `skillDir` exists, matching `KIT_CONFIG_DRIFT` (`run.js:183-189`).
- **F6:** none
- **F7:**
  - **`[corr B]` leaves an uncaught-throw pitfall:** `structure-checks.js:50,89`, `css-checks.js:332`, and `verify-href-gate.js:405` call `splitFrontmatter` without `try/catch` (`practitioner`, read 2026-11-18). Throwing aborts `verify-href-gate.js` before checking any link (recreating #654's pre-scan crash) and crashes `verify-astro-architecture.js`. Removal: return `{ frontmatter: '', body: '', unclosed: true }` so `verify-href-gate.js` records a named finding and continues link checks.

F1: block: Q3 [corr B] contradicts criterion-3 gap contract and [corr D] lacks a non-triage carrier and self-link truncation guard
F2: block: Q2 [corr C,D]+[corr D] fails schema-spine.test.ts:510 (`https://spine.example.com#organization` vs `fileUrl` trailing slash) and local/national fixtures
F3: ok
F4: ok
F5: block: Q1 [corr D] direct kit import fails Check 23 (`../scripts/motion-observer.js`) and `test/mpa-navigation/run-meta.test.mjs` tmpdir copy
F6: ok
F7: block: [corr B] throwing on unclosed fence crashes unguarded callers and aborts `verify-href-gate.js` before link scanning
