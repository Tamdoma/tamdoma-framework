# Review B: suspended-stop-supersede

Date: 2026-11-01
Phase: check.review
Base: `96998448691a551a577187c5fa1bb36202e498c9`
Reviewed head: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`
Verdict: **ready**

## Findings

No Fixes, Nits, unresolved questions or operator actions.

Reviewed the complete two-file diff against brief criteria C1–C4, plan D1–D5 and the locked design. No product files were edited and no commits were made during review. The worktree was clean at the reviewed head.

- **F1:** The real SubagentStop producer calls `recordAgentStop` with its live background tasks and offer resolution. That function evaluates and appends the stored outcome in one locked mutation. Replay selects the last stop by array position, checks `noStartAfterStop` first, then trusts only `outcome === 'terminal'`. It neither passes the frozen shell snapshot into a new evaluation nor applies a timestamp cut on that branch.
- **F2:** A last suspended stop retains the existing `evaluateAgentStopBefore` and child-recovery path unchanged. The shared function's deferred and fork-completion callers still rebuild effort evidence and use the shared completer. The suspended caller still passes the ledger handback as `terminalEvidence`, preserving the completer's failure-report checks and normal progression.
- **F3:** Tests invoke the real replay and advance CLIs in the existing isolated fixture harness. The two-shell seed covers #514, the restart case refuses without completion, the existing running-shell case covers an unsuperseded suspension, and the equal-timestamp case observes the phase move. No existing regression test was deleted or weakened.

## Documentation and lessons

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/orchestrator/verification.md` and the completion/replay contract in `.claude/workflow/orchestrator/invoke-contract.md`. No documented behavior changed outside the script comments describing this repaired replay rule. The AREA entry's shared live-stop evaluation rule remains accurate. No AREA file changed, so no changed-AREA path listing is required.

Checked the cited ledger-order lesson in `learnings/history/2026-10-17-held-stop-event-order.md` against `noStartAfterStop` and the equal-timestamp proof. Checked the dependency-install lesson and the saved setup log. No lesson removal or new reusable Nit is present.

## Test-Change trailers

The target-to-head range contains these two trailers. The changed test path matches `src/test-files.ts` through both its `tests` segment and `.test.ts` basename.

1. `b4896f2f90d69174d6a528ccf1e2d3382a51d479`:

   `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts added three cases (terminal stop after suspended completes, start after terminal refuses, equal-at terminal supersedes); no existing expectation changed`

   Accepted. Adds the planned criterion cases without altering existing expectations, citing their purpose. The tests were committed before the product change.

2. `8bd243d3be2350e5c4bf008cf0270efac10d4ae5`:

   `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts corrected the equal-at case's expectation — the completed record is deleted with the departed phase (advance deletes departed records; real output: dispatches()[key] undefined after exit-0 completed), so the test asserts state.md phase a2 like criterion 1; no other expectation changed`

   Accepted. The cited real CLI output is preserved in `check-c4-equal-at-1793515779093-642865.log`: replay exited successfully and printed completion before the obsolete dispatch dereference threw. The correction checks criterion C4's actual completion outcome through phase `a2`. It changes only the newly added false expectation. Current proofs below postdate that correction and the final product commit.

## Verification evidence

Read the cited logs back with `akrogon log` using their absolute paths under this leaf's `implementation/`. Reused completed evidence on the unchanged head. No proof-command correction, runner/config change, skipped planned case, or disabled test was found. No additional test run was needed.

| Criterion | Planned command | Kept result |
|---|---|---|
| C1 | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "terminal stop after a suspended"` | `check c1-final: 0 implementation/check-c1-final-1793515825800-646819.log` — 1 pass |
| C2 | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "start after a terminal"` | `check c2-final: 0 implementation/check-c2-final-1793515825980-646916.log` — 1 pass |
| C3 | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "running shell stays unresolved"` | `check c3-final: 0 implementation/check-c3-final-1793515826156-647043.log` — 1 pass |
| C4 | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "equal-at terminal"` | `check c4-final: 0 implementation/check-c4-final-1793515826335-647134.log` — 1 pass |

Red-before evidence read back:

- C1: `check c1-terminal-supersede-red: 1 implementation/check-c1-terminal-supersede-red-1793515618080-638040.log` — real replay exit 1 where completion requires 0.
- C4: `check c4-equal-at-red: 1 implementation/check-c4-equal-at-red-1793515621819-638259.log` — same failure at the completion assertion, before the later corrected assertion.
- T2: `check t2-violation-red: 1 implementation/check-t2-violation-red-1793515674224-639682.log` — trusting before the restart guard makes C2 fail.
- T3: `check t3-violation-red: 1 implementation/check-t3-violation-red-1793515682316-639935.log` — trusting a suspended outcome makes C3 fail.
- T4: `check t4-violation-red: 1 implementation/check-t4-violation-red-1793515691338-640218.log` — a strict timestamp condition makes C4 fail at the completion assertion.

Current regression and configured verification evidence read back:

- `check phase-advance-replays-full-v2: 0 implementation/check-phase-advance-replays-full-v2-1793515841571-647285.log` — 45 pass, 0 fail, including all criterion cases and existing deferred/fork replay regressions.
- `check pruned-child-replay: 0 implementation/check-pruned-child-replay-1793515844129-650149.log` — 12 pass, 0 fail.
- `check cheap: 0 implementation/check-cheap-1793515864905-651300.log` — configured check from the reported green `akrogon verify` on the reviewed head. The log identifies the same base/head and includes successful hook typechecking. No merge suite was run by B.

The implementation report's planned commands, final test contents, proof ordering and configured verification agree. Initial relative-path log reads from the worktree could not resolve leaf-relative paths. Absolute authoritative paths resolved all evidence. A review inspection's unmatched `*verify*` listing was a navigation error, not a product check failure; the configured capture is named `check-cheap-*` and was read successfully.

## Merge attempt 6378501f-b2a5-4fe7-af01-7e6ec71a979b — 2026-11-01

Rebase target and recorded base: `96998448691a551a577187c5fa1bb36202e498c9`.
Applied top and tested head: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`.
The worktree matches that top and is clean. No fetch, rebase or repair was performed by B.

The command handed over red merge run `73ebfac2-ca19-418e-884f-bbf298bb9bdd`. Its receipt records the exact configured command `bun run framework:verify`, exit 1, with `implementation/check-verify-1793516305877-677575.log`. Read the receipt and log through `akrogon log`.

- **M1:** `test:satellite-update-discard` completed 50 tests with 46 pass and 4 fail. The failures are `discard envelope > repairs.json is deleted, restored review bytes equal the snapshot, and approve then fails envelope-invalid`, `approve --from-recorded-intent > approves on full match, consumes the intent in the same run, and a rerun is a no-op success`, `approve --from-recorded-intent > a failing re-review envelope refuses with the envelope error and leaves gate plus intent`, and `approve --from-recorded-intent > a cycle needing purchase caps refuses PURCHASE_CAPS_MISSING`. Representative output: `SATELLITE_APPROVAL_STALE_AUDIT: network_id=discard-fixture-2026-q4 completed_at=2026-10-01T12:00:00.000Z ttl_days=30`. The shared fixture writes that fixed date as readiness evidence while the approval CLI uses the actual date. On 2026-11-01 the stale-audit refusal preempts the intended assertions.
- **M2:** `test:remote-image` reports `[FAIL] no network attempts during build: GET /; GET /`. The preceding proxy-control leg intentionally injects a fetch and reports `CONNECT cdn.shopify.com:443`, which is expected to make that control's child exit 1. The normal subsequent runner's GET requests are the actual unexpected red. Both legs name their assertion `no network attempts during build`; judge the normal runner separately from its deliberate control.
- **M3:** Neither failure is caused by the leaf's diff: the two changed paths are the replay script and its dedicated CLI regression file, and neither is imported or invoked by these failing fixture paths. The discard source trace and remote-image runner/proxy control were read from the unchanged worktree. The required unchanged-head retry is `akrogon verify --attempt 6378501f-b2a5-4fe7-af01-7e6ec71a979b`, run `365c559e-a8f8-4161-bf0b-deaa23e2d9c6`.

GitHub report lookup attempts used the existing `gh` identity and returned HTTP 401 `Requires authentication`, including the one required retry. The exact lookups were `gh issue list -R Tamdoma/tamdoma-framework --state all --author @me --search "created:>=2026-10-30" --limit 30 --json number,title,state,body`, plus keyword searches `"discard stale audit"` and `"remote image proxy"` with `--state all --limit 8 --json number,title,state,body`. Evidence read back: `check merge-b-filing-lookups-retry: 1 implementation/check-merge-b-filing-lookups-retry-1793516381158-943751.log`. No report has been claimed created.

The unchanged-head retry completed red: `verify verify: 1 implementation/check-verify-1793516644386-923277.log`, run `365c559e-a8f8-4161-bf0b-deaa23e2d9c6`, exact command `bun run framework:verify`. Its completed log was read through `akrogon log`. The same four discard tests fail with the same stale-audit error. The normal remote-image runner reports `remote-image: all assertions passed`, and its command completes successfully. M2 is **inconsistent**, supported by the original red log and this green retry for that subcommand. It is not a demonstrated base red and is not filed as one. All hook selftests pass on the retry.

Required comparison started with `akrogon verify --attempt 6378501f-b2a5-4fe7-af01-7e6ec71a979b --known-red` after this second red, with no code changes.

### Known-red judgment and filing

The comparison completed with exit 0: `verify known-red fc5a3a56ac282bb0af4b9471178b11f611cb7b8e: pass`. It reused head retry `365c559e-a8f8-4161-bf0b-deaa23e2d9c6` and completed base run `38ec3192-e6e0-491e-b0e8-f9e77c666769` at `96998448691a551a577187c5fa1bb36202e498c9`. Both ran the exact configured command `bun run framework:verify`. Base evidence: `verify verify: 1 implementation/check-verify-1793516955508-1184400.log`.

B read the completed head and base logs through `akrogon log` and **agrees** with the comparison. Both logs run the real suite to completion and identify exactly the four M1 tests, each hitting the same fixed-date stale-audit failure. The discard group is 46 pass / 4 fail on both trees. The normal remote-image proof passes on both the retry and base. This is a base failure at the compared SHA, not a leaf defect or an unproven done-criterion. The current criterion proofs remain valid, and no check or expectation was changed to obtain this disposition.

Filed M1 through seed-issue's Lifecycle filing rules as one defect with the common fixture cause. The exact attempted create command was `gh issue create -R Tamdoma/tamdoma-framework --title 'Discard approval tests fail on expired October audit fixture' --body-file -`, with a six-section body naming both SHAs, all four tests, the retry/comparison commands and kept logs. It failed with exit 1, `HTTP 401: Requires authentication (https://api.github.com/graphql)`. The existing `gh` identity could not authenticate. No issue was created and creation was not retried. Evidence read back: `check merge-b-file-base-red: 1 implementation/check-merge-b-file-base-red-1793517013206-1414939.log`.

Last operation: intake creation failed, HTTP 401 Requires authentication.
Next: none intake stopped with authentication failure; report lookups also failed with HTTP 401.

Filing failure is recorded under the merge skill's explicit failed-filing allowance and does not change the accepted comparison receipt. The operator can restore the filing identity with `gh auth login -h github.com` and submit the recorded report. No new live permission is required for the code merge.

`akrogon phase suspended-stop-supersede merged --slot B --check --attempt 6378501f-b2a5-4fe7-af01-7e6ec71a979b` returned `ok`, accepting the receipt and trailer gates for the unchanged tested head. Gathered every current leaf brief under completion owner `satellite-walk-unblock` before the final merge call.
