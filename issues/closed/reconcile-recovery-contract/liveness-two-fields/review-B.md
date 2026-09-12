# Review B: liveness-two-fields

Base: `e83d6a7a3` — Reviewed head: `228e92c24` (worktree clean, single commit on leaf branch)

## Verification evidence

- `bun run test:apply-framework-update-reconcile` — 73 assertions passed (observed in implement phase; diff unchanged since).
- `bun run skills:typecheck` — clean.
- `bun run hooks:parity` — 35 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
- Grep sweep: no remaining `rootSelected`, `pendingHandoffs`, `hasPendingHandoffs` callers; `root_workspace` survives only as the optional `ReconcileHandoff.inputs` field (ignored) and the fixture's deliberate ignored-field probe. No file outside `admin-apply-framework-update` imports `classifyLiveness`/`WorkspaceInput`/`LivenessResult`.

## Criteria check

1. `LIVE_WORKFLOW_STATES = {phase_active, phase_review, blocked}`; `classifyLiveness(state)` reads only `active_agent`/`workflow_state`; `hasPendingHandoffs` and root-selection input deleted with no callers. Met.
2. Subprocess fixture builds a temp spec root with `awaiting_operator_resume` + `handoffs/next.json` + root sentinel `workspace: parked`, runs the real script, asserts `DONE`, repaired body, preserved frontmatter, and the log file. Met.
3. `active_agent` and `workflow_state` live fixtures assert `blocked_by` field/value; hard-block fixtures assert the instruction names `workflow_state = phase_active` and `active_agent = arch-create-ia`. Met — the `workflow_state: blocked` case shares the identical `hard_block` construction path, and its `blocked_by` is asserted at the unit level.
4. SKILL.md Severity bullet cites the two-field rule and `classifyLiveness`; `root_workspace` input bullet removed; no other liveness wording remains. Met.

## Findings

### Nits

- **N1 — `hardBlockInstruction` is a template where a constant plus interpolation would read the same.** The function exists only to inject `field = value`; fine as-is, no change requested.
- **N2 — `root_workspace` remains in `ReconcileHandoff.inputs` while undocumented in SKILL.md.** Deliberate contract tolerance (producer still emits it); the fixture even passes it to prove it is ignored. Acceptable, worth noting.

No Fix findings: no wrong behavior, broken contract, or maintainability defect found. Tests exercise real behavior (subprocess fixture runs the actual script against a real temp tree); no mocks of the unit under test.

## Verdict

`nits`
