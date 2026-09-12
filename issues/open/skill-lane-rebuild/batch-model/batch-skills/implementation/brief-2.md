# Brief 2: parent edits + deletions

## 1. Goal

Plan D5, D6, D8 and the test rewrites they force: repoint the eight parents' `unit_execution` at their batch skills, set `parallel_max`/`units_per_agent_per_round`, delete `routes.batch` and `targets.subroutines` `batch/*` keys, delete all `batch/*` subroutine files and markers, update dev-build-astro's internal-mode plan and prep docs, and rewrite `test-parallel-execution-mandate.ts` + `test-batch-prep-enforcement.ts` for the new shape.

## 2. Acceptance criteria

1. No `routes.batch` key and no `context_loading.targets.subroutines` `batch/*` key remains on any of the eight parents (write-content, design-create-components, design-create-mockup, design-create-compositions, dev-build-astro, test-audit-technical-seo, test-audit-deliverable, arch-create-wireframe).
2. `unit_execution.subroutine_path` on each `unit_execution` parent names its batch skill (e.g. `write-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `design-shape-extraction-batch`, `design-variant-batch`, `design-compose-batch`, `arch-template-build-batch`). Key name unchanged.
3. `parallel_max: 2` on all eight parents (dev-build-astro 5 -> 2, test-audit-technical-seo 5 -> 2, test-audit-deliverable 3 -> 2, arch-create-wireframe 5 -> 2, others verify). `units_per_agent_per_round`: 8 on write-content/design-*/arch-*; 3 on test-audit-deliverable (unchanged) and test-audit-technical-seo (5 -> 3).
4. dev-build-astro keeps `parallel_mode: internal`, no `unit_execution`. Its `scope: page-assembly` `chosen_plan` drops `batch/page-assembly-batch` -> `prep/compute-batch-assignments` then spawn `dev-assemble-batch` workers (prose step) then `finalize/page-assembly-finalize`; same treatment for the content-extraction side. Prep docs' hardcoded `batch_size = 5` / `parallel_max: 5` / `units_per_agent_per_round: 5` become 8 / 2 / 8. test-audit-technical-seo's `compute-audit-batches.md` `units_per_agent_per_round: 5` becomes 3.
5. Deleted: every `subroutines/batch/` directory under the eight parents, `.claude/skills/_shared/subroutines/batch/batch-writer-base.md`, `.claude/skills/_template/subroutines/_example-batch.md`. Subroutine tables in parent SKILL.md bodies drop the `batch/*` rows; `unit_execution` prose names the batch skill + prep subroutine.
6. `grep -rn 'INJECTED LIBRARIES\|\.libraries\.md\|round-robin\|total_rounds' .claude/skills/` returns nothing (the `BEGIN/END INJECTED LIBRARIES` wrapper lines in SKILL.md bodies are removed; the `!` inject lines stay).
7. `test-parallel-execution-mandate.ts` and `test-batch-prep-enforcement.ts` rewritten for the new shape: catalog counts updated (no `batch` partition), batch-route exemption removed, batch-input assertions removed, prep allowlist assertions kept. Both files pass.

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D5, D6, D8, notes N2/N3.
- `.claude/skills/write-content/SKILL.md` — canonical parent frontmatter.
- `.claude/skills/dev-build-astro/SKILL.md` — internal-mode parent; `chosen_plan` block near the end.
- `.claude/hooks/tests/test-parallel-execution-mandate.ts` — catalog test around line 500, batch-route exemption around line 607.
- `.claude/hooks/tests/test-batch-prep-enforcement.ts`
- `.claude/hooks/tests/scan-context-loading.ts` — why `batch/*` keys must go with the files.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Eight parent SKILL.md files: frontmatter (`routes`, `context_loading.targets.subroutines`, `unit_execution.subroutine_path`, `parallel_max`, `batching.units_per_agent_per_round`), subroutine tables, marker lines.
- dev-build-astro: `chosen_plan` yaml block + `parallel_notes` + prep subroutine docs (`prep/compute-batch-assignments.md`, `prep/compute-content-batch-assignments.md`).
- test-audit-technical-seo: `prep/compute-audit-batches.md`.
- Deletions listed in criterion 5.
- Two test files rewritten.
- Interface: batch skill names from plan D1 (already created by brief-1); `unit_type` vocabularies unchanged.

## 5. Do-not

- Do not touch `inject-context.ts`, `replay-injection.sh`, the batch skill folders, or `test-inject-context.ts` — brief-1 owns them.
- Do not touch `validate-parallel-execution.ts` or `manifest-enforcement.ts` — brief-3. The mandate test rewrite here must match the current validator's post-brief-3 behavior only where the brief-3 surface is already decided in plan D9 (batch evidence rules); if a test assertion depends on validator code not yet changed, keep the assertion consistent with plan D9 and note it — brief-3 will make the code match.
- Do not edit blueprints, orchestrator docs, or `parallel.md`/`skill-partitioning-migration.md` (design exclusions; stale `subroutine_path` doc references are accepted per plan N3).
- Do not delete `prep/*` or `finalize/*` subroutines.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Reasons restated: brief-1 owns the new surface, brief-3 owns validator code; doc exclusions are locked design; prep/finalize subroutines are the surviving lane.

## 6. Ordered steps

1. Rewrite `test-parallel-execution-mandate.ts` and `test-batch-prep-enforcement.ts` for the target shape (red first where feasible).
2. Edit the eight parents' frontmatter + tables + markers (criteria 1–3, 5, 6).
3. dev-build-astro `chosen_plan` + prep docs; test-audit-technical-seo prep doc (criterion 4).
4. Delete `subroutines/batch/*`, `batch-writer-base.md`, `_example-batch.md` (criterion 5).
5. Run the two rewritten test files, then `test_changed`.

Advisory size: ~25 files, under 60 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus targeted runs of the two rewritten test files via `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts`.

## 8. Done-when, evidence and report

All seven criteria met; marker grep output pasted (empty); both rewritten test files' output pasted; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
