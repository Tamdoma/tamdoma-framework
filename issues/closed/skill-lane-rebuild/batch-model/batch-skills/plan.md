# Plan: batch-skills

## Decisions

- D1. Ten forked batch skills, one per deleted `batch/*` subroutine. Names: `write-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`, `arch-template-build-batch` (seed-shipped names where recorded in INTAKE; subroutine basename otherwise).
- D2. Batch skill frontmatter: `context: fork`, `agent: general-purpose`, `background: true`, `model: claude-opus-4-8`, `effort: medium`, `allowed-tools: [Read, Write]` (`dev-extract-batch`, `dev-assemble-batch` add `Bash`), `argument-hint: "[handoff-json-path]"`, `output-type: log`, no `subroutines/`, no `routes:`, no `parallelizable`, no `unit_execution`, no `lane`. Plus a `batch:` block: `parent` (skill name), `libraries` (parent-relative paths), `units` (unit_type -> parent subroutine id), `repairs` (repair.kind -> parent targeted subroutine).
- D3. `inject-context.ts` gains a batch mode: when frontmatter carries `batch:`, resolve `batch.parent`, emit the parent's `kit` docs, `context_loading.always` libraries and `batch.libraries`; read `work.items` and emit `## Subroutine:` sections for `batch.units[unit_type]` per distinct type present and `batch.repairs[kind]` per distinct repair kind. Unknown unit types emit nothing; the worker logs those units failed. Route resolution is skipped in batch mode.
- D4. Task section: two turns (turn 1 reads every `work.items[].spec_path`/`path` in one message; turn 2 writes all outputs plus the log in one message), no verification re-read, never read or write manifest or batch-assignments, log to `outputs.log_path` verbatim, `HALT` with the exact hook message on a blocked Write, return `DONE\nLog: <path>`. Log lines: `Route: whole-skill` (only valid form for a subroutine-less skill) and `Turns: <n>` (contract-only, no hook validates it).
- D5. Parent edits: delete `routes.batch` and the `context_loading.targets.subroutines` `batch/*` keys (scan-context-loading enforces a 1:1 key-to-file map; keeping keys fails `hooks:selftest`). `unit_execution.subroutine_path` value becomes the batch skill name (key name kept; only a validator error message reads it). `parallel_max: 2` on all eight parents. `units_per_agent_per_round`: 8 everywhere except `test-audit-deliverable` (3) and `test-audit-technical-seo` (5 -> 3; design says "audits 3").
- D6. `dev-build-astro` keeps `parallel_mode: internal`, no `unit_execution` (mixed mode is blocked). `parallel_max` 5 -> 2. `chosen_plan` for `scope: page-assembly` drops `batch/page-assembly-batch`; the plan becomes `prep/compute-batch-assignments` -> spawn `dev-assemble-batch` workers (prose step) -> `finalize/page-assembly-finalize`. Same for the content-extraction side. Prep docs' hardcoded `batch_size = 5` / `parallel_max: 5` become 8 / 2.
- D7. New `targeted/<kind>.md` repair subroutines: write-content `missing-sections`, `violations`; design-create-compositions `missing-slots`; dev-build-astro `missing-fields` (extraction), `failing-checks` (assembly). Each gets a `targets.subroutines` key and a `routes.targeted` entry; each reads the existing artifact plus its contract and changes only flagged parts.
- D8. Deletions: all `subroutines/batch/*` under the eight parents, `_shared/subroutines/batch/batch-writer-base.md`, `_template/subroutines/_example-batch.md`, and literal markers `INJECTED LIBRARIES`, `.libraries.md`, `round-robin`, `total_rounds` in skill text. The `BEGIN/END INJECTED LIBRARIES` markers in SKILL.md are inert (the idempotence check runs on spawn prompts, not skill files) — safe to delete.
- D9. `validate-parallel-execution.ts`: delete `validateBatchInputs`/`requiredBatchInputs`; drop `batch_assignments_path` and the `isBatchSubroutine` branch from `dispatchCarriesUnitEvidence`; delete the `batch/*` admission branch in the entry loop (admitted partitions: `units/*`, `allowed_prep`); delete the all-`batch/*` early return in `validateUnitExecutionGate`.
- D10. `manifest-enforcement.ts` `validateBatchExecution` becomes unreachable once no route lists `batch/*` entries. Delete the dead branch and `test-manifest-enforcement-batch.ts` — outside the brief's named surfaces, both positions agreed; recorded as a scope note for review.
- D11. `replay-injection.sh` learns batch mode: its declared-set computation reproduces D3 filtering so criterion 3 can run against the new skills. Two fixture handoffs: one unit type only, one carrying a `repair` unit.
- D12. Tests: extend `test-inject-context.ts` with batch-mode cases; rewrite `test-parallel-execution-mandate.ts` (batch catalog entries, batch-route exemption, `subroutine_path` expectations) and `test-batch-prep-enforcement.ts` (drop batch-input cases, keep prep allowlist).

## Open limitation

Blueprint-mode batch handoffs fail `skill-not-allowed-in-phase` at handoff write time (`phase.skill !== handoff.skill`; `make-batch-handoffs.sh` always emits `mode: blueprint` with the parent's phase name). Live dispatch is impossible until `blueprint-phase-split` lands. This leaf is verified through fixtures and replay-injection only; blueprint wiring is that leaf's surface.

## Plan notes for review

- N1. D10 deletes code outside the brief's named owned surfaces; both positions independently called for it as epic residue.
- N2. Criterion 5's `(test-audit-deliverable 3)` is narrower than the design's "audits 3"; D5 follows the design (both audit skills at 3).
- N3. `unit_execution.subroutine_path` keeps its key name though the value is now a skill name; renaming to `batch_skill` was considered and rejected as churn for one error-message field.

## Interfaces

- Handoff unit shape in `work.items`: `{unit_id, unit_type, path, spec_path?, output_path?, repair?: {kind, items}}` (written by batch-scripts; satisfied).
- `unit_type` values must equal `batch.units` keys; `repair.kind` values must equal `batch.repairs` keys. design-create-components reuses write-content's 16-type vocabulary mapping to `prep/content-shape-extraction`; test-check-batch keys on check categories (`universal`, `quality-criteria`, `category-rules` -> `checks/*`); test-audit-technical-seo splits meta-tag vs schema unit types across its two batch skills.
- `outputs.log_path` is written verbatim; `HALT` on blocked Write carries the exact hook message.

## Read-first

- `.claude/skills/_shared/scripts/inject-context.ts` — the script being extended.
- `.claude/skills/_shared/scripts/replay-injection.sh` — must learn batch mode.
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` — reference worker shape.
- `.claude/skills/write-content/SKILL.md` — canonical parent frontmatter (`unit_execution`, `routes`, `context_loading`).
- `.claude/skills/dev-build-astro/SKILL.md` — the `parallel_mode: internal` parent.
- `.claude/hooks/validation/validate-parallel-execution.ts` — validator being rewritten.
- `.claude/hooks/tests/scan-context-loading.ts` — the 1:1 targets.subroutines rule driving D5.
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` — dead batch branch (D10).
- `.claude/skills/_template/SKILL.md` — allowed-tools rule.
- `issues/open/skill-lane-rebuild/batch-model/batch-skills/{brief,design}.md`, `positions-A.md`, `positions-B.md`, `rebuttal-A.md`, `rebuttal-B.md`.

## Ordered checklist

1. Extend `inject-context.ts` batch mode + `test-inject-context.ts` cases (D3). Criterion 3 mechanism.
2. Update `replay-injection.sh` batch mode + two fixture handoffs (D11). Criterion 3.
3. Create the ten batch skill folders (D1, D2, D4). Criteria 1, 2.
4. Parent edits: `routes.batch` + `targets.subroutines` `batch/*` key deletion, `unit_execution` repoint, `parallel_max`/`units_per_agent_per_round`, subroutine table rows (D5, D6). Criterion 5.
5. New `targeted/<kind>.md` files + `targets.subroutines` keys + `routes.targeted` entries (D7). Criterion 4.
6. Deletions: `subroutines/batch/*`, `batch-writer-base.md`, `_example-batch.md`, markers (D8). Criterion 5.
7. `validate-parallel-execution.ts` rewrite (D9) + `manifest-enforcement.ts` dead branch (D10). Criterion 6.
8. Test rewrites: `test-parallel-execution-mandate.ts`, `test-batch-prep-enforcement.ts`, `test-manifest-enforcement-batch.ts` (D10, D12). Criterion 6.

## Verification

- `replay-injection.sh` on both fixture handoffs prints exactly the expected document set (criterion 3).
- Fixture/sample log asserts `Route:` and `Turns:` lines exist (criterion 2).
- `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0 (criterion 7).
- `grep -rn 'INJECTED LIBRARIES\|\.libraries\.md\|round-robin\|total_rounds' .claude/skills/` returns nothing outside `_shared/scripts` mechanism references (criterion 5).
