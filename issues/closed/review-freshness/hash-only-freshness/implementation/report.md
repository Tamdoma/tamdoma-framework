# Implementation report: hash-only-freshness

Base `fe67110ec` (AKROGON_BASE, unchanged — no upstream commits landed during the pass). Head `0e22cf1bf`. Delegated run: wave 1 (U1 records, U3 replay) in parallel, wave 2 (U2 gate, U4 status) after U1 landed. Worker worktrees removed.

## Changed files and reasons

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `ReviewFreshness` narrowed to `"fresh" | "missing" | "stale"`; both freshness functions drop the `fail` early return so recorded hashes and compared-peer manifests are always compared (D1, worker sa-1 `5362bc8d4` → `177cf0111`).
- `.claude/workflow/scripts/check-satellite-live-replay.ts` — `review_results` entry with `result !== 'pass'` fails `review-failed`, placed after all hash checks per design Q3a (worker sa-2 `9daf1bad2` → `522fad241`; A reordered it after `reviewFreshnessSync` in `a1f48592c` because the worker put it before, inverting the locked diagnosis order).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — peer branch: non-`fresh` halts `PEER_REVIEW_STALE` with the freshness word; a `fresh` peer whose review is `fail` halts `PEER_REVIEW_STALE` detail `peer review failed`, before menu-open evidence, coverage and merge (D2, worker sa-3 `331373227` → `43f7771a1`).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — Process step 3 rewritten for hash-only freshness and the `peer review failed` detail (D6, same commit).
- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` + `data/network-state.schema.json` — `failed` removed from the redeclared union and the enum (D4, worker sa-4 `04f583ce7` → `0e22cf1bf`).
- Tests committed at plan time (`817bdf5ef`): `satellite-review-records.test.ts`, `run-fixtures.ts` (audit + status), `check-satellite-live-replay.test.ts`, `review-failed.json`. No test written or edited during implement.
- Untouched as designed: `admin-satellite-approve/scripts/resolve-gate.ts` (`SATELLITE_APPROVAL_REVIEW_FAILING` precedes freshness, D5), `gather-network-state.ts`, `render-per-site-card.ts`.

## Commands run

- `check records-green: 0` — `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`, 32 pass on `177cf0111`.
- `check replay-green: 0` — `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`, 25 pass after the verdict-check reorder.
- `check failed-review-fixtures: 0` (sa-3) — targeted `--only "failed review"` cases pass.
- `check audit-satellite-network: 0` (sa-3) — suite green in worker worktree.
- `check test:cast-satellite-status-report: 0` (sa-4) — suite green in worker worktree.
- Final proof on committed head `0e22cf1bf` (rerun rule: worker heads differed from lane):
  - `check records-final: 0` — 32 pass.
  - `check replay-final: 0` — 25 pass (includes `review-failed.json` → `review-failed`).
  - `check audit-final: 0` — 166 fixture cases PASS incl. `gate halts SITE_REVIEW_STALE ... with a failed review`, both peer cases; bun:test 32 pass.
  - `check status-final: 0` — all cases pass incl. `REVIEW_STALE_MARKING` (Result `fail`, Freshness `stale`; `gatherNetworkState`'s `validateState` ran the schema check).
- `verify cheap: 0` — `akrogon verify` receipt on `0e22cf1bf`: `verify leaf 0e22cf1bfc: green`.
- `verify cheap` wall time ≈ 3 min (install lock + `framework:verify:cheap`).

## Criterion → proof map

1. `records-final` 32 pass: fail-fresh, fail-stale (dist, build record, capture manifest, compared-peer changed/missing), fail-missing arms all green on head.
2. `audit-final`: `gate halts SITE_REVIEW_STALE on capture drift for an affected site with a failed review` PASS — halts `SITE_REVIEW_STALE` naming `site-1`, no `repairs.json`; `rendered-review gate accepts failing reviews into one repair entry per site` still PASS.
3. `audit-final`: `peer ... naming failed` and `peer ... naming stale` PASS with no envelope written.
4. `replay-final`: `review-failed.json` yields `{"pass":false,"failure":"review-failed"}`.
5. `status-final`: `REVIEW_STALE_MARKING` PASS — `<dd>fail</dd>` + `<dd>stale</dd>` and `gatherNetworkState` returns a state that passed `validateState` against `network-state.schema.json`.

## Known limitations / unverified criteria

None known; all five done-criteria verified on the committed head. No slow or live runs; no credentials required.

## check.fix repair — 2026-10-21

Review-B F1 (handed to A): criterion 2's gate case rebuilt nothing — it appended to the capture manifest, bypassing `STALE_PAYLOAD_DETECTED`; the named outcome (failed review → rebuilt dist → `SITE_REVIEW_STALE`, no envelope) was unproven.

Refresh: prior base `fe67110ec`, prior head `583eaa7c5`; rebased onto new main `aa152acf` (7 commits replayed clean; `reviewFreshness` was refactored on new main, so the repaired `if (result.result === 'fail') return 'failed'` shape reads `return 'fresh'` when reproducing the break). New head `4738cadd0`.

Repair commit `4738cadd0` (test file only, `Test-Change:` trailer): new case `gate halts SITE_REVIEW_STALE for an affected site whose failed review predates a rebuild` in `run-fixtures.ts` — appends `<!-- rebuilt -->` to site-1 `dist/index.html`, rewrites the build record (`renderer_version 1.0.1`, new dist hash), re-runs `captureSite(siteRoot, null)` and regenerates `per-site-comparison-payload.json` + favicon triple via the existing `buildPayload`/`payloadFavicon`/`currentBuildInputHashes` helpers, so `rerunComparison` and `verifyPayloadFreshness` pass and the review freshness check is reached. `expectVerifyHalt` mutate param widened to `void | Promise<void>` and awaited (helper only; no existing case changes). No product diff.

Red-before evidence (`check rebuilt-red: 1` implementation/check-rebuilt-red-1792605135828-156538.log): against a deliberate break restoring the failed-verdict short-circuit in `reviewFreshness`, the case halts `SITE_REVIEW_STALE: site=site-2` instead of site-1 — site-2 drifts because the rewritten manifest no longer matches site-2's recorded `compared_with`, the mechanism B cited.

Proofs on head `4738cadd0` (rebase moved every input; all criterion proofs rerun):
- `check audit-fix: 0` implementation/check-audit-fix-1792605210710-157506.log — 169 fixture PASS incl. the rebuild case (line 152), 32 bun:test pass, 0 fail.
- `check records-fix: 0` — 32 pass.
- `check replay-fix: 0` — 25 pass incl. `review-failed.json`.
- `check status-fix: 0` — `REVIEW_STALE_MARKING` PASS.
- `verify cheap: 0` implementation/check-cheap-1792605265360-173601.log — `verify leaf 4738cadd0daad7b8104404c62c6745ce839d6141: green`.

Criterion → proof map corrected: criterion 2 is now proven by the rebuild case (`audit-fix` line 152), not the capture-drift case; criteria 1/3/4/5 keep their proof commands on the new head. Review-A F1 was already repaired by B in `73acf3d27`; A's Nit (replay-checker docstring) deferred per verdicts. No operator actions; no criteria unverified.
