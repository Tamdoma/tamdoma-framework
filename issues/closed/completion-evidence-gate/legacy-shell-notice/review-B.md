# Review B: legacy-shell-notice

Date: 2026-10-19
Base: `c71f316ec937efa3739b8ac2e8ecf6f1863dc313`
Reviewed head: `a060d7beb1d0d5fae2c61b385c94416177d384f2`
Verdict: `ready`

## Findings

No Fixes, Nits or operator actions.

Reviewed the complete diff against the brief, design and plan. Debate is disabled, so no positions/rebuttal artifacts are expected. The only production consumer of `inspectWorkerTranscript` is `legacyTerminalEvidence`. Completed notices require the selected worker/session, host metadata, matching tool-use id and recorded task id, completed status, and placement between launch and final handback call. Agent launches remain open. The handback message requires the correlated successful result at the attributed tail. Extracting the shared result predicate preserves the live evidence predicate's behavior.

The committed recordings are unchanged. The direct-mode replay seed follows plan D6 and exercises the real selector and shared completer. Synthetic refusals cover the named criterion-2 outcomes, including the remaining second launch's name. The existing p6 Agent refusal remains. The ledger and stop-handler paths remain unchanged and their recorded sequences pass.

Opened `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/workflow/AREA.md`, and the replay contract in `.claude/workflow/orchestrator/invoke-contract.md` and `verification.md`. The documented selector and shared-completer contract remain accurate. No documented behavior changed. No AREA.md or lesson files are in the diff.

## Verification evidence

Read the retained logs with `akrogon log`. No code, test, helper, fixture or runner changes follow the reviewed head's passing runs, so no repeat was needed.

- Criteria 1–4: `check legacy-shell-notice-tests: 0 implementation/check-legacy-shell-notice-tests-1792446665026-932779.log`. The full planned two-file command ran 46 tests, 276 assertions, with zero failures. It includes the positive p10 replay, all 14 synthetic variants, the p12 Agent refusal, and recorded stop/drain/ledger cases. Its `./` path spelling and file order preserve the planned command's scope. Earlier filtered runs supplement this full run and do not replace it.
- Red-before: `check legacy-shell-notice-tests: 1 implementation/check-legacy-shell-notice-tests-1792446128548-744055.log`. The criterion-1 replay test failed on the test-only base-derived implementation with exit 1 instead of 0. The plan/report record the open-launch refusal. After repair, `check legacy-shell-notice-tests: 0 implementation/check-legacy-shell-notice-tests-1792446618653-909602.log` passes that same replay outcome; the later full run proves the final test version.
- Required checks: `akrogon verify` recorded green for `a060d7beb`; read back `implementation/check-cheap-1792446709725-960233.log`. No planned tests or runner configuration were skipped, disabled or filtered in the full criterion run or changed in the diff.

Review traces:

- `check review-b-diff: 0 implementation/check-review-b-diff-1792446749100-1004078.log`
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1792446756154-1006437.log`
- `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1792446763731-1009913.log`
- `check review-b-final-audit: 0 implementation/check-review-b-final-audit-1792446771201-1011219.log`

The initial context inventory returned 1 because its final `rg --files` found no AGENTS.md/AREA.md paths under the default hidden-file filter. Artifact reads, base/head and diff inventory succeeded. This was not a configured check or test failure; the explicit hidden documentation reads above supplied the context.

## Test-Change trailers

All three test commits change an existing test path matched by the installed `src/test-files.ts` rule. Each carries the required exact path:

1. `1ed35d6d9`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts added legacy-shell-notice replay cases; no existing expectation changed`. Accepted: new criteria 1–3 cases, with no prior regression removed.
2. `35fbddcf5`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts corrects the second-background-Bash variant to expect its own id, not the first launch's`. Accepted: criterion 2 explicitly requires naming the unnotified second launch. The first launch now has valid closure evidence in the unchanged p10 recording.
3. `77f40e8a5`: `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts updates the p10 leg of the launch-refusal test per brief criterion 1`. Accepted: criterion 1 supersedes the old p10 launch-refusal expectation. The handoff seed still asserts refusal at the unchanged context-delivery gate, while the new direct seed proves successful completion. The p6 leg remains intact.

No reusable Nit remains to record.
