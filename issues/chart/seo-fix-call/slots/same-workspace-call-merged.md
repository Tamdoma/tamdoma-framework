# Merged fork notes: same-workspace-call

## Picks

- (a) checked same-workspace call/return (B). Keeps one remediation home and the audit → fix → summary gate → indexing sequence. Cost: execution-state isolation in hook-state code, a replacement-aware primitive (strict mutation persists its stale object), the four-file state set including `.bak`, step-commit union, callee archive, torn-swap recovery, interruption tests. It revises June's no-hook-code pin.
- (b) drop same-workspace calls, fix runs as its own walk after the builder (A). Removes the class with no state code. Cost: no mid-walk return, the builder's fix-review gate moves into the fix walk's own finalize checkpoint, and the operator starts the later walk. Reverses June's rejection of this fallback.
- (c) refuse and inline five phases into three builders (C). Keeps the sequence with no state code. Cost: four homes that drift, `redirect-continuity` cannot be re-offered (it would insert its phases twice, phase-actor effective-phase composition), and the EmDash prose is carried into each builder.

## Evidence lines

- June design pinned no hook-code changes, and its tuple restore was never proven (A,B,C).
- `mutateHookStateStrict` persists its read object after the callback, and `.hook-state.json.bak` recovery can resurrect the other side (B,C).
- `step_commits` is the idempotency set for callee commits (B,C).
- No phase redeploys after `apply-approved-fixes`: `technical-seo-fix.md` phases, `apply-change.md`, `step-commit.ts` (no push), and deploys via Workers Builds on push. So `url-indexing` indexes the pre-fix live site under every route (A; raised as an open question by C).
- Each builder's `seo-fix-call` carries the return-gate and indexing-handoff contract rows (PCC-LBW-914/915 and the matching ids in the other two), and test lists name it (`hooks/tests/blueprint-checkpoint-cadence.test.ts`, `hooks/tests/manual-phase-close.test.ts` C5/C6) (A,B).

## Pitfalls and removals

- Future same-package call revives the bug: the refs check refuses same-package targets, including extension-inserted call phases checked against each attaching blueprint's package (A,C).
- Consumer walks parked at `seo-fix-call` at sync time: (b) and (c) remove the phase name, reconcile refuses loudly, and the operator handles it (A,C).
- Operator forgets the fix after the audit under (b): the `seo-audit-call` return checkpoint names the next walk (A). C argues this still leaves it optional-by-forgetting.
- (a) only: torn swap, wrong backup, lost callee evidence (B,C).
- (c) only: four-way drift, removed by an identity test across builders (C).

## Open questions raised

- Same-workspace abort resumability, (a) only (B).
- How often the audit offer is accepted in real walks (C). Usage evidence would strengthen (b) if rare.
- Whether standalone `technical-seo-fix` should survive under (c) (C).
- Fixes never go live without a manual deploy, under every route (C, A). Outside this destination.

## Where slots differ

- B (a), C (c), A (b). The disagreement turns on the value of the in-builder sequence. A argues the redeploy evidence makes the order nominal, while B and C weigh the gate and the operator-locked June ordering.
