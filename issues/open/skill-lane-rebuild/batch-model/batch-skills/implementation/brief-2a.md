# Brief 2a: parent frontmatter edits + deletions (mechanical)

## 1. Goal

Plan D5, D6, D8: repoint `unit_execution.subroutine_path` at batch skills, set `parallel_max`/`units_per_agent_per_round`, delete `routes.batch` + `targets.subroutines` `batch/*` keys, delete `batch/*` files and markers, fix dev-build-astro's `chosen_plan` and prep docs. No test files in this brief.

## 2. Acceptance criteria

1. No `routes.batch` key and no `context_loading.targets.subroutines` `batch/*` key remains on the eight parents: write-content, design-create-components, design-create-mockup, design-create-compositions, dev-build-astro, test-audit-technical-seo, test-audit-deliverable, arch-create-wireframe.
2. `unit_execution.subroutine_path` values: write-content -> `write-batch`; design-create-components -> `design-shape-extraction-batch`; design-create-mockup -> `design-variant-batch`; design-create-compositions -> `design-compose-batch`; test-audit-technical-seo -> `test-meta-tag-batch, test-schema-batch` (two skills — use a yaml list or comma string matching the field's current type; if the field is a plain string, use a list); test-audit-deliverable -> `test-check-batch`; arch-create-wireframe -> `arch-template-build-batch`. dev-build-astro has no `unit_execution` — skip it.
3. `parallel_max: 2` on all eight parents. `units_per_agent_per_round`: 8 on write-content/design-*/arch-create-wireframe; 3 on test-audit-deliverable (already 3) and test-audit-technical-seo (5 -> 3).
4. dev-build-astro: `parallel_max` 5 -> 2; the `scope: page-assembly` `chosen_plan` block drops `batch/page-assembly-batch` so it reads `prep/compute-batch-assignments` then `finalize/page-assembly-finalize`, with one added prose line that the batch step is now `dev-assemble-batch` worker spawns between prep and finalize; same for the content-extraction plan if it names `batch/content-extraction-batch` (-> `dev-extract-batch`). `prep/compute-batch-assignments.md` and `prep/compute-content-batch-assignments.md`: `batch_size = 5`/`parallel_max: 5`/`units_per_agent_per_round: 5` -> 8 / 2 / 8. `test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`: `units_per_agent_per_round: 5` -> 3, `parallel_max: 5` -> 2.
5. Deleted: every `subroutines/batch/` directory under the eight parents, `.claude/skills/_shared/subroutines/batch/batch-writer-base.md`, `.claude/skills/_template/subroutines/_example-batch.md`. Subroutine tables in parent SKILL.md bodies drop `batch/*` rows.
6. `grep -rn 'INJECTED LIBRARIES\|\.libraries\.md\|round-robin\|total_rounds' .claude/skills/` returns nothing. Remove `<!-- BEGIN INJECTED LIBRARIES -->` / `<!-- END INJECTED LIBRARIES -->` wrapper lines from parent SKILL.md bodies; keep the `!` inject lines inside them.

## 3. Read-first (only these)

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D5, D6, D8.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

Do NOT read whole SKILL.md files. Locate each edit with `grep -n` and change only those lines. The patterns to find per parent SKILL.md:

- `grep -n '  batch:' SKILL.md` — the `routes.batch` block (delete the key line and its list items until the next key at the same indent).
- `grep -n 'batch/' SKILL.md` — `targets.subroutines` `batch/*` keys (delete the key + its `libraries:` block) and table rows containing `batch/` (delete the row).
- `grep -n 'subroutine_path\|parallel_max\|units_per_agent_per_round' SKILL.md` — value edits.
- `grep -n 'INJECTED LIBRARIES' SKILL.md` — marker lines to delete.

## 4. Change list and interfaces

- Eight parent SKILL.md files (frontmatter + tables + markers).
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`, `compute-content-batch-assignments.md`; `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`.
- Deletions per criterion 5.
- Batch skill names (already exist): write-batch, design-shape-extraction-batch, design-variant-batch, design-compose-batch, dev-extract-batch, dev-assemble-batch, test-meta-tag-batch, test-schema-batch, test-check-batch, arch-template-build-batch.

## 5. Do-not

- Do not touch test files — brief-2b.
- Do not touch `inject-context.ts`, `replay-injection.sh`, batch skill folders, validators — other briefs.
- Do not edit blueprints, orchestrator docs, `parallel.md`, or `skill-partitioning-migration.md` (design exclusions).
- Do not delete `prep/*` or `finalize/*` subroutines.
- Do not read whole files; grep-locate then edit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Reasons restated: test rewrites are brief-2b; doc exclusions are locked design; prep/finalize subroutines are the surviving lane; whole-file reads are what exhausted prior workers.

## 6. Ordered steps

1. Per parent SKILL.md: delete `routes.batch` block, `targets.subroutines` `batch/*` keys, `batch/*` table rows, marker lines; set `subroutine_path`, `parallel_max`, `units_per_agent_per_round` (criteria 1–3, 6).
2. dev-build-astro `chosen_plan` + `parallel_notes` + its two prep docs; test-audit-technical-seo prep doc (criterion 4).
3. `git rm -r` the `subroutines/batch/` dirs, `batch-writer-base.md`, `_example-batch.md` (criterion 5).
4. Run the marker grep (criterion 6) and `test_changed`.

Advisory size: ~15 edited files + ~12 deleted files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`.

## 8. Done-when, evidence and report

All six criteria met; marker grep output pasted (empty); `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
