# Brief 1b: remaining nine batch skills + three targeted files

## 1. Goal

Plan D1, D2, D4, D7 (remainder): create the nine remaining batch skills copying the `write-batch` pattern, and the three remaining `targeted/<kind>.md` files with their parent frontmatter entries.

## 2. Acceptance criteria

1. Nine `.claude/skills/<name>-batch/SKILL.md` exist, same shape as `write-batch` (created in brief-1a — copy its structure exactly): `design-shape-extraction-batch`, `design-variant-batch`, `design-compose-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`, `arch-template-build-batch`.
2. Each has the frontmatter per plan D2 (`allowed-tools` adds `Bash` only for `dev-extract-batch` and `dev-assemble-batch`) and the task section per plan D4 (two turns, no verification re-read, no manifest writes, log to `outputs.log_path` verbatim, HALT with hook message on blocked Write, `DONE\nLog: <path>`; `Route: whole-skill` + `Turns:`).
3. Each `batch:` block carries `parent`, `libraries` (= the parent's current `context_loading.targets.subroutines` entry for the corresponding `batch/<name>` key), `units` (unit_type -> parent subroutine), `repairs` where a repair kind applies.
4. `design-create-compositions/subroutines/targeted/missing-slots.md` and `dev-build-astro/subroutines/targeted/missing-fields.md` + `failing-checks.md` exist, each reading the existing artifact plus its contract and changing only flagged parts; each gets a `context_loading.targets.subroutines` key and a `routes.targeted` entry on its parent.
5. `bun .claude/skills/_shared/scripts/inject-context.ts <each-batch-skill> <fixture-handoff>` exits 0 for a fixture carrying that skill's unit types (reuse or extend brief-1a's fixtures; add fixture handoffs only where a skill's unit types differ).

## 3. Read-first (only these)

- `issues/open/skill-lane-rebuild/batch-model/batch-skills/plan.md` — D1, D2, D4, D7.
- `.claude/skills/write-batch/SKILL.md` — the pattern to copy (created by brief-1a).
- The old batch subroutine each skill replaces, for its per-unit routing and `unit_type` vocabulary:
  - `design-shape-extraction-batch` <- `design-create-components/subroutines/batch/shape-extraction-batch.md`: all 16 write-content unit types -> `prep/content-shape-extraction`.
  - `design-variant-batch` <- `design-create-mockup/subroutines/batch/variant-batch.md`: variant units -> `build/variant-builder`.
  - `design-compose-batch` <- `design-create-compositions/subroutines/batch/composition-batch.md`: custom pages -> `build/page-composition`, template pages -> `build/template-composition`.
  - `dev-extract-batch` <- `dev-build-astro/subroutines/batch/content-extraction-batch.md`: page units -> `phases/content-extraction`.
  - `dev-assemble-batch` <- `dev-build-astro/subroutines/batch/page-assembly-batch.md`: page units -> `phases/page-assembly`.
  - `test-meta-tag-batch` <- `test-audit-technical-seo/subroutines/batch/meta-tag-batch.md`: meta-tag units -> `planning/meta-tag-generation`.
  - `test-schema-batch` <- `test-audit-technical-seo/subroutines/batch/schema-batch.md`: schema units -> `planning/schema-recommendation`.
  - `test-check-batch` <- `test-audit-deliverable/subroutines/batch/check-batch.md`: `universal`/`quality-criteria`/`category-rules` -> `checks/<same>`.
  - `arch-template-build-batch` <- `arch-create-wireframe/subroutines/batch/template-build-batch.md`: template-type units -> `patterns/section-referencing`.
- Each parent's SKILL.md frontmatter only, for the `batch/<name>` `targets.subroutines` library set and `unit_type` vocabulary in prep docs where the old subroutine doesn't state it.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Nine new SKILL.md files; three new `targeted/<kind>.md` files; parent frontmatter additions (`targets.subroutines` keys + `routes.targeted` entries) for the three new targeted files only.
- `unit_type` keys must equal what the parent's manifest/prep emits. Where the old batch subroutine or prep doc does not state the vocabulary, use the `batch_type`/category names the prep doc emits (test-audit-technical-seo: `meta-tags`/`schema` per `prep/compute-audit-batches.md`; verify before writing). If a vocabulary cannot be determined, return a mismatch naming the parent and missing source.
- `repairs` maps: `design-compose-batch` -> `missing_slots: targeted/missing-slots`; `dev-extract-batch` -> `missing_fields: targeted/missing-fields`; `dev-assemble-batch` -> `failing_checks: targeted/failing-checks`. Others have no repair kinds — omit `repairs`.

## 5. Do-not

- Do not delete `batch/*` subroutines, `routes.batch` keys, or `targets.subroutines` `batch/*` keys — brief-2.
- Do not touch `inject-context.ts`, `replay-injection.sh`, `test-inject-context.ts`, `write-batch`, or write-content's targeted files — brief-1a owns them.
- Do not touch validators — brief-3.
- Do not add `subroutines/`, `routes:`, `parallelizable`, `unit_execution`, or `lane` to batch skills.
- Do not read files outside the read-first list.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Reasons restated: brief-2 owns deletions and parent frontmatter removals; brief-1a owns the mechanism and reference skill; batch skills must stay subroutine-less.

## 6. Ordered steps

1. Create the three `targeted/<kind>.md` files + parent frontmatter keys/routes entries (criterion 4).
2. Create the nine batch skills, copying `write-batch` (criteria 1–3).
3. Run `inject-context.ts` per skill against a fixture handoff; paste outputs (criterion 5).
4. Run `test_changed`.

Advisory size: ~15 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a8b7920ea9893c8dd9d2a6062a34a9f5733084f0`, plus the per-skill `inject-context.ts` runs.

## 8. Done-when, evidence and report

All five criteria met; per-skill injector exits pasted; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
