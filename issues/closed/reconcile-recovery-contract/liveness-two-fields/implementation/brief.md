# Implementation brief: liveness-two-fields

## 1. Goal

Make `classifyLiveness` the single two-field liveness rule for reconciliation (plan D1-D6): live iff `active_agent` is set or `workflow_state ∈ {phase_active, phase_review, blocked}`; `awaiting_operator_resume` becomes dormant/repairable; the hard-block diagnostic names the blocking field and value; root-selection and pending-handoff probes leave the liveness path entirely.

## 2. Acceptance criteria

1. `LIVE_WORKFLOW_STATES = {phase_active, phase_review, blocked}`; `classifyLiveness(state)` reads only `active_agent` and `workflow_state`; `hasPendingHandoffs` and the root-selection input are removed with no remaining callers.
2. `bun run test:apply-framework-update-reconcile` passes, including a fixture where a workspace at `awaiting_operator_resume` with a pending handoff `.json` on disk and a root sentinel selecting it is reconciled and repaired.
3. Fixtures where `active_agent` is set, and separately `workflow_state: blocked`, produce `hard_block` whose diagnostic names the blocking field and its value.
4. `SKILL.md` and the hard-block instruction describe the two-field rule and point to `classifyLiveness`; no other liveness wording remains in the skill.

## 3. Read-first

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — `LIVE_WORKFLOW_STATES` (:84), `classifyLiveness` (:124), `WorkspaceInput` (:209), `HARD_BLOCK_INSTRUCTION` (:216), `reconcileWorkspace` (:222), `hasPendingHandoffs` (:453), `renderLog` hard-block loop (:480), `main` (:582).
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — `input()` helper (:55), liveness matrix (:62-87), hard-block fixture (:113).
- `.claude/skills/admin-apply-framework-update/SKILL.md` — `root_workspace` input (:66), liveness markers (:124), Severity bullet (:171).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` (:5), `resolveRepoPathField` (:120).
- This skill folder's `ponytail.md`.
- Pattern to copy for the subprocess fixture: the existing `resolveHandoffPaths` test block in run-fixtures.ts (:240) already builds a handoff object; extend that style, adding `execFileSync` (already imported in run-reconcile.ts — import it in the fixture file) and `mkdtempSync`/`rmSync` from `node:fs`.

## 4. Change list and needed interfaces

### `scripts/run-reconcile.ts`

- Delete `awaiting_operator_resume` from `LIVE_WORKFLOW_STATES`.
- Replace `classifyLiveness` with:

```ts
export type BlockingField = { field: "active_agent" | "workflow_state"; value: string };
export type LivenessResult =
  | { kind: "live"; blocked_by: BlockingField }
  | { kind: "dormant" }
  | { kind: "completed" };

export const classifyLiveness = (state: WorkspaceStateFrontmatter): LivenessResult => {
  const workflowState = state.workflow_state;
  if (workflowState === "completed") return { kind: "completed" };
  if (state.active_agent != null && String(state.active_agent) !== "null") {
    return { kind: "live", blocked_by: { field: "active_agent", value: String(state.active_agent) } };
  }
  if (typeof workflowState === "string" && LIVE_WORKFLOW_STATES.has(workflowState)) {
    return { kind: "live", blocked_by: { field: "workflow_state", value: workflowState } };
  }
  return { kind: "dormant" };
};
```

`active_agent` precedence over `workflow_state` when both block is deliberate (D2). Delete the old `Liveness` type alias.

- Replace `HARD_BLOCK_INSTRUCTION` const with:

```ts
const hardBlockInstruction = (blockedBy: BlockingField): string =>
  `Live workspace carries stale framework-contract references after a structural merge: ` +
  `${blockedBy.field} = ${blockedBy.value} marks it live under classifyLiveness ` +
  `(active_agent set, or workflow_state in {phase_active, phase_review, blocked}). ` +
  `Resolve the active phase (park or complete it), then re-run admin-factory-update; ` +
  `reconciliation will not mutate a live workspace.`;
```

- `WorkspaceOutcome` `hard_block` variant gains `blocked_by: BlockingField`; `reconcileWorkspace` builds `instruction: hardBlockInstruction(liveness.blocked_by)` and passes `blocked_by` through. Narrow with `liveness.kind === "live"` inside a block that binds `liveness.blocked_by` (TS narrowing on the discriminated union).
- `WorkspaceInput` becomes `{ workspace, statePath, content }` — drop `rootSelected`/`pendingHandoffs`; drop the `signals` argument from the `classifyLiveness` call.
- Delete `hasPendingHandoffs` (:453-457).
- In `main`: remove `const { root_workspace } = handoff.inputs;` and both probe fields from the `inputs` mapping. Keep `root_workspace?: string | null` in `ReconcileHandoff.inputs` (contract tolerance: `admin-factory-update` still emits it; it is ignored).
- `renderLog` hard-block line becomes `` `- ${outcome.workspace}: stale ${outcome.stale.join(", ")} — blocked by ${outcome.blocked_by.field}=${outcome.blocked_by.value} — ${outcome.instruction}` ``.

### `test/run-fixtures.ts`

- `input()` helper drops `rootSelected`/`pendingHandoffs`.
- Liveness matrix: `classifyLiveness` now takes one arg; `awaiting_operator_resume` asserts `dormant`; delete the root-selected and pending-handoffs live assertions; keep `ready`→dormant, `completed`→completed, `active_agent`→live; add assertions that live results carry the right `blocked_by` (`active_agent` set → field `active_agent`; `workflow_state: blocked` → field `workflow_state`, value `blocked`).
- Hard-block fixture: assert `instruction` contains the field name and value (e.g. `active_agent = arch-create-ia` or `workflow_state = phase_active` per the fixture's frontmatter).
- New subprocess fixture (criterion 2): `mkdtempSync` a temp spec root; write `<tmp>/workspaces/parked/orchestrator/state.md` with `workflow_state: awaiting_operator_resume` and a body referencing `arch-create-local-business-ia`; write `<tmp>/workspaces/parked/orchestrator/handoffs/next.json` (`{}` suffices — presence is what mattered); write `<tmp>/orchestrator/state.md` root sentinel with `workspace: parked`; write a handoff JSON with `workspaces_root: "/.spec/workspaces/"`, `log_path` under `/.spec/administration/logs/admin-apply-framework-update/<date>-reconcile-<pre12>-<post12>.md` (use `expectedLogPath` to build it), `pre_merge_sha`/`post_merge_sha` both = `git rev-parse HEAD` output (empty diff → `buildRenameMap` no-op), `skill_renames: [{old:"arch-create-local-business-ia", new:"arch-create-ia"}]`, and `root_workspace: "parked"` to prove the field is ignored. Run `execFileSync("bun", [reconcileScriptPath, handoffPath], { env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: tmp } })`, assert stdout contains `DONE`, assert the rewritten state.md contains `arch-create-ia` and preserves `workflow_state: awaiting_operator_resume`, and assert the log file exists under `<tmp>/administration/logs/...`. `rmSync(tmp, {recursive:true, force:true})` in a `finally`. Resolve `reconcileScriptPath` via `resolveInRepo(".claude","skills","admin-apply-framework-update","scripts","run-reconcile.ts")`.

### `SKILL.md`

- Delete the `root_workspace` optional-input bullet (:66).
- Rewrite the Severity bullet (:171) to: live = `active_agent` set or `workflow_state ∈ {phase_active, phase_review, blocked}` as defined by `classifyLiveness` in `scripts/run-reconcile.ts`; the hard-block diagnostic names the blocking field and value; `awaiting_operator_resume` is dormant and repaired.
- Update the liveness-markers line (:124) if it implies other signals; sweep the file for `liveness`/`live`/`pending handoffs`/`root-selected` wording and remove stale references.

## 5. Do-not, reasons and exceptions

- Do not touch `admin-create-resume-state`, `resume-state.schema.yaml`, or the `state-workspace.schema.yaml` enum — owned by `workspace-state-parks`.
- Do not read or reference the `authorized_handoffs` spawn ledger — deleted by `skill-lane-rebuild`.
- Do not change log naming or `admin-factory-update`'s emitted `root_workspace` — owned by `reconcile-log-retry` / out of scope.
- Do not weaken or delete existing fixtures to make them pass; update them to the new contract.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because sibling leaves own those surfaces; any conflict with them is a mismatch return, not a local fix.

## 6. Ordered steps

1. `run-reconcile.ts` edits per section 4 (criteria 1, 3).
2. `run-fixtures.ts` edits per section 4 — update existing assertions first, run the runner to see the new contract fail/pass, then add the subprocess fixture (criterion 2). Red/green: the `awaiting_operator_resume` dormant assertion and the subprocess repair fixture fail before step 1 lands, pass after.
3. `SKILL.md` edits per section 4 (criterion 4).
4. Run the commands in section 7; paste results.

Advisory size: 3 files, under ~20 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/liveness-two-fields
bun run test:apply-framework-update-reconcile
bun run skills:typecheck
: "${AKROGON_BASE:=e83d6a7a3b5254ae4724f999edb124c6690ee545}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four acceptance criteria hold with pasted command output; the subprocess fixture's repaired state.md and produced log are the end-to-end artifact evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
