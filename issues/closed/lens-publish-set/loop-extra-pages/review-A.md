# Review A — loop-extra-pages

Base: `6f4a47a215` (origin/main). Reviewed head: `b496c7497`. Diff: 21 files, +777/−97.

## Verification evidence

Fresh-checkout receipt from implement A on the pre-trailer head `6e2528ebed`: `verify leaf 6e2528ebed25ff6c0587db22d3cc881d22272746: green`. Head adds only the trailer citation commit `b496c7497` (no file changes).

- `check rerun-extra-pages: 0` — `check-rerun-extra-pages-1793880638986-2520963.log` (18/18 criterion proofs)
- `check rerun-connector-tests: 0` — `check-rerun-connector-tests-1793880643130-2521380.log` (22/22)
- `check rerun-connector-fixtures: 0` — `check-rerun-connector-fixtures-1793880643831-2521950.log` (65/65)
- `check rerun-font-selftest: 0` — `check-rerun-font-selftest-1793880645885-2522459.log`
- `check rerun-skills-scan: 0` — `check-rerun-skills-scan-1793880646106-2522525.log` (94 compliant)

## Judgment

- `publishPages`/`buildPublishMap` match D1–D2: served→source map fully built before any copy, halts name the path (missing/escaping dep via `mockupDependencyFiles`, closure-only `.html`, served-path collisions with intent, variants_dir files, and each other). `intendedHtmlFiles` keeps `statePath` at position 3; all call sites verified (`generate-gallery.ts`, `selection-publish.test.ts`). `galleryVariantFiles` removed; no dangling refs (`grep galleryVariantFiles`: only this diff).
- Evidence (D4): card links parsed from staged `index.html` (`./` stripped, entities decoded), equality required with staged `.html` minus `index.html`, `final.html` membership required, `files[]` = linked order then rest sorted. Matches plan.
- Font gate (D5): `--publish-dir` walks recursively, `assets_root` resolves against each page's own dir, only root `index.html` gets gallery treatment; `--dir` top-level behavior byte-identical.
- Declarations (D6) and docs (D3): schema `extra_pages` shape as planned; publish.md Steps 2/2.5/2.6/2.9 and restyle.md 2.9 accurate against landed code; per-round no-carry-forward stated.
- AREA.md paths verified — all exist; no documented behavior changed beyond what the leaf changed (docs updated in this diff).

## Findings

Fixes: none.

Nits:

- N1: `files[]` duplicates an entry if a gallery emits two cards linking the same page (linkedPages keeps duplicates; the equality check dedupes via `linkedSet`, so the duplicate reaches `files[]`/`publish.json`). Consequence today: none — `generate-gallery.ts` emits exactly one card per intended page; only a handcrafted `--files` index could produce it. Deferred: no reachable writer produces duplicate links; evidence to promote would be a writer path emitting duplicate card hrefs.
- N2: `served_prefix` accepts `.` as the publish-root marker; documented grammar is "non-empty relative dir" (SKILL.md/publish.md descriptions don't name `.`). Consequence: none, an operator convenience; a stray `a/./b` could map a dep to a colliding output path inside the same entry (both sources originate in that entry, so nothing foreign is served). Promote to Fix only if a real record uses `.` and collides.
- N3: dependency-based `skipped` entries are now `sourceRoot`-relative and recorded once per page rather than deduped globally; duplicate `skipped` paths possible in the printout when two entries' closures hit the same excluded file. Cosmetic; staged set is authoritative.

## Verdict

`ready`. All done criteria 1–7 carry current green proof on the reviewed head lineage; base red was established at planning (`check-extra-pages-tests-1793877174001-1391445.log` exit 1, `check-font-self-test-...` exit 1).
