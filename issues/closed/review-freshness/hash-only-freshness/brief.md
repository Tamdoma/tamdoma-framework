# Brief: hash-only-freshness

## What

- `.claude/skills/_shared/libraries/satellite-review-records.ts`: `ReviewFreshness` becomes `"fresh" | "missing" | "stale"`. `reviewFreshness` and `reviewFreshnessSync` no longer return early on `result.result === "fail"`. Both always compare the recorded build-record, dist-tree and capture-manifest hashes, then every compared-peer capture manifest, for passed and failed reviews alike.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` `verifyRenderedReview`: an affected site halts `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE` on `missing`/`stale` whatever its verdict, and a current review, passed or failed, continues to the menu-open check and the merge as today. A peer halts `PEER_REVIEW_STALE` when its review is not `fresh`, with the freshness word in the detail; a current failed peer then halts `PEER_REVIEW_STALE` with detail `peer review failed` and never reaches the menu-open check, pair coverage or `mergeReviewFindings`.
- `.claude/workflow/scripts/check-satellite-live-replay.ts` `checkReview`: after the existing hash checks, a `review_results` entry whose `result` is not `pass` fails `review-failed`.
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` `applyFixture`: a new mutate kind sets the named `review_results` entry's `result` to `fail` in the `gates[2]` envelope and refreshes `gates[2].repairs_sha256`, mirroring the `review-envelope` kind, because `checkGates` rejects an envelope edited without that refresh as `shape-invalid` before `checkReview` runs. (B,C)
- `.claude/skills/cast-satellite-status-report`: the freshness union in `scripts/lib/state-types.ts` and the freshness enum in `data/network-state.schema.json` lose `failed`.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` Process step 3 describes the new behaviour.

## Why

Tamdoma/tamdoma-framework#349: after all ten sites of network `sun-aesthetic-2026-q4` were rebuilt on renderer 1.8.5 following failed reviews of their 1.8.4 builds, rendered-review-verify did not halt `SITE_REVIEW_STALE`. It merged the old findings and halted `PAGE_CONTENT_REPAIR_REQUIRED` for a defect the rebuild had fixed, because `reviewFreshness` returned `failed` before comparing any hash, and `failed` also meant "current".

## Done-criteria

1. `reviewFreshness` and `reviewFreshnessSync` return `stale` for a `fail` review whose dist bytes, build record or capture manifest changed after the review, and for a `fail` review whose compared peer's capture manifest changed or is missing; they return `fresh` for a `fail` review whose hashes all match, and `missing` when the review file is absent. Proven by the leaf's own tests in `bun test .claude/skills/_shared/libraries/satellite-review-records.test.ts`, red before the change for the failed-and-drifted cases.
2. Running rendered-review-verify on a network whose affected site has a `fail` review and a rebuilt dist halts `SITE_REVIEW_STALE` naming that site and writes no `repairs.json`; an affected site with a current `fail` review still gets its repair entries. Proven by the leaf's own cases in `bun run test:audit-satellite-network`, red before the change for the drifted case.
3. A peer whose current review is `fail` halts `PEER_REVIEW_STALE` with detail `peer review failed`, and a peer whose `fail` review is stale halts `PEER_REVIEW_STALE` with detail `peer review stale`; neither produces a repair entry. Proven by the same command.
4. `check-satellite-live-replay.ts` prints `{"pass":false,"failure":"review-failed"}` for a receipt whose `review_results` entry is `fail` with hashes matching the files on disk. Proven by a `review-failed` fixture run by `bun test .claude/hooks/tests/check-satellite-live-replay.test.ts`.
5. The status report shows Result `fail` and Freshness `stale` for a failed review whose dist changed after the review, and its gathered state validates against `network-state.schema.json`. Proven by the leaf's own case in `bun run test:cast-satellite-status-report`.
