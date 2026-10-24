# Review B: hash-only-freshness

Date: 2026-10-21. Initial blind review, phase `check.review`.

Base: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd`.
Reviewed head: `0e22cf1bfc330c260a360cfcbaf2a79b8a315d59`.
Verdict: **fix**.

## Fixes

### F1: Criterion 2's rebuilt-dist gate outcome is not proven

Brief criterion 2 requires a failed affected review followed by a rebuilt dist to halt `SITE_REVIEW_STALE`, naming that site and writing no repairs envelope. The new gate case at `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:4114` instead appends whitespace to `08-review/capture/manifest.json`. The final audit log confirms that capture-drift case passed. No added gate case rebuilds or changes the dist. The report maps that different case to criterion 2 and declares every criterion verified.

This difference matters at the real gate boundary: `verifyRenderedReview` reruns network comparison before reading reviews. `audit-core.ts:1823` recomputes payload source hashes, including `dist_tree_hash` and `build_record_hash`, and rejects outdated payloads as `STALE_PAYLOAD_DETECTED`. A capture edit bypasses this interaction. The library's dist-drift test proves the freshness function but cannot prove the gate reaches that function after a rebuild. Thus the required rebuilt-dist outcome remains unverified, despite the green suite. This blocks against the named outcome in criterion 2, not a hypothetical source or a preferred test style.

Add the missing rebuilt-dist scenario using the existing staged-network harness, with current comparison payloads representing the rebuilt artifacts and the failed review still bound to the old build. Show that it halts `SITE_REVIEW_STALE` for the affected site and leaves no `repairs.json`, red before the product change and green after. Run `bun run test:audit-satellite-network` after the final fixture change and correct the report's proof mapping. The existing `stageReviewNetwork`, build-record writer, `buildPayload` and gate harness supply the machinery. This is a missing criterion case for A under the repair split, not missing proof machinery.

Evidence: `check review-B-proof-context: 0 .../implementation/check-review-B-proof-context-1792604582690-4030957.log` contains the staging helper and comparison freshness path. `check review-B-proof-audit: 0 .../implementation/check-review-B-proof-audit-1792604604202-4055327.log` reads back the red and final audit logs and identifies the actual capture-drift case.

## Review and verification

The product diff follows D1–D6: both freshness functions remove the verdict shortcut, the peer gate checks freshness before verdict, replay checks verdict after hashes, and the status union/schema narrow together. Approval still rejects a failed envelope entry before freshness. Reviewed all freshness callers. The changed phase document accurately describes the new branches. No AREA.md files or lesson removals occur in the diff. Debate is `no`, so no B positions or rebuttal artifacts are expected. No operator actions or Nits.

Read back the kept proof logs through `akrogon log`. Existing evidence is current relative to the unchanged test commit and product head, so no checks were repeated. The planned commands were not disabled or filtered in the final runs. The full replay suite includes the planned named fixture. The recorded cheap check is green. No separate proof-command correction is recorded that establishes the missing rebuilt-dist scenario.

- `check records-final: 0 implementation/check-records-final-1792604420249-3929591.log`: 32 pass, including async/sync failed-review own and peer drift. Its red counterpart records five failures receiving `failed` instead of fresh/stale.
- `check replay-final: 0 implementation/check-replay-final-1792604421093-3929724.log`: 25 pass, including `review-failed.json`. Red counterpart diagnoses `review-hash-mismatch` instead.
- `check audit-final: 0 implementation/check-audit-final-1792604482504-3930340.log`: current failed affected repairs, capture-drift affected halt, both failed-peer halts, and 32 bun tests pass. Red counterpart fails the affected capture-drift and stale-peer cases.
- `check status-final: 0 implementation/check-status-final-1792604487304-3955684.log`: failed/stale status rendering and gathered schema validation pass. Red counterpart fails `REVIEW_STALE_MARKING`.
- `check cheap: 0 implementation/check-cheap-1792604522018-3956929.log`: configured check from the implementation's `akrogon verify` run.

All relative evidence paths above are under this leaf. Read-back summaries: `check review-B-log-summary: 0 implementation/check-review-B-log-summary-1792604594074-4041783.log` and `check review-B-proof-audit: 0 implementation/check-review-B-proof-audit-1792604604202-4055327.log`. The initial `review-B-proof-readback` helper received no script stdin and produced no evidence; it is not relied upon.

## Test-Change trailers

The only trailers in base..HEAD are in `817bdf5ef2e75777de5eaaa4d92770397b939269`:

- `.claude/skills/_shared/libraries/satellite-review-records.test.ts`: criterion 1, replacing verdict-based freshness with own/peer hash checks. The changed old expectation is expressly authorized by the design.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: criteria 2–3, affected capture drift and failed/stale peers. Additions are valid, but do not establish criterion 2's rebuilt-dist result (F1).
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: criterion 5, failed/stale rendering. Changing the former pass/stale fixture to fail/stale is explicitly planned and grounded in that outcome.
- `.claude/hooks/tests/check-satellite-live-replay.test.ts`: criterion 4, matching-hash failed envelope fixture and gate-envelope hash refresh. Valid source and reason.

Applied the installed `src/test-files.ts` path rule. The new `review-failed.json` fixture is an addition, not a changed old test requiring a trailer. No existing regression assertion is removed without a cited brief/design outcome.

## check.repair — 2026-10-21

Read both initial reviews on head `0e22cf1bfc330c260a360cfcbaf2a79b8a315d59`. References below distinguish review-A F1 (comment) from review-B F1 (missing proof).

Repaired review-A F1 in commit `583eaa7c5309f9dc7d15218142ccd7108092bc79`. Before: the comment claimed a build-record edit leaves site-1 fresh. After: it explains that the stale case omits peers from site-1's review, so the actual site-2 capture-manifest edit leaves site-1 fresh. Only those two comment lines changed. No expectations, executable code or fixture data changed. The commit carries the required `Test-Change:` trailer citing review-A F1.

Before/after evidence, read back with `akrogon log`:

- `check repair-B-before: 0 implementation/check-repair-B-before-1792604700398-4133672.log` records the incorrect comment, actual mutation and clean starting head.
- `check repair-B-comment: 0 implementation/check-repair-B-comment-1792604711716-4141405.log` records the two-line correction and commit.
- `check repair-B-audit: 0 implementation/check-repair-B-audit-1792604779241-4143172.log` runs the configured setup under the install lock, then the planned `bun run test:audit-satellite-network` on the repair commit. All fixture cases and 32 Bun tests pass, including current/stale failed-peer cases and the existing affected capture-drift case. This does not resolve review-B F1.
- `verify cheap: 0 implementation/check-cheap-1792604835110-3366.log`; `akrogon verify` reports `verify leaf 583eaa7c5309f9dc7d15218142ccd7108092bc79: green`. Read-back and clean worktree evidence: `check repair-B-final-evidence: 0 implementation/check-repair-B-final-evidence-1792604857370-80475.log`.

The audit proof was rerun because its test file changed. Criteria 1, 4 and 5 retain their prior green evidence because their executable inputs, tests, helpers and configuration did not change. No merge checks or live actions ran. No operator actions. Review-A N1 remains deferred as recorded by A; this pass changes no adjacent header documentation.

### Handed to A

- Review-B F1: criterion 2 lacks the rebuilt-dist case, which the existing `run-fixtures.ts` staged-network harness, build-record writer and `buildPayload` can run. Add the failed-review → rebuilt-dist scenario with refreshed comparison payloads and unchanged old review, prove `SITE_REVIEW_STALE` names the affected site with no envelope, record red-before/green-after, rerun the planned audit suite after the final case change and correct the report mapping. Exception: the check-issue repair rule assigns a criterion's missing case using existing machinery to A. No machinery is absent and no product defect was demonstrated by this finding.

Next requested phase: `check.fix` for A to supply the missing criterion proof.

## check.review re-check — 2026-10-21

Verdict: **ready**. Both initial Fixes are resolved. No new Fixes, Nits or operator actions held by B.

Prior base/head: `fe67110eca45caaba9eda40035c46c2fa7b7d4bd` / `583eaa7c5309f9dc7d15218142ccd7108092bc79` (includes B's comment repair).
Handed-off base/head: `aa152acfca91d39e8a6784ca3b981d8bb5b141c5` / `4738cadd0daad7b8104404c62c6745ce839d6141`.

Computed `git range-diff fe67110eca45caaba9eda40035c46c2fa7b7d4bd..583eaa7c5309f9dc7d15218142ccd7108092bc79 aa152acfca91d39e8a6784ca3b981d8bb5b141c5..4738cadd0daad7b8104404c62c6745ce839d6141`. All seven prior commits match unchanged; only `4738cadd0` is added. Reviewed that repair, including the awaited async mutation helper. Main's commits were excluded from repair review. Evidence, read back with `akrogon log`: `check recheck-B-range: 0 implementation/check-recheck-B-range-1792605296257-202180.log`.

Review-B F1 is resolved: the new case edits dist bytes, rewrites the build record, recaptures and regenerates the comparison payload while retaining the old failed review. Comparison succeeds, then the gate halts `SITE_REVIEW_STALE` for site-1. The existing helper also asserts no repairs envelope and cleans up in `finally`. The deliberate restored failed-verdict shortcut makes the same case red by incorrectly reaching site-2. This exercises the missing rebuild interaction and detects the original shortcut mechanism. Review-A F1 remains fixed in rebased commit `73acf3d27`.

Read back all current proof logs with `akrogon log`:

- `check rebuilt-red: 1 implementation/check-rebuilt-red-1792605135828-156538.log`: the new rebuild case fails under the deliberately restored shortcut, naming site-2 instead of site-1.
- `check audit-fix: 0 implementation/check-audit-fix-1792605210710-157506.log`: the new rebuild case, affected failed-review repair entries, both peer cases and all other fixtures pass; 32 Bun tests pass.
- `check records-fix: 0 implementation/check-records-fix-1792605229868-172772.log`: 32 pass.
- `check replay-fix: 0 implementation/check-replay-fix-1792605230708-172847.log`: 25 pass, including `review-failed.json`.
- `check status-fix: 0 implementation/check-status-fix-1792605232135-173295.log`: all cases pass, including `REVIEW_STALE_MARKING`.
- `verify cheap: 0 implementation/check-cheap-1792605265360-173601.log`: configured check is green on the handed-off head, as recorded by `akrogon verify` in the report.

The report now maps criterion 2 to the rebuild case. Final proofs run after the latest test/helper change and all planned suites run without filtering. Existing current evidence suffices, so no tests were repeated during re-check. No documented product behavior changed in this repair; the phase document still matches. No AREA.md or lesson deletion is introduced.

Additional `Test-Change:` trailers since initial review: `73acf3d27` cites review-A F1 for the comment correction, and `4738cadd0` cites review-B F1 for the added rebuild case and async helper, both naming `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. Both are justified by the findings. Existing expectations are preserved. Earlier trailers retain their judgments under the unchanged replayed commits.

Clean worktree and saved head confirmed by `check recheck-B-saved: 0 implementation/check-recheck-B-saved-1792605316549-228808.log`, read back with `akrogon log`. No outstanding handoff remains. Requesting `merge`.
