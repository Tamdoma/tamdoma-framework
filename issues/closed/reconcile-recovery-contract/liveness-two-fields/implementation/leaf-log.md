# Leaf log: liveness-two-fields

## Outcome

`classifyLiveness` is now the single two-field liveness rule: live iff `active_agent` is set or `workflow_state ∈ {phase_active, phase_review, blocked}`. It returns `LivenessResult` carrying `blocked_by: {field, value}`; the hard-block instruction and log line derive the diagnostic from that result. `awaiting_operator_resume` is dormant and repaired. `hasPendingHandoffs`, `WorkspaceInput.rootSelected/pendingHandoffs`, and the `root_workspace` read in `main` are removed; `root_workspace` stays optional in `ReconcileHandoff.inputs` (ignored; `admin-factory-update` still emits it).

## Changed files and reasons

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — two-field `classifyLiveness` returning `LivenessResult`; `hardBlockInstruction(blockedBy)` names field and value; `hard_block` outcome carries `blocked_by`; dead probes deleted.
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — liveness matrix updated to the one-arg contract; `awaiting_operator_resume` asserts dormant; `blocked_by` asserted for `active_agent` and `workflow_state: blocked`; new subprocess fixture runs the real script under `TAMDOMA_TEST_SPEC_ROOT` with a parked workspace, pending `next.json`, and root sentinel selecting it — repaired end to end.
- `.claude/skills/admin-apply-framework-update/SKILL.md` — `root_workspace` input bullet removed; Severity bullet rewritten to the two-field rule citing `classifyLiveness`.

## Tests run

- `bun run test:apply-framework-update-reconcile` — 73 assertions passed.
- `bun run skills:typecheck` — clean.
- `bun run hooks:parity` — 35 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` subroutines only).

## Known limitations

- `blocked_by` reports one field when both block; `active_agent` precedence is deterministic (checked first).
- `admin-factory-update` still emits `root_workspace` in its handoff template; the consumer ignores it. Producer update is out of scope.

## Unverified criteria

None.
