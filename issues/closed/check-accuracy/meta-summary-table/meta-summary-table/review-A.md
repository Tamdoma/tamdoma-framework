# Review A: meta-summary-table

Base `96edc7a12`, reviewed head `0c6776035`. Diff: `meta-mapping.js` (3 decisions), `meta-slice.md` (contract line), `meta-content-coverage.test.ts` (5 planned tests, committed red-first at `23b290e2d`).

## Findings

### Plan conformance

- D1: `splitMarkdownRow` rewritten as an escape-aware scan. `\|` yields a literal `|`; `\\` yields `\` so `\\|` still terminates the cell; a trailing lone `\` passes through unchanged. Matches the plan.
- D2: `normalizeRouteKey` strips one pair of surrounding backticks (`/^`|`$/g`) before fragment/slash/lowercase/trailing-slash handling. Route keys for summary cells, detail `url` values and consumer lookups all pass through this function, so the fix covers both surfaces in one place.
- D3: `parsePageMappingTables.commit` now returns without `records.set` when the normalized route key has no summary row. Enrichment (`primary_keyword` overwrite, title/description fallback for empty summary cells) is preserved verbatim for held routes. Membership is owned solely by the summary table.
- D5: `meta-slice.md` gained the contract line exactly as decided.
- D4 verified independently: `grep` confirms `meta-mapping.js` importers are `meta-plan-summary.js`, `test/meta-content-coverage.test.ts`, `scripts/test-meta-content-coverage-cases.ts` — no caller relies on detail-only rows.

### Criterion coverage vs tests

- C1 (escaped pipe): dedicated synthetic test, red at `23b290e2d` (title truncated to `Drain Cleaning \`), green at `0c6776035`.
- C2 (one row per summary row, enrichment): recorded-fixture test through `meta-plan-summary.js` for all three recordings, asserts route set, non-empty enriched fields, and absence of MISSING/DUPLICATE violations.
- C3 (unlisted detail block): synthetic orphan block; was size 5 with `/orphan`, now 4 and absent.
- C4 (backticked route): was size 5 with a split key, now 4 with `/contact` enriched.
- C5 (removed summary row): was 4 rows with `/contact` resurrected, now 3 and absent.

Every done-criterion has a proof at the real boundary; no criterion relies on a helper-only observation.

### Correctness notes

- Ordering safe: `parseQuickReferenceTable` fully populates `records` before `parsePageMappingTables` runs, so the membership check sees every summary row.
- Detail blocks without a `url` field still cannot commit (`!current.route` guard retained).
- Escape handling applies uniformly to all rows (summary, detail `Field | Value | Notes`, footer tables). Unescaping `\x` → `x` for arbitrary `x` is the standard markdown escape rule and matches the plan's mechanism statement; `cleanFieldName` still resolves `**URL**` etc.
- Behavior change for mappings with no summary table: detail blocks now produce zero rows (previously they produced rows). This is the intended consequence of D3 — the summary table owns membership — and no importer or doc declares the old shape.

### Docs

- Changed behavior surfaces in `meta-slice.md`, updated. No other doc describes the parser (checked `dev-build-astro`, `test-audit-technical-seo`, `write-review-copy`, `_template` SKILL.md — path/ownership mentions only). No AREA.md in the diff.

### Checks

- `akrogon verify` green on `0c6776035` (`verify cheap: 0`, leaf green). 8/8 tests pass in `check-impl-meta-content-coverage-...log`.
- `Test-Change:` trailer present on the test commit for the extended existing file.

## Verdict: ready
