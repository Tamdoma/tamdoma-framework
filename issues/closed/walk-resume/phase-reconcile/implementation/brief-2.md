# Worker brief U2 — Stale-tuple sensors

Worktree: `/home/ivan/.akrogon/worktrees/framework/phase-reconcile-u2` (detached at leaf HEAD `bb5e674fb`; the tests are already committed). Run `bun install --frozen-lockfile --backend=copyfile` before tests.

## 1. Goal

Implement plan decision D6's remaining sites: dispatch and completion refusals under a stale phase tuple name `.claude/workflow/scripts/reconcile-phase.ts`, and the tuple guard's owner list gains it. Brief criterion 7.

## 2. Acceptance criteria

1. `validate-phase-sequence.ts`: when `state.phase` is set, `current_phase_index` is numeric, and `phases[index]?.name !== state.phase` (or index out of range), `validatePhaseSequence` returns `allowed: false` with a `[tamdoma][BLOCK][phase-sequence]` message containing `reconcile-phase.ts`. The silent remap in `getCurrentPhaseIndex` is removed — reconcile-on-read was rejected by the design. Index `3` vs `development-page-assembly-finalize` in `website/local-business-website` blocks (test 14b is the contract).
2. `posttool-core.ts`: the `refused` outcome's INFO emit appends a `run .claude/workflow/scripts/reconcile-phase.ts` pointer **only when** the snapshot's saved `phase` differs from `phases[snapshot.currentPhaseIndex]?.name`; plain stale completions (e.g. dispatched `phase-a` while current is `phase-b`) keep today's message unchanged.
3. `validate-progression-tuple.ts`: the refusal reason and emit message list all three checked writers: `advance-phase.ts`, `enter-blueprint.ts`, `reconcile-phase.ts`. Header comment updated the same way.

## 3. Read-first list

- `.claude/hooks/validation/validate-phase-sequence.ts` — `getCurrentPhaseIndex` :179-214 (the remap to delete), `validateResolvedTarget` :695+ where the explicit stale check belongs (it has `state`, `phases`, `target` in hand; return the block before slot math).
- `.claude/hooks/posttool/posttool-core.ts` — `checkedProgression` refusal payload carries `currentPhase` only; the stale-tuple detection needs `snapshot.phase` vs `phases[snapshot.currentPhaseIndex]?.name` — add a field on the refused outcome or compute inside `emitCheckedProgression` from `progression` + a re-read.
- `.claude/hooks/validation/validate-progression-tuple.ts` — reason string + comment ~:7-16, :84-97.
- `.claude/hooks/tests/validate-phase-sequence.test.ts` test `14b`; `.claude/hooks/tests/posttool-progression.test.ts` stale-tuple emit test — both already committed, they are the contract.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns: `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/validation/validate-progression-tuple.ts`, `.claude/hooks/posttool/posttool-core.ts`. No test file edits (locked).

Interface notes: `emitCheckedProgression`'s `refused` case may need a new boolean/field on the `refused` outcome (e.g. `staleTuple: boolean`) computed inside `checkedProgression` where `snapshot` and `progression.phases` are both in scope — that is the minimal diff. Removing the `getCurrentPhaseIndex` remap affects only stale tuples; the `-1` path for a phase name not in the blueprint stays.

Prerequisite: U1 landed on the leaf branch (`reconcile-phase.ts` exists and is the named operation). Shared test resource: none. Depends on: U1 (message names the new script).

## 5. Do-not, reasons and exceptions

- Do not touch `hook-state-checkpoint.ts`, `hook-state.ts`, `advance-phase.ts`, `reconcile-phase.ts`, `startup.md`, `invoke-contract.md` — other units own them. Exception: none.
- Do not add the pointer to refused outcomes that are not stale tuples (opened_at ≤ entered_at alone is not). Exception: none.
- `getCurrentPhaseIndex`'s name-not-found `-1` return stays — only the remap branches change. Exception: none.
- No test edits; a red planned test after your diff is a mismatch. Exception: none.
- Restated: the design rejects reconcile-on-read, so the remap is deleted rather than repaired; conflicts return to A as mismatch, resolved only by a revised brief.

## 6. Ordered steps

1. `validate-phase-sequence.ts`: delete the two remap branches in `getCurrentPhaseIndex` (stale-index-remap and name-remap-fail-closed WARN logic per plan — keep the rest) and add the explicit stale-tuple block in `validateResolvedTarget`.
2. `posttool-core.ts`: extend the `refused` outcome with the stale-tuple flag and append the pointer in `emitCheckedProgression`.
3. `validate-progression-tuple.ts`: three-writer message + comment.
4. Run targeted tests; commit.

Advisory size: ~3 files, under 20 turns.

## 7. Commands

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts`
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/posttool-progression.test.ts`

Keep output through `akrogon run-check --name u2-seq -- <cmd>` and `--name u2-progression -- <cmd>`; cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Test 14b green (stale tuple blocks naming reconcile-phase); stale-completion emit includes `reconcile-phase` only on a stale tuple; tuple guard message names all three writers; commit(s) on detached HEAD with IDs in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
