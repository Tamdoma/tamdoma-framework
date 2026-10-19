# Review A — export-ingest

- Base: `5c32d6c4b` · Reviewed head: `b7c4850e6`
- Scope: whole diff (55 files, +50282/-65): 4 product commits + 1 trailer-only citation commit
- Blind review; peer `review-B.md` not read (not present at write time).

## Verification evidence

- `akrogon verify` → `verify leaf d0a6382c400eab4790a7327cb03ec1cc749da5dd: green`; cheap receipt `check-cheap-1792324202684-2079250.log`. Trailer-only commit `b7c4850e6` adds no content change since.
- `check c1 tier command + drift: 0` — 25 pass: built full-tier `--export-tabs` contains all nine selectors; drift test parses the md declarations through `scripts/lib/ingest-registry.ts`.
- `check u2+u3 targeted: 0` / `check subroutines contract: 0` — completeness exits 0/1/2 cases, driver arg parsing, 20 subcontract tests including updated Run Artifacts header pin.
- `check c2+c5 replay: 0` — 11 pass: recorded pack has 152 `security-header` findings all `source_file=security_missing_contentsecuritypolicy_header.csv`, zero from the four header-only files, 58 `image-asset` findings with `dimensions` evidence, zero `image-alt` from `images_all.csv`, `unavailable_columns` note naming `No. Near Duplicates`, transcript proves `pagination_all.csv` was read, no `data_not_available` naming a promised handler.
- Transcript: `check-ingest-input-completeness.ts --manifest-path .temp/modernmedicalfl-g2b-full/staging/manifest.json` ran and exited 0 — preflight wired end-to-end inside the recorded session.
- `meta.json`/`log.md` carry `--manifest`/`--dest` invocation, `source_revision 0e12038`, 450s wall — criterion 5's real-capture provenance is recorded.
- Fixture `diff -r` against the G2b source bundle verified identical at implement time; `.gitattributes * -text` keeps CRLF bytes.
- Live surface check: `EXPORT_TIER_FLAGS` tiers — `Crawl Overview` is in `saveReport` at all three tiers (declared `@core` correctly); `Redirects:*` and `Structured Data:Validation Errors & Warnings` are full-only — all `@full` declarations consistent.
- `patternMatches`/`normalizeExportName` inspected: wildcard `security_missing_*_header` matches the five real files and never `security_all`; no cross-handler collision possible (exact-match patterns elsewhere).
- AREA.md files in diff: none. Behavior-describing doc changed is `spider-findings-ingest.md` itself, updated in the same diff; no other doc references the changed surfaces (`docs/`, SKILL.md greps clean).

## Criterion-by-criterion

1. Met — nine selectors in the built command; drift test fails on any declared selector the tier omits.
2. Met — every registry row's required/optional columns verified against real G2b headers; replay asserts dimensions evidence, no alt-from-images_all, near-duplicate unavailable note, pagination file read with no gap.
3. Met — 152/152 CSP findings naming the filter; four header-only files → 0 findings, 0 gaps.
4. Met — exit 1 naming `images_all.csv`; exit 1 naming `Dimensions`; exit 0 complete; exit 0 core-tier without `images_all.csv`; `pagespeed-ranked.json` absent never in `incomplete`; exit 2 usage.
5. Met — parameterized driver, one real `claude -p` run committed, existing `technical-page-inventory` recording still replays.

## Findings

### Fixes

None.

### Nits

- **N1 — duplicate `3.` in Process list.** `spider-findings-ingest.md` lines ~80-81 show `3.` twice in source (renders as 3,4 in markdown; the preflight insert renumbered only the one it replaced). No consumer parses the numbering. Promote to Fix only if a reader/agent is shown to rely on step numbers.
- **N2 — wildcard family `missing_files` names the literal pattern.** When the entire `security_missing_*_header` family is absent, `incomplete` reports `security_missing_*_header.csv` rather than the five expected filenames. Criterion 4's named scenarios (missing `images_all.csv`, missing `Dimensions` column) produce literal names correctly; the wildcard-absent case is real but unnamed in the criteria, and the output still identifies which handler's input is missing. Promote if a caller is shown to need the five literal names.
- **N3 — populated `rel` extraction is vacuously proven.** G2b `pagination_all.csv` has empty `rel="next"/"prev"` cells on all 57 rows; the replay asserts the file was read (transcript) and produces no gap, and the header pins the quoted column names, but no populated rel value is ever extracted in a recording. Deferred: the real-capture rule forbids a synthetic recording; evidence to promote = a real bundle with pagination links producing a `pagination` finding.
- **N4 — plan D8 text still says "≥1 pagination finding carrying rel evidence"** while the shipped test asserts transcript-read + zero findings (bundle reality discovered during capture, documented in report.md). Internal doc drift in the leaf's own plan; no behavior or criterion gap.

## Verdict

`nits` — all five done-criteria proven on recorded evidence, checks green, no realistic-source defect found.
