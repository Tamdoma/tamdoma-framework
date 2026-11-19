# Sub-brief 1 — U1: work identity + tracking

Worktree: /home/ivan/.akrogon/worktrees/framework/design-close-evidence-u1
Created at commit: 70777aed3 (leaf HEAD after rebase onto origin/main 7204a58df)

## 1. Goal

Store the handoff facts the close needs inside each dispatch record at admission, so `advance-phase` (U2) can resolve records whose handoff file was pruned. Plan decisions: D1 (stored fields), D2 (retry equality unchanged), D7 (replacement-literal carry-over).

## 2. Acceptance criteria

1. `WorkIdentity` gains optional fields `handoff_id`, `worker_skill`, `mode`, `route`, `manifest_path`, `unit_dispatch`, `step_outputs`; every admission through `workIdentityFor` writes all seven.
2. `sameIdentity` in `step-commit.ts` compares only the seven ownership fields (`skill`, `handoff_path`, `blueprint`, `bindings`, `phase`, `phase_entered_at`, `units`). Two identities differing only in the new fields are equal.
3. The non-blueprint replacement literal in `bindDispatchAgentInState` (~line 756 of `hook-state-tracking.ts`) copies `work_identity` from the replaced record.
4. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` L433-453 (`WorkIdentity`, `SkillDispatch`)
- `.claude/hooks/pretool/declared-output-window.ts` whole file (`workIdentityFor` is the sole new-field writer)
- `.claude/hooks/infrastructure/step-commit.ts` L61-63 (`sameIdentity` uses `canonicalJson` whole-struct today)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` L744-780 (replacement literal), L314-355 (record creation reads `dispatch.work_identity` verbatim — already fine)
- `.claude/hooks/infrastructure/step-baseline.ts` L64 (`resolveStepOutputs`, the import source)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` L451-459 (`isUnitDispatch` predicate shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `hook-state-core.ts`: add optional fields to `WorkIdentity`: `handoff_id?: string`, `worker_skill?: string`, `mode?: 'blueprint' | 'direct'`, `route?: string`, `manifest_path?: string`, `unit_dispatch?: boolean`, `step_outputs?: string[]`. Optional keeps pre-change stored records decodable. `mode` is the new-shape marker U2 reads. Update the interface's comment where it says equality covers every field (it no longer does — the comment at L429-432 names the ownership fields).
- `declared-output-window.ts` `workIdentityFor`: populate all seven — `handoff_id` = `handoff.id` when string else absent; `worker_skill` = `handoff.skill` (the handoff's worker skill, NOT the dispatch skillName); `mode` = `handoff.mode` when `'blueprint'` or `'direct'`; `route` = `handoff.route` when string; `manifest_path` = `handoff.inputs?.manifest_path` when string; `unit_dispatch` = `isRecord(work) && Array.isArray(work.items) && work.items.length > 0 && typeof inputs.manifest_path === 'string'` (replicate the 2-line predicate; do NOT import unit-outcomes — the pretool graph must not pull the skills module); `step_outputs` = `resolveStepOutputs(handoff)` imported from `../infrastructure/step-baseline`.
- `step-commit.ts` `sameIdentity`: compare the seven ownership fields only — string equality for scalars, `canonicalJson` equality for `bindings` and `units`. Keep the `undefined → false` early return.
- `hook-state-tracking.ts` replacement literal (~L756-777): add `work_identity: target.work_identity` when defined (copy verbatim, the field is admission-fixed).

Do not touch `preserveAttemptRecord` (it copies `work_identity` into `AttemptRecord` already) or `DispatchIdentity` (it passes `work_identity` through already).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file: planned tests are A's; a red or wrong test is a mismatch returned with evidence.
- Do not import `unit-outcomes.ts` into `declared-output-window.ts`: it crosses the hooks→skills dependency direction; the two-line predicate replicate is the plan's stated choice.
- Do not widen `sameIdentity` to whole-struct: D2 requires new fields outside equality so a pre-change attempt record still transfers pages to a post-change retry.
- Do not run `git stash` in any form: every worktree shares one stash. To set work aside: commit WIP, then before returning `git reset --soft <creation commit>` and make the one returned commit.
- Do not change scope or interfaces: return a mismatch naming the conflict and smallest correction instead. Exception: a revised brief from A.
- Do not stop processes by command-line pattern; a stuck run is reported, `akrogon stop-run <run-id>` only.

Restated: no test edits, no new imports across the dependency boundary, no equality widening, no stash, no scope change without an A-issued revision.

## 6. Ordered steps

1. `hook-state-core.ts`: extend `WorkIdentity` + comment (criteria 1).
2. `declared-output-window.ts`: import `resolveStepOutputs`, populate the seven fields (criterion 1).
3. `step-commit.ts`: rewrite `sameIdentity` to the seven-field comparison (criterion 2).
4. `hook-state-tracking.ts`: carry `work_identity` in the replacement literal (criterion 3).
5. Commit once on this worktree's detached HEAD: `feat(design-close-evidence): store handoff facts on dispatch work identity`. No `Test-Change` trailer needed — no test file changes.

Advisory size: 4 files, under 25 turns.

## 7. Commands

Run these and only these, each through `akrogon run-check --name <label> -- <cmd>` from the worktree, citing the printed `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u1-tracking -- bun test ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/close-attempt-records.test.ts ./.claude/hooks/tests/dispatch-outcome.test.ts ./.claude/hooks/tests/hook-state.test.ts`

Run `bun install --frozen-lockfile --backend=copyfile` in the worktree first if `node_modules` is missing.

## 8. Done-when, evidence and report

All commands exit 0, the commit id returned, and the four report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
