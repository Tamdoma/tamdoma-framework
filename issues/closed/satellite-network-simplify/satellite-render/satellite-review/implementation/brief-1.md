# Brief-1: records plus shared browser measure

## 1. Goal

Land the two foundations every later unit imports. Plan D1, D3, D8, D14 plus implementation notes (capture naming, payload version note for later). Covers checklist items 1 and 2.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/satellite-review-records.ts` exports the design API verbatim: `REVIEW_RECORD_SCHEMA_VERSION='1.0.0'`, `Evidence`, `P1Result`, `ReviewRegion`, `P2Comparison`, `P2Result`, `PairCoverage`, `ReviewFinding` (assignment, module_defect, page_content), `SiteReview`, `ReviewResult`, `RenderedReviewEnvelope`, `ReviewFreshness`, `siteReviewPath`, `writeSiteReview`, `parseSiteReview`, `parseReviewEnvelope`, `reviewFreshness`. `parseSiteReview` halts `SITE_REVIEW_INVALID` on unknown kind, missing evidence on a fail, and bad hashes. `parseReviewEnvelope` validates only `review_results` plus `p2_coverage`. `reviewFreshness` returns fresh, missing, stale, or failed against current record, dist, and capture bytes. Test: missing-field halt, unknown-kind halt, no-evidence fail rejected, freshness stale on changed dist.
2. `.claude/skills/_shared/libraries/page-measure.mjs` exports the browser launch plus measure functions moved out of `review-variants.mjs`: one headless Chrome launch per run, isolated `BROWSER_CORE_RUNTIME_DIR`, viewport loop over 360 and 1440, probe injection, PNG capture, measured JSON fields (overflow, console errors, failed requests, fonts, contrast sample). Missing browser halts `BROWSER_UNAVAILABLE` on stderr with non-zero exit and nothing written. Test: import from both callers, plus a no-browser halt test via empty PATH probe.
3. `review-variants.mjs` keeps its CLI (`--variants-dir`, `--plan`, `--out`) and `--self-test`, imports the shared module, and its self-test still passes unchanged.

## 3. Read-first list

- Plan D1, D2, D3, D8, D14 plus implementation notes capture naming in `../plan.md`
- Design `Site review and envelope` section in `../design.md` (copy the TS block verbatim)
- `.claude/skills/_shared/libraries/build-record.ts` (copy atomic write pattern)
- `.claude/skills/_shared/libraries/tree-hash.ts` (hash helper)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (move source; keep CLI shape)
- `.claude/browser-core/scripts/browser-core.mjs` (launch flags)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `_shared/libraries/satellite-review-records.ts`: `siteReviewPath(siteRoot)` returns `<siteRoot>/08-review/site-review.json`. `writeSiteReview` atomic. `parseSiteReview(siteRoot)` reads that path. `parseReviewEnvelope(networkRoot)` reads `<networkRoot>/08-review/repairs.json`, validates `review_results` entries (site_id, result, evidence_path, three hashes) and `p2_coverage` entries (sites tuple in config order, page_kind, region, covered_by). `reviewFreshness(siteRoot, result|null)`: missing when result null or file absent, failed when result fail, stale when any of build-record sha256, `treeHash(dist)`, capture manifest sha256 differs, else fresh. `PageKind` imported from `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`. `VariantSlot` imported from `dev-render-satellite/scripts/variant-assignment.ts`.
- New `_shared/libraries/satellite-review-records.test.ts` (bun:test), red then green.
- New `_shared/libraries/page-measure.mjs`: export `launchIsolatedBrowser()`, `capturePage(browser, url, width, pngPath)`, `measurePage(browser, url, width)` returning the current measured fields. Keep `PROBE_SNIPPET` behavior identical.
- Edit `review-variants.mjs`: replace inline launch plus measure with imports; keep server `serveStatic` call with probe transform, CLI parsing, and self-test paths.

## 5. Do-not, reasons and exceptions

- Do not change the design TS block field names or envelope paths: blueprint-route and live-replay read them verbatim. Exception: none.
- Do not validate C3 fields in `parseReviewEnvelope`: gate-repairs owns that boundary. Exception: none.
- Do not change measured field semantics or probe behavior: review judgment depends on identical evidence. Exception: none.
- Do not touch prep, gate, worker, metric, approval, or status files: later briefs own them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: verbatim API, no C3 validation, identical measure semantics, no later scope; mismatch over silent change.

## 6. Ordered steps

1. Records module (criterion 1): write failing tests for halt cases and freshness, then implement module green.
2. Shared measure (criterion 2): extract launch plus measure into `page-measure.mjs`, write import plus halt tests red/green.
3. Adopt in review-variants (criterion 3): swap to imports, run `--self-test` for evidence.
4. Run section 7 command; repair within this brief only.

Advisory size: about 4 files and under 16 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
