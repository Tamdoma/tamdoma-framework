# Slot B review

Date: 2026-10-22. Phase: check.review. Verdict: ready.

Base: `6a8e5a85b1857af3478ec38929567ba221ee7be7`.
Reviewed head: `4a579e31bf1518e7e51631661a5745365ff64a89`.

No Fixes, Nits or operator actions. Debate is disabled, so no positions-B or rebuttal-B artifacts are expected. Reviewed blind, without reading slot A's review.

## Contract and scope

The first guard-log occurrence supplies each capture's order. Repeated guard lines retain their first position while phase still comes from the last line. Guardless captures sort last by file name and add `no-guard-line`; timestamps remain capture mtimes. Refusal classification, archive behavior, linking and round counting are unchanged.

Traced the live source: trial-segment-guard.ts appends the Skill record before returning allow or deny. run-satellite-live-replay.ts passes that log to collectAttempts during polling and final collection, then consumes attempts through buildLedger, judgeProbe and countRounds and records incomplete evidence in the receipt. Cadence capture only names the guard as capture machinery. This matches D1-D6 and the design exclusions.

Opened docs/reference-index.md, the workflow and hooks AREA entry points, and the ledger's behavior comment. The changed ordering is documented in that comment. No other documented behavior changed. No AREA.md or index changes occur in the diff.

## Test changes

The only `Test-Change:` trailer in base..HEAD is on `842c1a2ab483b3d58d79b6538e2cf6cda77980b5`:

> Test-Change: .claude/hooks/tests/satellite-trial-ledger.test.ts design trial-append-order: collectAttempts orders by guard-log position, so tests asserting incomplete lists or order need the guard lines the real trial writes

Accepted against the brief's guard-order outcome, the design's guard evidence contract and the actual guard append site. Existing assertions are retained. The four fixture changes supply the guard records now required by the contract, and the reordered fixture setup states call order explicitly. The new test checks tied and inverted mtimes, buildLedger order, unchanged Attempt.at and missing-guard evidence. The existing repair/rerun case remains unmodified and checks both the repair link and one counted round. No planned command, test or runner was skipped, filtered or disabled. No proof-command correction occurred.

## Verification evidence

Read the kept logs with `akrogon log`. Paths below are relative to this leaf.

1. E1: `check criterion-2-3-ledger-order: 1 implementation/check-criterion-2-3-ledger-order-1792696110661-2345349.log`. Before product change: 13 pass, 1 fail, with mtime order tu-1, tu-2, tu-3 instead of guard order tu-2, tu-3, tu-1. This demonstrates the new test catches the original ordering defect.
2. E2: `check criterion-2-3-ledger-order: 0 implementation/check-criterion-2-3-ledger-order-1792696186519-2357296.log`. On reviewed head: 14 pass. Covers DC2/DC3 with explicit mtimes.
3. E3: `check criterion-1-repair-answers-gate: 0 implementation/check-criterion-1-repair-answers-gate-1792696189442-2357578.log`. On reviewed head: 10 pass, including the repair/rerun case for DC1. Its pre-change run passed because its mtimes are timing-dependent, as the plan and report disclose. E1 supplies deterministic red-before/green-after evidence for the ordering defect.
4. E4: `akrogon verify` recorded green at the reviewed head, with `check cheap: 0 implementation/check-cheap-1792696227202-2358268.log`. Read the log. The required check has current evidence. No changed tests or helpers postdate E2/E3, and no code changes follow verification, so no rerun is needed.
5. E5: `check review-b-inspect: 0 implementation/check-review-b-inspect-1792696279424-2370061.log` and `check review-b-contracts: 0 implementation/check-review-b-contracts-1792696300686-2371900.log`. Kept diff, clean worktree, commit/trailer inspection, test-path rule and live producer/consumer trace.

All three done-criteria have sufficient current evidence. No reusable Nit remains to record as a lesson.
