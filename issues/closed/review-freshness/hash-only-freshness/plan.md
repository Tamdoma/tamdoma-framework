# Plan: hash-only-freshness

Slot A synthesis, debate `no`. Sources: leaf brief, locked design (freshness-verdict 1a/2b/3a), standing design, live checkout. Fixes Tamdoma/tamdoma-framework#349.

## Decisions

- D1 (1a): `ReviewFreshness` becomes `"fresh" | "missing" | "stale"`. `reviewFreshness` and `reviewFreshnessSync` drop the `result.result === "fail"` early return and always compare build-record, dist-tree and capture-manifest hashes, then every `compared_with` peer capture manifest, identical for pass and fail. Callers read the verdict from `result.result`.
- D2 (2b): In `verifyRenderedReview`, the peer branch runs freshness first: any non-`fresh` freshness halts `PEER_REVIEW_STALE` with the freshness word in detail (`site=<id>: peer review stale`). Then a `fresh` peer whose `review.result === "fail"` halts `PEER_REVIEW_STALE` with detail `peer review failed`, never reaching `requireMenuOpenEvidence` (peers are exempt anyway), pair coverage or `mergeReviewFindings`. The affected branch is unchanged except `failed` can no longer appear: `missing`/`stale` halt `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`, `fresh` (pass or fail) continues to `requireMenuOpenEvidence` and the merge, which already keys on `review.result`.
- D3 (3a): `checkReview` in `check-satellite-live-replay.ts` gains `if (result.result !== 'pass') return fail('review-failed')` after the existing per-entry hash checks (entry-vs-review fields and `reviewFreshnessSync`). One new named fixture. Standing dissent B noted (keep `review-hash-mismatch`); rejected per 3a because the fixture's hashes match on disk and the harm was a wrong-cause diagnosis.
- D4: `failed` is deleted from the freshness union everywhere it is declared: `satellite-review-records.ts` `ReviewFreshness`, `cast-satellite-status-report/scripts/lib/state-types.ts` `SiteReviewBlock.freshness`, `cast-satellite-status-report/data/network-state.schema.json` `review.freshness` enum. TypeScript does not reach the redeclared union, the JSON enum or string compares; a repo grep of the literal `failed` over the touched skills and the replay script is part of verification.
- D5: `assertReviewedBuilds` (`admin-satellite-approve/scripts/resolve-gate.ts`) stays untouched: it throws `SATELLITE_APPROVAL_REVIEW_FAILING` on `result !== 'pass'` before calling `reviewFreshness`, so a failed review remains unapprovable and its `Map<string,string>` needs no edit.
- D6: Phase doc `rendered-review-verify.md` Process step 3 is rewritten to state hash-only freshness for both branches and the `peer review failed` detail for a current failed peer. No other doc carries the `failed` freshness word (checked SKILL.md files).

## Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `ReviewFreshness`, `reviewFreshness`, `reviewFreshnessSync`, `comparedPeerHashes`, `peerManifestsFresh`
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — existing freshness cases to extend
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `verifyRenderedReview` freshness/peer branches, `mergeReviewFindings`
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `stageReviewNetwork`, `writeFreshSiteReview`, `expectVerifyHalt`, cycle fixtures
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — Process step 3
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — `checkReview`
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` — `applyFixture`, `review-envelope` mutate kind
- `.claude/workflow/scripts/fixtures/satellite-live-replay/` — named fixtures
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts`, `data/network-state.schema.json`, `scripts/gather-network-state.ts`, `scripts/render-per-site-card.ts`
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — `writeReviewEvidence`, `REVIEW_STALE_MARKING`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertReviewedBuilds` (verify-only, no edit)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites`

## Interfaces

- `reviewFreshness(siteRoot, result)` / `reviewFreshnessSync(siteRoot, result)` — signature unchanged; return type narrows to `"fresh" | "missing" | "stale"`.
- `verifyRenderedReview` halt surface: `PEER_REVIEW_STALE` detail text becomes `peer review <freshness>` or `peer review failed`; no new halt codes.
- `checkSatelliteLiveReplay` failure vocabulary adds `review-failed`.
- Fixture mutate kind `review-result-fail` in `applyFixture`; named fixture `review-failed.json`.

## Checklist

### Wave 1

- U1 `satellite-review-records` (owns `satellite-review-records.ts`, `satellite-review-records.test.ts`): D1 + D4 union. Tests for criterion 1. No shared test resource; nothing must land first.
- U3 `live-replay checker` (owns `check-satellite-live-replay.ts`, `check-satellite-live-replay.test.ts`, `fixtures/satellite-live-replay/review-failed.json`): D3. Self-contained; the `review-failed` check keys on the envelope entry, independent of the union change.

### Wave 2 (both need U1's freshness-without-failed landed)

- U2 `verify-rendered-review` (owns `verify-rendered-review.ts`, `run-fixtures.ts` new cases, `rendered-review-verify.md` step 3): D2 + D6. Tests for criteria 2 and 3. Depends on U1: its new cases are red while `failed` still masks drift.
- U4 `status-report freshness` (owns `state-types.ts` union, `network-state.schema.json` enum, `run-fixtures.ts` `REVIEW_STALE_MARKING` case): D4 + criterion 5. Depends on U1 for the same reason.

## Criteria proofs

| # | Criterion (observable result) | Boundary | Before → after | Failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | `reviewFreshness`/`reviewFreshnessSync` return `stale` for a fail review with drifted own/peer hashes, `fresh` when all match, `missing` when the file is absent | `satellite-review-records.ts` functions over tmpdir trees | `failed` returned before any hash compare → verdict blind to drift | drift after a failed review merged as current (bug #349) | `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` | seconds | rerun when the library or its test changes |
| 2 | Affected site with `fail` review + changed dist halts `SITE_REVIEW_STALE` naming it, no `repairs.json`; a current `fail` review still yields repair entries | `verifyRenderedReview` over a staged fixture network | merge halts `PAGE_CONTENT_REPAIR_REQUIRED` on merged findings → | #349 replayed: rebuilt site treated as reviewed | `bun run test:audit-satellite-network` | minutes | rerun when the gate or fixture network changes |
| 3 | Peer with current `fail` review halts `PEER_REVIEW_STALE` detail `peer review failed`; peer with stale `fail` halts detail `peer review stale`; no repair entries | same boundary, open-cycle network with out-of-cycle peer | `failed` freshness short-circuit hid the verdict split | a failed peer silently feeding pair coverage and merge | `bun run test:audit-satellite-network` | minutes | same as criterion 2 |
| 4 | Checker prints `{"pass":false,"failure":"review-failed"}` for an envelope `review_results` entry `fail` with hashes matching disk | `checkSatelliteLiveReplay` over the evidence-dir fixture, `review-result-fail` mutation | `reviewFreshnessSync` returns `failed` → `review-hash-mismatch` (wrong cause) | a diagnosis naming hash drift when hashes match | `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts --test-name-pattern 'review-failed'` | seconds | rerun when the checker or fixture spec changes |
| 5 | Status report shows Result `fail`, Freshness `stale` for a failed review whose dist changed; gathered state validates `network-state.schema.json` | `gatherNetworkState` + dry-run render over `writeReviewEvidence` fixture; `validateState` runs inside gather | freshness prints `failed` | union drift between gather output and schema | `bun run test:cast-satellite-status-report` | ~1 min | rerun when gather, union, schema or fixture changes |

No model or outside stages: the recorded-output rule does not apply; every proof is a local test at the real function/script boundary using existing harnesses. Slow-run naming: none.

### Planned red tests (committed on the leaf branch before product code)

- C1, `satellite-review-records.test.ts`: rewrite `reviewFreshness is failed on a fail result` → `is fresh on a current fail result` (asserts both async and sync; design: the review's recorded hashes bind to real files); add `is stale on a fail result` for dist / build-record / capture-manifest drift and for a changed or missing compared peer manifest; extend the existing `missing` test with a `fail` result arm.
- C2, `run-fixtures.ts`: `gate halts SITE_REVIEW_STALE on dist drift for an affected site with a failed review` — staged network, `site-1` review `fail` with a `page_content` finding, mutation appends to `site-1` dist; expects `SITE_REVIEW_STALE` + `site-1` + no envelope. The unaffected second half is already proven by `rendered-review gate accepts failing reviews into one repair entry per site`.
- C3, `run-fixtures.ts`: `peer fail` (current) and `peer fail + drift` (stale) cases under an open cycle scoped to `site-1`, expecting `PEER_REVIEW_STALE` + `site-2` + `failed`/`stale`. Drift probe is site-2's capture manifest (the only artifact not guarded by the comparison rerun's `source_artifact_hashes`) with `site-1` staged `comparePeers: []` so its own freshness is unaffected.
- C4, `check-satellite-live-replay.test.ts`: `review-result-fail` mutate kind mirroring `review-envelope` (sets `review_results[].result = 'fail'`, refreshes `gates[2].repairs_sha256`); fixture `review-failed.json`.
- C5, `run-fixtures.ts`: `REVIEW_STALE_MARKING` becomes the `fail` + `stale` variant asserting `<dd>fail</dd>` + `<dd>stale</dd>` and `sites[0].review` fields via `gatherNetworkState` (its `validateState` runs the schema check). `REVIEW_BLOCK_FAIL_EVIDENCE` already guards the current-fail render.

## Affected docs

- `rendered-review-verify.md` Process step 3 (this leaf).
- No agent or other human doc names `failed` freshness; `cast-satellite-status-report/SKILL.md` mentions freshness generically and stays unchanged.

## Verification notes

- Red evidence recorded beside each criterion below after `akrogon run-check` runs (filled in this pass).
- `assertReviewedBuilds` compiles unchanged against the narrowed union (D5).
- Final grep: literal `failed` in the four touched surfaces returns only unrelated status strings.

## Red evidence

All runs through `akrogon run-check`; `check <label>: <exit> <path>` lines cited.

- C1 — `check records-red: 1 .../check-records-red-1792603827133-3860254.log`: 5 fail, all `Received: "failed"` where `stale`/`fresh` expected — `is fresh on a fail result whose hashes all match`, `is stale on a fail result` for dist, build record, capture manifest and compared-peer manifest drift. The rewritten `missing` fail arm passed (ordering already correct).
- C2 — `check gate-red: 1 .../check-gate-red-1792603989559-3868689.log`: `gate halts SITE_REVIEW_STALE ... with a failed review` fails; observed `HALT: SITE_REVIEW_STALE: site=site-2` — site-1's failed review masked its own drift and the peer's drift surfaced instead (same wrong-site mask as #349).
- C3 — same log: `peer with a stale failed review halts PEER_REVIEW_STALE naming stale` fails; observed `HALT: PEER_REVIEW_STALE: site=site-2: peer review failed` — `failed` masked the drift word. `peer with a current failed review ... naming failed` passed at plan time: the observed outcome is identical before and after (green guard, not reproduction).
- C4 — `check replay-red: 1 .../check-replay-red-1792603872543-3862330.log`: `review-failed.json exits non-zero with review-failed` fails; observed `failure: "review-hash-mismatch"` for a `fail` entry with matching hashes.
- C5 — `check status-red: 1 .../check-status-red-1792603998558-3869242.log`: `REVIEW_STALE_MARKING` fails; the failed-and-drifted review renders `failed`, not `stale`.

## Implementation notes

- 2026-10-21 (check.fix, review-B F1): the criterion-2 proof-case name asserted a "rebuilt dist" but the committed case drifted the capture manifest, which bypasses the `rerunComparison`→`verifyPayloadFreshness` interaction criterion 2 exists to prove. Corrected criterion: the gate proof must rebuild the site's dist, build record, capture manifest and `per-site-comparison-payload.json` so the review check is reached with fresh payloads; the capture-drift case is retained as the adjacent drift arm. Case added in `run-fixtures.ts` under the check-issue repair split (A's missing-criterion case on the harness B named).
