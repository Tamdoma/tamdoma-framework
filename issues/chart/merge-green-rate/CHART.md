# Chart: merge-green-rate (framework)

Route: direct
Operator: "o1, do it now. Let slot b be your reviewer as if you were doing an actual lifecycle run." Also: "Look also at all duplicated test lists across the board. So we're not just fixing the symptoms but the root cause in the entire system."
B pane: w8:pPV (codex gpt-6.1-sol). Akrogon half: /home/ivan/Work/infra/akrogon/issues/chart/merge-green-rate/ (plan, evidence, B plan review).

## Scope
Delete test copies of live sources that force a test edit on every source change; keep the property each copy stood for.

## Open forks
none

## Fog
none

## Off route
Kept because they carry intent the source lacks:
- validate-handoff-schema.test.ts EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS: a reviewed security classification, no edits since 09-28.
- hook-syntax.test.ts CRITICAL_HOOKS: a curated subset, iterated, not compared.
- validation-profile.test.ts CANONICAL_ORDER, csp-compiler.test.ts directives, favicon-marks.test.ts shapes: the order is the contract.
- reader-consistency.test.ts MEMBERS: an independent expected result for a fixture.
- skill-effort-pins.test.ts unpinned list and blueprint-resolution.test.ts global list: reviewed allowlists.
- verify-aliases.test.ts stagedVerifyBody and the fast body: one edit each in six weeks.

## Pending steps
none

## Direct attempt
- branch: merge-green-rate
- worktree: /home/ivan/.akrogon/worktrees/framework/merge-green-rate
- base: 54346de070245fd18c283240838c9833ed3d6ca5
- head: 673ea4ab94013b4404e21bf931e7fda83b62d452
- rounds used / fix_rounds: 0 / 8
- push attempts: 0 / 2
- done: copies removed, break cases red (pending B review)
- not done: B review, landing
- trigger: none
- review files: none yet
- landed SHA: none

Landed 9c83efac607b3305778d6657099d1a63129c4376 on main after B review (review-B-1 fix, review-B-2 ready), full verify green, direct guards passed, broadcast delivered.

Closed 2026-10-15
