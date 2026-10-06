# Brief 2 — scan slice B (process subroutines + libraries + script)

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Produce the scan slice for the process subroutines, libraries and the JS kit script of `.claude/skills/write-content/` (plan D1-D3, leaf `write-content-contradictions`). You are a finder, not a fixer: you change no code file anywhere.

## 2. Numbered acceptance criteria

1. `implementation/scan-B.md` exists at `<LEAF>/implementation/scan-B.md`, covering every assigned file completely.
2. Every candidate row quotes both sides verbatim with `file:line`, gives class (`true` / `look-alike` / `unsure`), provenance (`same-file` / `cross-file`), kind (`contradiction` / `stale-fact` / `wrong-fact`), and one line on why the two statements apply to the same situation. For stale-fact rows the "other side" is the current outside fact and its source; for wrong-fact rows, the correct computation.
3. `implementation/claims-B.md` exists: a normalized claims table (claim id, proposition in one line, `file:line`, value) for every checkable proposition in the assigned files — numbers, thresholds, formats, enum values, step orders, file names, halt codes, statuses, defaults, and claims of external fact.
4. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md`, `<LEAF>/plan.md` (decisions D1-D8)
- Assigned files (read every line):
  - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`
  - `.claude/skills/write-content/subroutines/prep/init-manifest.md`
  - `.claude/skills/write-content/subroutines/research/competitor-analysis.md`
  - `.claude/skills/write-content/subroutines/research/entity-extraction.md`
  - `.claude/skills/write-content/subroutines/research/page-section-intelligence.md`
  - `.claude/skills/write-content/subroutines/seo/blueprint-application.md`
  - `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`
  - `.claude/skills/write-content/subroutines/conversion/cta-vectorization.md`
  - `.claude/skills/write-content/subroutines/finalize/sync-manifest.md`
  - `.claude/skills/write-content/subroutines/targeted/apply-change.md`
  - `.claude/skills/write-content/subroutines/targeted/missing-sections.md`
  - `.claude/skills/write-content/subroutines/targeted/violations.md`
  - `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
  - `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md`
  - `.claude/skills/write-content/libraries/press-release/INDEX.md`
  - `.claude/skills/write-content/scripts/competitor-content-metrics.js`
- Shared context (read; contradiction sides here count):
  - `.claude/skills/write-content/SKILL.md`
  - `.claude/skills/write-content/kit/contracts.md`

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/scan-B.md`, `<LEAF>/implementation/claims-B.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Worktree for reading: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions`. No shared test resource. No prerequisite units.

## 5. Do-not, reasons and exceptions

- Do not edit, rename, or commit any file under the worktree; artifacts go only to the leaf folder (requireClean rejects dirty worktrees). Exception: none.
- Do not mark a row `true` unless the two sides genuinely apply to the same case (standard vs maximum, per-type rule = look-alike). Exception: none.
- Do not "fix" wording or rewrite; verbatim quotes only. Exception: none.
- Do not drop candidates involving the "IA Page Type" mapping table (`extract-unit-specs.md:602-620`) or the local-business trigger (`:198`); record them with provenance `excluded-surface` so the merge can mark them sibling-owned. Exception: none.
- Do not propose sides; classification and verbatim evidence only. Exception: none.
- Restated: finder only — quote verbatim, classify honestly, write artifacts to the leaf folder, touch nothing else.

## 6. Ordered steps

1. Read plan D1-D3 and the assigned files end to end. ~16 files, ~3,000 lines; under 80 turns.
2. Emit `claims-B.md` while reading.
3. Cross-check claims within your slice (same-file and cross-file among assigned + shared context); emit `scan-B.md` rows per section 2.2. Number rows `B1..Bn`.
4. Re-verify each quoted line still says what the row claims (open the file at the cited line before writing the row).

## 7. Commands

No code changes: `test_changed` does not apply. Use `grep -rn` for cross-file claim checks.

## 8. Done-when, evidence and report

Both artifacts written; every row re-verified against live text; zero worktree modifications. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
