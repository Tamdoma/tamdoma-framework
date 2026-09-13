# Implementation brief: batch-skills

## 1. Goal

Implement plan.md D1–D12: ten forked batch skills on the write-batch pattern, an `inject-context.ts` batch mode that selects parent subroutines by handoff `work.items` unit types and repair kinds, parent frontmatter edits and `batch/*` deletions, five `targeted/<kind>.md` repair subroutines, and the `validate-parallel-execution.ts` + `manifest-enforcement.ts` batch-rule removal with test rewrites.

## 2. Acceptance criteria

1. Ten `.claude/skills/<name>-batch/SKILL.md` exist (names per plan D1) with `context: fork`, `agent: general-purpose`, `background: true`, `model: claude-opus-4-8`, `effort: medium`, no `lane`, `allowed-tools` [Read, Write] (+Bash for dev-extract-batch, dev-assemble-batch), and a `batch:` block (`parent`, `libraries`, `units`, `repairs`).
2. Each batch skill's task section mandates two turns, no verification re-read, no manifest writes, log to `outputs.log_path` verbatim, HALT with hook message on blocked Write; log contract includes `Route: whole-skill` and `Turns:` lines; a fixture check asserts both lines exist in a sample log.
3. `inject-context.ts` batch mode emits unit subroutines only for unit types present in the handoff and `targeted/<kind>` only when a unit carries `repair.kind`; `replay-injection.sh` on two fixture handoffs (one type only, one with a repair unit) shows exactly the expected documents.
4. Five `subroutines/targeted/<kind>.md` exist: write-content `missing-sections` + `violations`, design-create-compositions `missing-slots`, dev-build-astro `missing-fields` + `failing-checks`; each reads the existing artifact plus its contract and changes only flagged parts.
5. `subroutines/batch/*`, `_shared/subroutines/batch/batch-writer-base.md`, `_template/subroutines/_example-batch.md`, and markers `INJECTED LIBRARIES`, `.libraries.md`, `round-robin`, `total_rounds` are gone from `.claude/skills/`; `unit_execution.subroutine_path` names the batch skill; `parallel_max: 2` on all eight parents; `units_per_agent_per_round` 8 (test-audit-deliverable and test-audit-technical-seo: 3).
6. `validate-parallel-execution.ts` no longer requires batch_id/manifest_path/batch_assignments_path and no longer treats `batch/*` entries as unit evidence; `manifest-enforcement.ts` dead `batch/*` branch and `test-manifest-enforcement-batch.ts` removed; asserting tests rewritten.
7. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` (binding decisions)
- `.claude/skills/_shared/scripts/inject-context.ts`, `replay-injection.sh`
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` (reference worker)
- `.claude/skills/write-content/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`
- `.claude/hooks/validation/validate-parallel-execution.ts`, `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts`
- `.claude/hooks/tests/scan-context-loading.ts` (1:1 targets.subroutines rule)
- `.claude/skills/_template/SKILL.md`
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Units

- brief-1: mechanism + new skill surface — injector batch mode + tests, replay-injection batch mode + fixtures, ten batch skills, five `targeted/<kind>.md` files with their `targets.subroutines` keys and `routes.targeted` entries.
- brief-2: parent edits + deletions — `routes.batch` and `targets.subroutines` `batch/*` key removal, `unit_execution` repoint, `parallel_max`/`units_per_agent_per_round`, subroutine table rows, dev-build-astro `chosen_plan`/prep docs, all deletions and marker removal, `test-parallel-execution-mandate.ts` and `test-batch-prep-enforcement.ts` rewrites.
- brief-3: validator + manifest-enforcement — `validate-parallel-execution.ts` rewrite, `manifest-enforcement.ts` dead branch, `test-manifest-enforcement-batch.ts` removal.

## 5. Do-not

- Do not edit blueprints, orchestrator docs, or add an analytics column (design exclusions).
- Do not add `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, or `lane` to batch skills.
- Do not keep `targets.subroutines` `batch/*` keys after deleting the files (scan fails).
- Do not rename `unit_execution.subroutine_path` (plan note N3).
- Do not weaken acceptance criteria; return a mismatch instead.

## 6. Verification

- `test_changed`: `: "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify` per unit.
- Final: `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, replay-injection on both fixtures, marker grep.

## 7. Known limitation

Blueprint-mode batch handoffs fail `skill-not-allowed-in-phase` until blueprint-phase-split; verification is fixture/replay only.
