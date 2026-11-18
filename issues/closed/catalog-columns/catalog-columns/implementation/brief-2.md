# Sub-brief 2: remove key-inputs/key-outputs from producer surfaces

## 1. Goal

Nothing produces the key-inputs/key-outputs columns again (plan decision D3, leaf criterion 1). Remove every `key inputs`/`key outputs` column and `key_inputs`/`key_outputs` field from your owned producer files, including the whole of `meta-update-skill-subroutines/SKILL.md`.

## 2. Numbered acceptance criteria

1. After your edits `grep -niE "key inputs|key outputs|key_inputs|key_outputs" <each owned file>` returns nothing.
2. In `meta-update-skill-subroutines/SKILL.md` the `## Subroutines` catalog loses only its two key cells per row (header, separator, data) — the same treatment as U1's standard shape; every id row preserved.
3. Prose around removals stays grammatical: e.g. `skill-shape-contract.md` keeps a coherent field table, `common-boilerplate.md` keeps required columns and sort rules, `whole-skill-default.md` keeps the required-columns and sort sentence.

## 3. Read-first list

- `.claude/skills/_template/SKILL.md` (:175-180 catalog block)
- `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` (whole file, 186 lines — it describes the table updater prose)
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` (:7-41, :320-445)
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` (:106-116, :185-195, :395-410)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (all in this worktree):

- `.claude/skills/_template/SKILL.md` — drop the two cells from the catalog table (:177 header, separator, the `[partition]/[name]` row).
- `.claude/skills/meta-create-skill/kit/skill-template.md` — drop the two cells from the apply-change row table (:87-89): header, separator, `targeted/apply-change` row.
- `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — drop the two cells from the catalog table (:93 header, separator, all rows).
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` — drop the two cells from the :391 header and its separator row; rewrite :394 to `Required columns are `id`, `purpose`, `use when`, and `multi-fit`. Sort rows lexicographically by `id.` (drop the include-key-columns clause).
- `.claude/skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md` — drop required-inputs rows :42-43 (`key_inputs`, `key_outputs`); drop the two cells from the pattern header :86; rewrite the build row :117 to `| `[subroutine_id]` | [purpose] | [use_when] | [multi_fit] |`; rewrite :120 to keep only `The four required columns are `id`, `purpose`, `use when`, and `multi-fit`. Reject specs missing `use_when` or `multi_fit`.` Check surrounding steps for now-dangling references.
- `.claude/skills/meta-update-skill-subroutines/kit/subroutine-spec-template.yaml` — delete lines :104-105 (`key_inputs: null`, `key_outputs: null`).
- `.claude/skills/meta-update-skill-subroutines/libraries/subroutine-spec-schema.md` — delete the `key_inputs:`/`key_outputs:` lines inside the three `skill_table_update` examples (:359-360, :400-401, :439-440). The required-fields table row for `skill_table_update` (:26) stays as `Valid catalog row fields`.
- `.claude/skills/meta-update-skill-subroutines/SKILL.md` (whole file) — drop the two cells from its `## Subroutines` catalog table (:108 header, separator, four data rows; every id row preserved); rewrite the `skill_table_update` field-list row :191 to `| `skill_table_update` | object | Exact `id`, `purpose`, `use_when`, `multi_fit` |`; delete `key_inputs`/`key_outputs` lines :403-404 in the example.
- `.claude/skills/_shared/common-boilerplate.md` — delete the `Optional columns:` block :112-114 (the two bullet lines and their `Optional columns:` heading line).
- `.claude/workflow/skill-shape-contract.md` — delete the `key inputs/outputs` field-table row :23.

Chunks that must land first: none. Shared test resource: none. Worker worktree created at lane HEAD `1e182f02d2`.

## 5. Do-not, reasons and exceptions

- Do not edit any `.claude/skills/*/SKILL.md` other than `meta-update-skill-subroutines/SKILL.md` — U1 owns the other catalogs; touching them collides with parallel commits.
- Do not edit `learnings/*` (U3), any `.jsonl`, or test files — recorded transcripts keep old text by design; no tests exist for this leaf.
- Do not restructure sections beyond the listed removals — the leaf proves absence by grep and id-set diff, not by prose review.
- Do not run `git stash` — all worktrees share one stash. To set work aside, commit WIP then `git reset --soft 1e182f02d2` and make your single returned commit.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

Restated: edit only the ten listed files, only removing key-column/field content.

## 6. Ordered steps

1. `_template/SKILL.md`, `kit/skill-template.md`, `kit/partitioned-skill-template.md`, `meta-update-skill-subroutines/SKILL.md` catalog: drop last two cells of every table row (criterion 1-2).
2. `whole-skill-default.md`: two cells + sentence rewrite (criterion 3).
3. `skill-table.md`: rows, header cells, build row, sentence (criteria 1,3).
4. `subroutine-spec-template.yaml`, `subroutine-spec-schema.md`, `meta-update-skill-subroutines/SKILL.md` field list and example: delete the named lines (criterion 1).
5. `common-boilerplate.md`, `skill-shape-contract.md`: delete the named lines (criteria 1,3).
6. Run the section-7 checks; fix any file they flag.

Advisory size: 10 files, ~40 turns.

## 7. Commands

Run inside this worktree:

- `akrogon run-check --name u2-grep -- sh -c '! grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude/skills/_template .claude/skills/meta-create-skill/kit .claude/skills/meta-create-skill/subroutines .claude/skills/meta-update-skill-subroutines .claude/skills/_shared/common-boilerplate.md .claude/workflow/skill-shape-contract.md'` (must return nothing; note `meta-create-skill/SKILL.md` itself is U1's — exclude it: grep only the dirs/files listed, `meta-create-skill/kit` and `meta-create-skill/subroutines` cover your parts).
- `bun run skills:scan` and report the Summary line (exit 0 expected; new findings on `meta-update-skill-subroutines` mean a broken table).

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All ten files edited, grep clean, one commit on your worktree HEAD containing only these files. Commit message like `docs(catalog-columns): remove key-inputs/key-outputs columns and fields from skill producers`. No Test-Change trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
