# Plan: liveness-two-fields

## Decisions

- **D1 — Liveness is a two-field rule owned by `classifyLiveness`.** Live iff `active_agent` is set (non-null, not the string `"null"`) or `workflow_state ∈ {phase_active, phase_review, blocked}`. `LIVE_WORKFLOW_STATES` drops `awaiting_operator_resume`; a parked workspace is dormant and repairable. `completed` still short-circuits before the live check.
- **D2 — `classifyLiveness` returns a result carrying the blocking field.** Signature becomes `classifyLiveness(state: WorkspaceStateFrontmatter): LivenessResult`, a discriminated union `{kind:"live", blocked_by:{field,value}} | {kind:"dormant"} | {kind:"completed"}`. The bare `Liveness` type and the `signals` parameter are deleted. When both fields block, `active_agent` wins precedence (checked first); `blocked_by.value` is the raw field value (`String(active_agent)` / the `workflow_state` string).
- **D3 — The diagnostic is derived from the result, not rebuilt at the halt site.** `HARD_BLOCK_INSTRUCTION` becomes `hardBlockInstruction(blocked_by): string` producing: `"Live workspace carries stale framework-contract references after a structural merge: <field> = <value> marks it live under classifyLiveness (active_agent set, or workflow_state in {phase_active, phase_review, blocked}). Resolve the active phase (park or complete it), then re-run admin-factory-update; reconciliation will not mutate a live workspace."` The `hard_block` outcome variant gains `blocked_by`; `renderLog` prints `- <ws>: stale <list> — blocked by <field>=<value> — <instruction>`.
- **D4 — Dead liveness inputs are removed end to end.** `WorkspaceInput` loses `rootSelected`/`pendingHandoffs`; `hasPendingHandoffs` is deleted; `main` stops reading `root_workspace` and probing handoff dirs. `ReconcileHandoff.inputs.root_workspace` stays optional in the type for contract tolerance (producer `admin-factory-update` still emits it; it is ignored), but SKILL.md drops it from the documented input list since it no longer feeds any decision.
- **D5 — The parked-workspace fixture exercises the real CLI path.** A subprocess fixture builds a temp spec root (`TAMDOMA_TEST_SPEC_ROOT`) containing a workspace at `awaiting_operator_resume` with a stale ref, a `handoffs/*.json` file, and a root `orchestrator/state.md` selecting that workspace, then runs `run-reconcile.ts` via `execFileSync` and asserts the workspace is repaired. This proves the removed probes no longer gate repair.
- **D6 — SKILL.md documents the two-field rule in both places.** The Severity bullet (:171) and the `root_workspace` input line (:66) are rewritten; no other liveness wording remains.

## Read-first

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — `LIVE_WORKFLOW_STATES` (:84), `classifyLiveness` (:124), `WorkspaceInput` (:209), `HARD_BLOCK_INSTRUCTION` (:216), `reconcileWorkspace` (:222), `renderLog` hard-block section (:480), `hasPendingHandoffs` (:453), `main` (:582).
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — liveness matrix (:62-87), `input()` helper (:55), hard-block fixture (:113).
- `.claude/skills/admin-apply-framework-update/SKILL.md` — `root_workspace` input (:66), liveness markers list (:124), Severity rule (:171).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` (:5), `resolveRepoPathField` (:120) for the subprocess fixture.
- `learnings/LESSONS.md` — verbatim-assertion and leaf-log lessons; no fixture may assert wording this plan does not pin.

## Interfaces

```ts
type BlockingField = { field: "active_agent" | "workflow_state"; value: string };
type LivenessResult =
  | { kind: "live"; blocked_by: BlockingField }
  | { kind: "dormant" }
  | { kind: "completed" };
classifyLiveness(state: WorkspaceStateFrontmatter): LivenessResult
hardBlockInstruction(blockedBy: BlockingField): string
// WorkspaceOutcome hard_block variant: + blocked_by: BlockingField
// WorkspaceInput: { workspace, statePath, content } only
```

## Checklist (ordered)

1. `run-reconcile.ts` — remove `awaiting_operator_resume` from `LIVE_WORKFLOW_STATES`; rewrite `classifyLiveness` per D1/D2; replace `HARD_BLOCK_INSTRUCTION` with `hardBlockInstruction` per D3; add `blocked_by` to the `hard_block` outcome; strip `rootSelected`/`pendingHandoffs` from `WorkspaceInput` and `reconcileWorkspace`; delete `hasPendingHandoffs`; remove `root_workspace` destructure and both probe fields from `main`'s input mapping; update `renderLog` hard-block line. → criteria 1, 3
2. `run-fixtures.ts` — update `input()` helper and all `classifyLiveness` calls to the new signature; flip `awaiting_operator_resume` to dormant; delete root-selected and pending-handoffs live assertions; assert `blocked_by` on `active_agent` and `workflow_state: blocked` fixtures; add the D5 subprocess fixture (temp spec root, `TAMDOMA_TEST_SPEC_ROOT`, real `git rev-parse HEAD` SHAs so `buildRenameMap`'s diff is a no-op, `dry_run` not needed — assert repaired outcome and state.md content rewritten). → criteria 2, 3
3. `SKILL.md` — delete the `root_workspace` optional-input line; rewrite the Severity bullet to the two-field rule citing `classifyLiveness` and the field/value diagnostic; sweep for other liveness wording (`:124` markers list). → criterion 4
4. Run `bun run test:apply-framework-update-reconcile`, `bun run skills:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`. → all

## Acceptance criteria (from brief)

1. `LIVE_WORKFLOW_STATES = {phase_active, phase_review, blocked}`; `classifyLiveness` reads only `active_agent`/`workflow_state`; `hasPendingHandoffs` and root-selection input gone with no callers.
2. `bun run test:apply-framework-update-reconcile` passes; includes a fixture where `awaiting_operator_resume` + pending handoff files + root selection is reconciled and repaired.
3. Fixtures where `active_agent` set, and separately `workflow_state: blocked`, halt with a diagnostic naming the blocking field and value.
4. `SKILL.md` and the hard-block instruction describe the two-field rule and point to `classifyLiveness`; no other liveness wording remains.

## Verification

- `bun run test:apply-framework-update-reconcile` (owned runner; new fixtures cover criteria 2-3)
- `bun run skills:typecheck` (covers both edited .ts files)
- `bun run hooks:parity && bun run contracts:verify` (blocking checks)

## Notes / limitations

- `admin-factory-update` still emits `root_workspace` in its handoff template (:119); the field is now ignored by the consumer. Updating the producer is out of scope.
- `blocked_by` reports one field even when both block; `active_agent` precedence is arbitrary but deterministic.
- Exclusions per design: `admin-create-resume-state`, `resume-state.schema.yaml`, `state-workspace.schema.yaml` enum (workspace-state-parks), `authorized_handoffs` ledger (skill-lane-rebuild), log naming (reconcile-log-retry).
