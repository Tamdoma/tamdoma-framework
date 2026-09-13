# Brief 3: validator + manifest-enforcement batch-rule removal

## 1. Goal

Plan D9, D10: remove the batch-input requirement and `batch/*` evidence handling from `validate-parallel-execution.ts`, and delete the dead `batch/*` branch in `manifest-enforcement.ts` with its dedicated test file.

## 2. Acceptance criteria

1. `validate-parallel-execution.ts` no longer requires `batch_id`, `manifest_path`, or `batch_assignments_path` on a handoff: `validateBatchInputs` and `requiredBatchInputs` are gone.
2. `dispatchCarriesUnitEvidence` no longer counts `batch_assignments_path` or `batch/*` entries as unit evidence; `work.items`, `unit_spec_path`, and `units/*` entries still count.
3. The entry-admission loop no longer admits `batch/*` subroutines for a fired `unit_execution` mandate; admitted partitions are `units/*` and `allowed_prep` only. `isBatchSubroutine` is deleted if it has no remaining caller.
4. `validateUnitExecutionGate`'s all-`batch/*` early return is removed.
5. `manifest-enforcement.ts`: the `batch/*` branch in `validateBatchExecution` (the `subroutines.find(entry => entry.startsWith('batch/'))` path and its batch_id/batch_assignments checks) is removed; `test-manifest-enforcement-batch.ts` is deleted or reduced to whatever non-batch coverage remains.
6. `bun run hooks:typecheck` passes; the touched test files pass.

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D9, D10, note N1 (scope note for review).
- `.claude/hooks/validation/validate-parallel-execution.ts` — `isBatchSubroutine` ~line 347, `validateBatchInputs` ~line 373, `dispatchCarriesUnitEvidence` ~line 408, entry loop ~lines 440–490, `validateUnitExecutionGate` ~line 558.
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — `validateBatchExecution` ~lines 91–160.
- `.claude/hooks/tests/test-manifest-enforcement-batch.ts`
- `.claude/hooks/tests/test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts` — already rewritten by brief-2; make the code match them.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `validate-parallel-execution.ts`: delete `validateBatchInputs`, `requiredBatchInputs`, the `batch/*` branches in `dispatchCarriesUnitEvidence` and the entry loop, the all-`batch/*` early return in `validateUnitExecutionGate`, and `isBatchSubroutine` if unreferenced. Keep `units/*` and `allowed_prep` admission and all non-batch behavior byte-identical.
- `manifest-enforcement.ts`: remove the batch branch; keep the rest of `validateBatchExecution`'s non-batch behavior (or remove the function if it becomes a no-op — check remaining callers first).
- `test-manifest-enforcement-batch.ts`: delete if every case targeted the removed branch; otherwise reduce.
- Interfaces: `ParallelValidationResult`, `BatchValidationResult` (delete if unreferenced), `SkillFrontmatter` unchanged.

## 5. Do-not

- Do not change `units/*` or `allowed_prep` admission semantics.
- Do not touch skill files, injector, replay, or fixtures — briefs 1–2 own those.
- Do not remove `unit_execution` handling itself; only the batch-specific rules.
- Do not weaken the rewritten tests to make them pass; if a rewritten assertion conflicts with plan D9, return a mismatch naming the assertion and the plan line.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Reasons restated: the mandate's surviving lanes are `units/*` + `allowed_prep`; other surfaces belong to earlier briefs; tests are the contract.

## 6. Ordered steps

1. Read the rewritten test files; note every assertion about batch behavior.
2. Edit `validate-parallel-execution.ts` (criteria 1–4); run `bun run hooks:typecheck`.
3. Edit `manifest-enforcement.ts` + delete/reduce `test-manifest-enforcement-batch.ts` (criterion 5).
4. Run `test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts`, and any manifest-enforcement tests via `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts`.
5. Run `test_changed`.

Advisory size: ~4 files, under 30 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus `bun run hooks:typecheck` and the targeted test files.

## 8. Done-when, evidence and report

All six criteria met; typecheck output pasted; targeted test outputs pasted; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
