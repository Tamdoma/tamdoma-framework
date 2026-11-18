# Rebuttal: built-output-gates (Slot C)

### F1 orphan-evidence (#646, #662, #683)
- **Reject Q1 O1 in favor of Q1 O2:** Once every built page's anchors are already resolved, BFS from `/` (plus intent-file entry routes) is ~10 lines over the same edges and catches mutual-orphan islands (`/a <-> /b`) that `O1` passes (`practitioner`, `.claude/skills/dev-build-astro/scripts/verify-href-gate.js:411-437`, 2026-11-18).
- **Reject Q2 O2:** `verify-nav-closure.js:126` is the sole caller of `loadNavigationSpec` across `.claude/` (`practitioner`, `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js:194`, 2026-11-18). Deleting `verify-nav-closure.js` leaves malformed `_navigation-spec.json` action shapes (`NAV_CLOSURE_SPEC_INVALID`, #484) with no owner (violates 2a) and removes `.navigation-closure-intent.json` for intentionally unlinked campaign pages (`verify-nav-closure.js:238`).
- **Reject Q3 O1 and Q3 O2:** `Q3 O1` flips `/` and `desc155..desc70` to orphans on `triage-rule-edges` (`Inlinks=2` with zero `Hyperlink` rows), breaking `sitemap-membership.test.ts:148` and diverging from the committed paid session (`practitioner`, `.claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/raw/all_inlinks.csv:1-16`, `test/ingest-recording.test.ts:223-283`, 2026-11-18). `Q3 O3` matches `Q3 O1` identically on real Screaming Frog exports (`modernmedicalfl-g2b-full/raw/all_inlinks.csv:1-15`) while keeping `triage-rule-edges` untouched.
- **Unremoved pitfall in Q3 (`Source`/`Destination` URL form):** Remove via done-criterion stripping `#fragment` before comparing `Source === Destination` (`practitioner`, `modernmedicalfl-g2b-full/raw/all_inlinks.csv:2`, 2026-11-18).

pick: Q1 O2, Q2 O1, Q3 O3

### F2 schema-identity (#655, #660)
- **Missing token in Q2 O1:** `Q2 O1` omits `[page-url]`, which the renderer pairs with `[Current_URL]` and which recorded and fixture ecommerce plans use on every route (`[page-url]#product`, `#webpage`, `#breadcrumb`) (`practitioner`, `.claude/skills/dev-build-astro/libraries/schema-graph-rendering.md:41`, `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/schema-recommendations.md:148,217-248`, 2026-11-18). Seed `[page-url]` alongside `[current-url]`.
- **Unremoved pitfall in Q2 O1 (`[site-url]` trailing slash):** `pattern-build-origin.cjs:75` stores `String(config.site)` verbatim (often without trailing `/`), whereas `schema-graph-rendering.md:40` normalizes homepage base URL (`https://korvat.eu/#organization` vs `https://spine.example.com#organization` in `schema-spine/recordings/worker/output/site/src/pages/index.astro:12`, read 2026-11-18). Removal: done-criterion in `idMatcher` equating `origin + '#frag'` and `origin + '/#frag'` for default-seeded `site-url`/`home-url`.
- **Reject Q2 O2 (mandatory `parseSchemaPlan` refusal) and Q2 O3:** Mandatory refusal breaks existing client plans (violates 5a); `Q2 O3` fails because `facts.json` has no persisted project path or gate argument (`practitioner`, `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:92-105`, `verification-gates.json:138`, 2026-11-18).

pick: Q1 as merged, Q2 O1

### F3 pre-page-gate (#647 timing)
- **Reject O1 and O2:** `O1` triggers a paid re-record via `gate_text_sha256` (`.claude/hooks/tests/internal-gate-function.test.ts:392-393`, read 2026-11-18) and lets broken layout/CSS fan out across parallel page-assembly batches; `O2` still fails `DIST_ROOT_MISSING` and Checks 21/29 (`verify-astro-architecture.js:1047-1057,1351,1422`, read 2026-11-18).

pick: O3

### F4 check-19-layers (#647 CSS)
F4: none

pick: O1

### F5 lifecycle-target (#657)
- **Reject D's observer mount-wrapper addition in Q1:** `kit/pattern-layout-template.astro:209-214` uses `init()` for all layout MPA setup, `typed-header-template.astro:360`, `migrate-to-baseline.js:692-702`, and variant scripts (`libraries/motion-mount-guide.md:50`) still attach `window` listeners directly, and consumer repos hold local copies of `src/scripts/motion-observer.js` (`subroutines/phases/layouts.md:89`, `practitioner`, 2026-11-18).
- **Reject Q2 O1:** Neither `verify-motion-coverage.js:16-49` nor `verify-first-paint.js` tests back/forward navigation on consumer builds, and `test/mpa-navigation` runs only on the framework fixture (`practitioner`, `.claude/skills/dev-build-astro/verification-gates.json:62-69,152-167`, 2026-11-18). Deleting Check 23's target check passes unmigrated consumer layouts (`document.addEventListener`) silently (violates 2a). Satisfy 4a by checking receiver (`window`, never `document`) for `pageshow`/`pagehide` in `motion-check.js:49,56` without pinning the 800-char callback literal, naming `migrate-to-baseline.js` as recovery (5a).

pick: Q1 without mount wrapper, Q2 O2

### F6 page-data-set (#651)
- **Disagree on keeping `approved-page-data.js` mirroring `analytics.public.json` and `ui/`:** `approved-page-data.js save` runs in `data-extraction-finalize` (`subroutines/finalize/coverage.md:73`) before `page-assembly-prep` writes `src/data/analytics.public.json` (`kit/ownership-record.md:43`). On reruns, `approved-page-data.js diff` (`scripts/approved-page-data.js:115-144`, `practitioner`, 2026-11-18) exits `1` on `analytics.public.json` and `ui/*.json` edits and misdirects recovery to `check-extracted-entries.js`. Exclude both in `approved-page-data.js:34`.
- **Unremoved pitfall (`data_file: null` and `.ts` entries):** Remove via done-criterion preserving existing behavior (`route-pairing.ts:8` skips `data_file === null`; `data-extractor.ts:80-83` records `.ts` in `skippedFiles`, read 2026-11-18).

pick: as merged, plus exclude analytics.public.json and ui/ in approved-page-data.js

### F7 fence-reader (#654)
- **Wrong assumption / unremoved pitfalls in `scan-helpers.js` `splitFrontmatter`:** `scan-helpers.js:22` (`/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/`, `practitioner`, 2026-11-18) fails both listed pitfalls as written: (1) closing `---` at EOF with no newline returns `{ frontmatter: '' }`, silently dropping `export const prerender = false` in `verify-href-gate.js:254-269`; (2) lazy `([\s\S]*?)\r?\n---` still cuts mid-template-literal on `\n---\n` inside frontmatter backticks or block comments. Removal: done-criteria changing the closing match to `\r?\n---[ \t]*(?:\r?\n|$)` and advancing across candidate fence lines until `@babel/parser` parses without syntax error (or lexing past JS strings/templates/comments).

pick: as merged
