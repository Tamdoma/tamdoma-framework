# Final-shape check: built-output-gates (Slot C, round 2)

- **F1:** none
- **F2:**
  - **`[r2 B,C,E]` raw `record.site` default corrupts path-appended `@id` templates when `site` has no trailing slash:** `scripts/fixtures/schema-conformance/local/schema-recommendations.md:28` (`practitioner`, read 2026-11-18) writes `"[site-url]locations/[location-slug]/#location"` without a slash after `[site-url]`. When `record.site` lacks `/` (`SITE=https://korvat.eu`, `kit/pattern-build-origin.cjs:75`) and no route token overrides it (line 18's first proof case), raw `record.site` yields `"https://korvat.eulocations/..."` (invalid host). Removal: default `site-url`/`home-url` to `new URL('/', policy.site).href` (`binding.tokens` still overrides, and WHATWG `URL` equality in `[r2 C]` still equates `https://spine.example.com/#organization` and `https://spine.example.com#organization`).
  - **`[r2 C]` WHATWG `URL` parse needs a `URL.canParse` + wildcard guard in `idMatcher` only:** Unresolved bracket tokens (`[foo]#bar`), `*` wildcards (`verify-schema-conformance.js:64-73`), and relative JSON-LD `@id`s (`#org`) throw `TypeError` in `new URL()` (`practitioner`, read 2026-11-18), and same-page `collectIds` (`:138-159,286-290`) must keep exact string matching per JSON-LD IRI identity. Removal: canonicalize via `URL.canParse(s) ? new URL(s).href : s` inside `idMatcher` when `!pattern.includes('*')`.
  - **`[r2 E]` fixture rebuild affects 7 fixtures, not only `ecommerce` (round 1 line 13):** Probing `scripts/fixtures/schema-conformance/*/dist/.build-origin.json` (`practitioner`, 2026-11-18) shows `noindex-planned`, `planned-content-missing`, and `planned-route-missing` omit `format`/`trailing_slash` (failing `SITEMAP_ORIGIN_MALFORMED` at `_shared/libraries/file-route/index.js:115-122`), and `local`, `national`, `missing-entity`, and `ecommerce` hold nested `*/index.html` under `"format": "file", "trailing_slash": "never"` (`fileUrl` -> `/*/index`, `:63-64`). Removal: include all 7 fixtures in `schema-route-identity`.
- **F3:** none
- **F4:** none
- **F5:** none
- **F6:** none
- **F7:** none

F1: ok
F2: block: raw `record.site` breaks `[site-url]path` without `/`, `new URL` needs `URL.canParse`/wildcard guard, and 7 fixtures (not just `ecommerce`) have broken `.build-origin.json`/dist pairs
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
