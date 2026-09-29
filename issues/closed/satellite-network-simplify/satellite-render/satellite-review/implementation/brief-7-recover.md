# Brief-7 recover: rewrite lost audit runner cases

## 1. Goal

Restore the `test-audit-satellite-network/test/run-fixtures.ts` cases that brief-2, brief-3, and brief-4 added and a later worker clobobbered. Production code is intact and green; only runner cases are missing (current 82 pass, expected about 110). Covers plan criteria 1, 2, 6, 7, 8, 9, 12, 13, 16 test halves. No production-code changes.

## 2. Numbered acceptance criteria

1. Prep cases (brief-2, exact code in `.temp/satellite-review-brief-2/tracked.diff` from its `run-fixtures.ts` hunk): prep capture plus manifest shape, 23-site split into 3 handoffs plus reprep freshness plus `review_only`, sitemap-page-missing halt, `BROWSER_UNAVAILABLE` propagation, real-Chrome smoke (gated), inject-context mapping plus pins plus 11-cap. Re-apply the diff hunk adapted to the current file (same helpers `writeReviewNetwork`, `reviewNet`, `cleanupReviewNets`; keep the `SATELLITE_REVIEW_CAPTURE_STUB=1` seam).
2. Repair plus gate cases (brief-3, per its report at `.temp/satellite-review-brief-3/report.md`): 5 `apply-review-repair` halt paths plus assignment-write ordering; gate accept with one repair entry per site and correct `review_results` plus `p2_coverage`; halt cases `ASSIGNMENT_CONFLICT`, `PEER_REVIEW_STALE`, `P2_COVERAGE_MISSING` (names both sites, kind, region), stale-without-repair no-file, missing-review no-file — each asserting no `repairs.json` written. (`RENDERED_MODULE_DEFECT`, `page_content`, unknown-kind already exist from brief-5; do not duplicate.)
3. Dispatch plus passthrough (brief-3): seeded P2 fail flows gate1 envelope to real `batch-lane.ts repair` spawn to emulated worker rewrite to recapture to gate2 empty envelope with peers reviews byte-identical; `parseReviewEnvelope` rejects malformed domain keys; `advance-phase --from network-review-verify --gate-handoff` accepts failed and accepted-empty envelopes keeping `review_results` plus `p2_coverage` byte-identical and refuses malformed C3.
4. Metric plus calibration (brief-4): synthetic DOM identical scores 1, disjoint scores 0, chrome and main scored separately; 4-site duplicated vs differentiated advisory plus exact values; `2.0.0` and `3.0.0` payloads accepted with empty advisory; calibration arithmetic on a synthetic labelled set (FP/FN per method and shingle size).
5. Cycle scoping (brief-3): three-site fixture with open cycle for site-1 — prep captures and reviews only site-1, peers bytes unchanged, site-1 P2 names both peers with capture hashes, `p2_coverage` lists every pair, peer capture change halts `PEER_REVIEW_STALE`, `compared_with` omitting site-3 halts `P2_COVERAGE_MISSING`, no-cycle network reviews every site.
6. Full `bun run test:audit-satellite-network` passes with zero failures and the count rises by at least 25 over the current 82. `test:satellite-fixture-network` still passes (no fixture changes needed).

## 3. Read-first list

- `.temp/satellite-review-brief-2/tracked.diff` (`run-fixtures.ts` hunk is the brief-2 source of truth)
- `.temp/satellite-review-brief-3/report.md` and `.temp/satellite-review-brief-4/report.md` (case inventories)
- Live production code (import, do not modify): `scripts/prepare-rendered-review.ts`, `scripts/verify-rendered-review.ts`, `scripts/network-near-similarity.ts`, `scripts/calibrate-similarity.ts`, `dev-render-satellite/scripts/apply-review-repair.ts`, `_shared/libraries/satellite-review-records.ts`, `_shared/libraries/satellite-site-capture.ts`
- Current `test-audit-satellite-network/test/run-fixtures.ts` (brief-5 `REVIEW_GAP_NETWORK` helpers at line 1210+, reuse its style)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Edit only `test-audit-satellite-network/test/run-fixtures.ts`: add helpers plus cases for criteria 1-5 in the file's HEAD style (2-space indent, single quotes). Reuse brief-5 `REVIEW_GAP_NETWORK` scaffolding where it fits; add brief-2 `writeReviewNetwork` family beside it (rename on collision, do not fork behavior).
- Key signatures: `prepareRenderedReview(networkId)` from `scripts/prepare-rendered-review.ts`; `verifyRenderedReview(networkId, gateHandoffPath)` from `scripts/verify-rendered-review.ts`; `nearSimilarity(left, right, method, size)` and `advisoryPairs(payloads)` from `scripts/network-near-similarity.ts`; `calibrateCandidates(pairs, candidates)` from `scripts/calibrate-similarity.ts`; `writeSiteReview`, `parseReviewEnvelope`, `reviewFreshness` from the records module; `captureSite(siteRoot, browserOrNull)` stub seam with null.
- `SATELLITE_REVIEW_CAPTURE_STUB=1` skips browser plus server in prep tests; one gated real-Chrome smoke case stays (skip gracefully when Chrome is absent, fail when present-but-broken).
- Red then green per case group where the production path allows it (halt-code typo probe, then real assertion).

## 5. Do-not, reasons and exceptions

- Do not modify any production file: all brief-1..5 production code is landed and reviewed scope is tests only. Exception: none.
- Do not duplicate the 5 brief-5 negatives: they already pass. Exception: none.
- Do not run any formatter or `--write` fixer: hand-match file style. Exception: none.
- Do not touch `bun.lock` or `package.json`. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: tests only, no duplicates, no formatters, no lockfile; mismatch over silent change.

## 6. Ordered steps

1. Prep cases (criterion 1): re-apply brief-2 hunk adapted, run runner green.
2. Gate plus halt cases (criterion 2): write repair and gate cases, run green.
3. Dispatch plus passthrough (criterion 3): write flow cases with real `batch-lane` spawn, run green.
4. Metric plus calibration (criterion 4): write advisory cases, run green.
5. Cycle scoping (criterion 5): write cycle cases, run green.
6. Run section 7 command; repair within this brief only.

Advisory size: about 1 file and under 24 turns; beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted runner output (before and after counts) and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
