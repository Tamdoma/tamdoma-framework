# Review B: halt-line-signal

Date: 2026-11-04. Phase: initial check.review.

Base: `2b844bbd1fa65049cd532eee95f3c1e36601a85e`.
Reviewed head: `f1e713afee933317098c3cc25ae49815dcc7286c`.
Reviewed tree: `d4338e2d68c9a7e8bf49bb25620868d3a6ded6f5`.

Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contracts

Read the brief, design, plan, implementation report, configured checks and ponytail guidance before reviewing the complete base-to-head diff. Reviewed independently without reading the other seat's review.

The shared matcher implements the locked contract: uppercase column-0 `HALT:`, whole trimmed case-insensitive `status: failed`, earliest matching line, raw line returned. All five named readers import it. Completion codes follow `kind`, missing-input names come only from the matched halt line, and the repair gate checks the signal before parsing facts. The ledger retains its partial/result branches. The two excluded readers, package scripts and runner configuration are unchanged.

Traced the actual callers: PostToolUse supplies toolOutput, SubagentStop supplies the handback/last assistant message, and recheck builds `Log: <path>\n<evidence>`. These reach the same completion evaluator exercised by the tests. The #545 regression case also checks the persisted dispatch's passed outcome and absence of failure evidence.

The accepted design cost of a column-0 HALT inside a quoted example remains outside this review's repair scope. No migration or client state was changed.

## Verification evidence

Read the kept logs with `akrogon log`. Reused completed proofs because the reviewed inputs are unchanged, rather than rerunning successful tests.

| Criterion | Evidence | Result |
| --- | --- | --- |
| C1: prose completions pass without failure evidence | `check completion-boundary-w2: 0 implementation/check-completion-boundary-w2-1793796443746-887823.log` | 23 tests pass, including all four prose replies and persisted #545 dispatch assertions. |
| C2: real signals retain codes and missing-input fields | Same completion log; `check tool-output-final: 0 implementation/check-tool-output-final-1793796501800-895412.log` | All blocking pins pass, including line 2, no-log HALT, HALT-before-failed, whole failed status, null field without brackets, and same-line missing-input extraction. Tool-output suite: 7 pass. |
| C3: repair and admitted attempt outcomes | `check repair-gate-log-w2: 0 implementation/check-repair-gate-log-w2-1793796446300-887825.log`; `check trial-ledger-u4: 0 implementation/check-trial-ledger-u4-1793796036587-244617.log` | 30 and 15 tests pass. No-facts HALT stops before fact parsing, complete prose log emits repair handoffs, and all retained ledger failure signals remain failures. |
| C4: one matcher and unchanged exclusions | `check halt-signal-final: 0 implementation/check-halt-signal-final-1793796501795-895408.log`; `check gate-assertion-final: 0 implementation/check-gate-assertion-final-1793796502224-895410.log` | 17 tests pass, including consumer scans. The fixture log contains `PASS rendered-review gate accepts failing reviews into one repair entry per site`. Reviewed the source conversion and unchanged excluded files directly. |

Fail-before evidence: `check completion-boundary: 1 implementation/check-completion-boundary-1793795754450-3502118.log` contains the four expected prose failures on the original reader, including #545 blocked as HALT. The six real signal cases pass in that same run. Saved deliberate-break logs T1 through T5 were also read: first-line-only matching, latest-match selection, NO_LOG precedence, gate parsing before halt refusal, and removal of the ledger partial/result branch each turn their intended test red. These are intentional pre-implementation demonstrations, not current failing checks.

The completion and repair proofs ran after commit `70144aadee`, the latest changes to those tests. Other criterion tests and their exercised matcher/ledger code are unchanged since their green runs, including the worker ledger proof whose code was cherry-picked unchanged. The final fixture assertion proof ran after its conversion. No planned test was skipped, disabled or narrowed after planning. The fixture's `--only 'accepts failing reviews'` scope is the command explicitly listed in the plan's Verification commands, not an implementation-time proof substitution.

Configured checks: verify receipt `9ffdf773-c1cd-4a88-b69e-a38bfd8aadde` completed setup and `cheap` with exit 0 on `d0697a9640091e47aa9829abf8ca8deebc0e6a62`, tree `d4338e2d68c9a7e8bf49bb25620868d3a6ded6f5`. Evidence: `check cheap: 0 implementation/check-cheap-1793796522993-896043.log`. Read the log and receipt. The reviewed head adds only an empty trailer commit and has the identical tree. `requireGreenReceipt` keys reuse by tree and configured commands. No missing current check evidence or known-red disposition is needed.

No paid or live operations were launched. `readiness.yaml` has empty grants, inputs, produces and retained lists. This change needs no covered proof operation.

## Test-Change trailers

Checked the path classification in `/home/ivan/Work/infra/akrogon/src/test-files.ts` and every trailer in `2b844bbd1fa65049cd532eee95f3c1e36601a85e..HEAD`:

| Commit | Trailer | Judgment |
| --- | --- | --- |
| `33b9ef8dce` | `Test-Change: .claude/hooks/tests/gate-repair-verdict.test.ts halt-line-signal criteria 1-2; new completion-boundary cases only, no existing case changed` | Matches the added cases and C1/C2. Existing assertions stay. |
| `33b9ef8dce` | `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts halt-line-signal criterion 3; new gate-log cases only, no existing case changed` | Matches added C3 cases. |
| `33b9ef8dce` | `Test-Change: .claude/hooks/tests/hook-runtime-overhead.test.ts halt-line-signal criterion 2; new analyzeToolOutput cases only, no existing case changed` | Matches added C2 cases. |
| `33b9ef8dce` | `Test-Change: .claude/hooks/tests/satellite-trial-ledger.test.ts halt-line-signal criterion 3; new admittedOutcome cases only, no existing case changed` | Matches added C3 cases. |
| `70144aadee` | `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts prose gate-log fixture rewritten in the facts frontmatter format (log-facts contract requires frontmatter facts or a '## Summary' region)` | C3 requires a parseable DONE/complete log. The frontmatter format matches the live log-facts contract. The assertion and prose input remain. |
| `70144aadee` | `Test-Change: .claude/hooks/tests/gate-repair-verdict.test.ts add resetRepoRootCache() to both completion describe afterAll blocks; leaked cachedRepoRoot bound the deleted temp root` | Teardown corrects the temp-root leak without weakening any expectation. The current completion run is green. |
| `f1e713afee` | `Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts halt-line-signal criterion 4/D7; the gate-log assertion literal replaced with matchHaltSignal, no fixture case changed` | Supplemental citation covers the assertion conversion in `d0697a9640`, expressly required by C4/D7. Fixture inputs and successful outcome remain. |

The new matcher test file requires no old-test trailer. No existing regression assertion was deleted or weakened without a source.

## Documentation and path audit

Opened the reference index, hooks AREA, hooks README, validation guidance, and the unchanged HALT Protocol in `.claude/skills/_shared/common-boilerplate.md`. Its emitted token matches the narrowed reader. No documented worker protocol changed. AREA now indexes the new matcher.

Listed the paths named by `.claude/hooks/AREA.md` from the repository root in one command: `check review-b-area-list: 0 implementation/check-review-b-area-list-1793796653107-917197.log`. All listed source and documentation targets exist. `.spec/` and `.spec/orchestrator/.hook-state.json` are absent runtime state in this framework worktree, not dead source pointers or a broken criterion. The harness entry also exists. No dead-pointer consequence was found.

Additional kept review traces, read back before citation:

- E1: `check review-b-inspect: 0 implementation/check-review-b-inspect-1793796580405-912777.log` records the reviewed diff, commit trailers, clean worktree and unique authoritative leaf location.
- E2: `check review-b-contracts: 0 implementation/check-review-b-contracts-1793796626724-915433.log` records the protocol, completion evaluator and runner contracts.
- E3: `check review-b-receipt-locate: 0 implementation/check-review-b-receipt-locate-1793796653286-917326.log` records the fixture/teardown correction diff.
- E4: `check review-b-contract-trace: 0 implementation/check-review-b-contract-trace-1793796705510-920410.log` records the SubagentStop carrier, failure-evidence flow, unchanged exclusions/configuration and green verify receipt.

No reusable Nit remains to record as a lesson. No product files were edited and no commits were created during review.
