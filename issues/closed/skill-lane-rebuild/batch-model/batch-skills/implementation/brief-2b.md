# Brief 2b: rewrite mandate + batch-prep tests for the new shape

## 1. Goal

Plan D9/D12 test side: rewrite `test-parallel-execution-mandate.ts` and `test-batch-prep-enforcement.ts` so they assert the post-change reality — no `batch` partition in the catalog, no batch-route exemption, no batch-input requirements, `units/*` + `allowed_prep` as the only admitted lanes.

## 2. Acceptance criteria

1. `test-parallel-execution-mandate.ts` catalog test updated: entry counts recomputed after `subroutines/batch/` deletion (no `batch` partition); `UNIT_EXECUTION_SKILLS` unchanged (all parents keep `unit_execution`); the blueprint-phase test's batch-route skip removed (no route lists `batch/*` anymore).
2. Assertions requiring `batch_id`/`manifest_path`/`batch_assignments_path` are removed; assertions that `batch/*` entries count as unit evidence are removed; `units/*` and `allowed_prep` admission assertions kept.
3. `test-batch-prep-enforcement.ts`: batch-input cases removed; prep allowlist cases kept.
4. Both files pass against the current tree (brief-2a already deleted the batch subroutines; brief-3 will remove the validator code — where a test asserts validator behavior not yet removed, write the assertion for the post-D9 behavior and mark it, or defer that assertion to brief-3's run; prefer writing for post-D9 and noting it in the report).

## 3. Read-first (only these)

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D9, D12.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` — the file being rewritten; catalog test ~line 498, blueprint-phase test ~line 580.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts`
- `.claude/hooks/validation/validate-parallel-execution.ts` — only to know which functions the tests exercise (`isBatchSubroutine` ~347, `validateBatchInputs` ~373, `dispatchCarriesUnitEvidence` ~408, entry loop ~440–490, `validateUnitExecutionGate` ~558).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Two test files rewritten. No production code changes in this brief.
- Interface: `validateParallelExecution({taskContent, fullSkillPath, skillName, handoffSubroutines, handoffInputs, workItems, blueprint, phase})` returns `{allowed, code?, message?, warning?}`; `PARALLEL_EXECUTION_MANDATE_CODE` unchanged.

## 5. Do-not

- Do not edit `validate-parallel-execution.ts` or `manifest-enforcement.ts` — brief-3.
- Do not edit skill files or fixtures — briefs 1a/1b/2a.
- Do not weaken assertions to force green; if a post-D9 assertion fails against pre-D9 code, note it in the report rather than deleting it.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Reasons restated: validator code is brief-3's surface; tests are the contract the code must satisfy.

## 6. Ordered steps

1. Rewrite `test-parallel-execution-mandate.ts` (criteria 1, 2).
2. Rewrite `test-batch-prep-enforcement.ts` (criterion 3).
3. Run both files; paste outputs; note any failures attributable to brief-3's pending code change (criterion 4).
4. Run `test_changed`.

Advisory size: 2 files, under 30 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-parallel-execution-mandate.ts` and the same for `test-batch-prep-enforcement.ts`.

## 8. Done-when, evidence and report

All four criteria met; both test outputs pasted; `test_changed` output pasted; any pre-D9 failures explicitly attributed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
