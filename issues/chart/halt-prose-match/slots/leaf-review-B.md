# Seat B leaf review disagreements

F1. Required regression proof is outside the declared owned surfaces.
design.md requires the #545 case to fail on base and pass after through completeDispatchResult, but its Owned surfaces includes no hooks tests. The existing hook test sources contain no #545/no-halt case, so proving that requirement needs a test edit outside the literal list.
Evidence: .claude/hooks/tests/dispatch-outcome.test.ts, completeDispatch-based failure and clean-run cases; .claude/hooks/tests/completion-result-notice.test.ts, seed/handoffFor and HALT case; .claude/hooks/posttool/skill-completion.ts, completeDispatchResult.
Exact addition under Owned surfaces: “Existing regression tests and fixtures under .claude/hooks/tests/ needed to prove the done-criteria through completeDispatchResult, batch-lane repair and satellite trial collection. Test selection belongs to the plan. No paid recording or external call is required.”

F2. The trial-ledger ownership description omits a branch criterion 4 requires changing.
brief.md What and design.md Owned surfaces say only the halt part of logFailed uses the matcher. admittedOutcome also has its own status: failed alternative. Keeping that alternative contradicts criterion 4's prohibition on duplicate failed-status patterns.
Evidence: .claude/workflow/scripts/lib/satellite-trial-ledger.ts, admittedOutcome: /HALT:/i OR the whole-line status: failed|partial and result: FAILED|PARTIAL expression. .claude/hooks/tests/satellite-trial-ledger.test.ts, recorded PARTIAL finalize case, requires preserving PARTIAL classification.
Exact replacement for the trial-ledger phrase in brief.md What and its Owned surfaces bullet: “The HALT and status: failed branches of .claude/workflow/scripts/lib/satellite-trial-ledger.ts admittedOutcome use the shared matcher. Its independent whole-line status: partial and result: FAILED|PARTIAL branches remain.”
