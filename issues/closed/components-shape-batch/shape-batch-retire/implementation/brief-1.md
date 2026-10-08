# Brief 1: Retire batch path in design-create-components (plan D1, W1)

## 1. Goal

`design-create-components` becomes a plain routed skill: the `prep` route, `unit_execution`, `allowed_prep` and every parallel-only frontmatter declaration are removed, and the `prep/compute-batch-assignments` subroutine file and catalog row are gone. Plan decisions D1; leaf plan at `issues/open/components-shape-batch/shape-batch-retire/plan.md` in the registered checkout.

## 2. Acceptance criteria

1. `bun run skills:scan` exits 0 in your worktree after the edit.
2. SKILL.md contains zero occurrences of `unit_execution`, `allowed_prep`, `parallelizable`, `parallel_max`, `parallel_reason`, `parallel_dimension`, `output_structure`, `shared_inputs`, `unique_inputs`, `parallel_notes`, `batch_assignments_pattern`, `prep/compute-batch-assignments`, and `design-shape-extraction-batch`.
3. `routes:` contains exactly `default:` (→ `phases/whole-skill-default`) and `targeted:` (→ `targeted/apply-change`); no `prep:` key.
4. The `## Subroutines` table lists exactly the remaining on-disk subroutines (analysis/gap-analysis, analysis/section-extraction, analysis/shape-merge, build/component-construction, phases/whole-skill-default, prep/content-shape-extraction, targeted/apply-change, validation/markdown-field-coverage, validation/visual-validation) and `subroutines/prep/compute-batch-assignments.md` does not exist.
5. No other text in SKILL.md claims parallel or batch execution; leave every other line untouched.

## 3. Read-first list

- `.claude/skills/design-create-components/SKILL.md` (all of it; frontmatter :50-100, routes :138-144, table ~:170-185)
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (deletion target)
- `.claude/hooks/validation/validate-parallel-execution.ts:555-565` (why `parallelizable: true` cannot survive without `unit_execution.batching`)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/shape-batch-retire-u1`):

- `.claude/skills/design-create-components/SKILL.md` — edits below.
- `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — delete file.

SKILL.md edits:
- `context_loading.targets.subroutines`: delete the `prep/compute-batch-assignments: {libraries: []}` entry (2 lines, ~:61-62).
- Delete the whole parallel block: `parallelizable: true`, `parallel_max: 5`, `parallel_reason`, `unit_execution` (incl. `spec_path_pattern`, `manifest_path_pattern`, `batch_assignments_pattern`, `subroutine_path: design-shape-extraction-batch`, `batching`, `allowed_prep`), `parallel_dimension`, `output_structure`, `shared_inputs` list, `unique_inputs` list (`batch_assignments_path`, `batch_id`), `parallel_notes` block (~:77-100).
- `routes:` delete `prep:` and its `- prep/compute-batch-assignments` entry (~:141-142). Keep `default:` and `targeted:`.
- `## Subroutines` table: delete the `prep/compute-batch-assignments` row (~:177).

Interfaces: none new. `context:` stays `fork`; `tools`/`allowed-tools` unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `prep/content-shape-extraction.md`, `shape-merge.md`, `phases/whole-skill-default.md`, any blueprint, any test, or `.claude/skills/design-shape-extraction-batch/` — other workers own them; double edits would collide on cherry-pick.
- Do not touch `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — explicitly kept by the design (different skill).
- Do not "fix" unrelated wording or reflow the file — minimal diff.
- Do not run `hooks:selftest` or write `checksums.json` — owned by wave 2/A.
- If the frontmatter shape differs from this brief's line numbers (e.g. an extra consumer of `shared_inputs` exists elsewhere), return a mismatch with evidence instead of guessing — exception: a revised brief from A.

Reasons and exceptions restated: scope is exactly the owned paths; other files are other workers' or out of scope; any surprise returns as a mismatch.

## 6. Ordered steps

1. Read SKILL.md fully; apply the edits above (criterion 3, 5).
2. `git rm .claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (criterion 4).
3. Grep the file for every token in criterion 2 (criterion 2).
4. Run `bun run skills:scan` in the worktree; paste result (criterion 1). Also `bun run hooks:verify-libraries` — it regenerates `.claude/hooks/tests/context-loading-coverage.md`; let it update and include that file's diff in your commit (the regenerated table drops `prep/compute-batch-assignments` from the design-create-components row and drops the `design-shape-extraction-batch` row — verify both before committing).
5. Commit on the detached worktree: `git add -A` the owned paths only, message `refactor: retire batch route from design-create-components` — no Test-Change trailer needed (SKILL.md and the coverage doc are not test files under `src/test-files.ts` rules for this repo, and the coverage doc is generated).

Advisory size: 2 files + 1 regenerated, under 15 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7` — run once at the end; `contracts:verify` may flag blueprint `route: prep` entries another worker owns; if its only failures name those blueprint files, report it as a known cross-worker dependency rather than repairing.

## 8. Done-when, evidence and report

Done when skills:scan is green, the deleted file and skill batch declarations are gone, `context-loading-coverage.md` is regenerated, and your commit is on the worktree's detached HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <id>
