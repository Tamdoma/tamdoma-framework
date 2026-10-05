# Brief 3 — scan slice C (unit subroutines)

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Produce the scan slice for the 18 unit subroutines under `.claude/skills/write-content/subroutines/units/` (plan D1-D3, leaf `write-content-contradictions`). You are a finder, not a fixer: you change no code file anywhere.

## 2. Numbered acceptance criteria

1. `implementation/scan-C.md` exists at `<LEAF>/implementation/scan-C.md`, covering every assigned file completely.
2. Every candidate row quotes both sides verbatim with `file:line`, gives class (`true` / `look-alike` / `unsure`), provenance (`same-file` / `cross-file`), kind (`contradiction` / `stale-fact` / `wrong-fact`), and one line on why the two statements apply to the same situation. For stale-fact rows the "other side" is the current outside fact and its source; for wrong-fact rows, the correct computation.
3. `implementation/claims-C.md` exists: a normalized claims table (claim id, proposition in one line, `file:line`, value) for every checkable proposition in the assigned files — numbers, thresholds, formats, enum values, step orders, file names, halt codes, statuses, defaults, and claims of external fact.
4. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md`, `<LEAF>/plan.md` (decisions D1-D8)
- Assigned files (read every line): all 18 files under `.claude/skills/write-content/subroutines/units/` — buying-guide, case-study-page, category-page, commerce-functional, comparison-page, core-about, core-contact, core-homepage, core-pricing, industry-page, legal-page, location-page, product-page, resource-page, service-page, solution-page (16 `*-page` plus the two `core-*`/`commerce` variants as named).
- Shared context (read; contradiction sides here count — unit files frequently disagree with the skill contract on output paths, section names, halt codes and evidence-table shape):
  - `.claude/skills/write-content/SKILL.md`
  - `.claude/skills/write-content/kit/contracts.md`
  - `.claude/skills/write-content/kit/templates.md`
  - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (unit_spec field names and output_relpath rules)

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/scan-C.md`, `<LEAF>/implementation/claims-C.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Worktree for reading: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions`. No shared test resource. No prerequisite units.

## 5. Do-not, reasons and exceptions

- Do not edit, rename, or commit any file under the worktree; artifacts go only to the leaf folder (requireClean rejects dirty worktrees). Exception: none.
- Do not mark a row `true` unless the two sides genuinely apply to the same case (per-page-type stricter rule vs general default = look-alike). Exception: none.
- Do not "fix" wording or rewrite; verbatim quotes only. Exception: none.
- Do not drop candidates involving the "IA Page Type" mapping table or `unit_type` derivation; record them with provenance `excluded-surface` so the merge can mark them sibling-owned (`pagetype-forms`). Exception: none.
- Do not propose sides; classification and verbatim evidence only. Exception: none.
- Restated: finder only — quote verbatim, classify honestly, write artifacts to the leaf folder, touch nothing else.

## 6. Ordered steps

1. Read plan D1-D3, shared context files, then each assigned file end to end. ~18 files, ~6,800 lines incl. context; under 100 turns.
2. Emit `claims-C.md` while reading — pay special attention to output directory names (`core-pages/` vs `pricing-pages/` etc.), required sections, evidence-table columns, halt codes, and manifest update rules, comparing each unit against contracts.md/templates.md.
3. Emit `scan-C.md` rows per section 2.2. Number rows `C1..Cn`.
4. Re-verify each quoted line still says what the row claims (open the file at the cited line before writing the row).

## 7. Commands

No code changes: `test_changed` does not apply. Use `grep -rn` for cross-file claim checks.

## 8. Done-when, evidence and report

Both artifacts written; every row re-verified against live text; zero worktree modifications. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
