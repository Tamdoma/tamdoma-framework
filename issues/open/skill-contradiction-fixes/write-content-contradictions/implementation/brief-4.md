# Brief 4 — merge slices into unified scan + pins

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Merge the three scan slices into the leaf's single scan record and produce the pins list (plan D1-D3, D9; leaf `write-content-contradictions`). Finder only: no code edits.

## 2. Numbered acceptance criteria

1. `<LEAF>/implementation/scan.md` exists: the unified candidate table, rows renumbered `R1..Rn`, each with both sides verbatim `file:line`, class (`true`/`look-alike`/`unsure`), provenance (`same-file`/`cross-file`/`excluded-surface`/`outside-skill-side`), kind, one line on why both sides apply to the same case, and a `slices:` field listing source row ids (e.g. `A1, B1`).
2. Dedup rule applied: rows asserting the same proposition in different slices merge into one row carrying every occurrence's `file:line` on each side.
3. Cross-slice check performed: diff the three `claims-*.md` tables for normalized propositions that conflict across slices but no slice reported (e.g. a units claim vs a kit claim); new conflicts become rows with `slices: cross`.
4. Every quoted line in the merged table re-verified against live text at the cited `file:line` (read the line; fix the cite or mark the row `unsure` with note if the quote drifted).
5. `<LEAF>/implementation/pins.md` exists: (a) the byte-stable text list for this skill — deliverable skeletons in `kit/templates.md`, quoted question strings, fenced output examples, the SKILL.md `description:` value; (b) live test/code pins on owned text — grep `.claude/hooks/` and `.claude/skills/_shared/` for readers of `write-content` files (already known: `parallel-execution-mandate.test.ts` reads SKILL.md frontmatter; `inject-context.test.ts:556` requires `subroutines/targeted/violations.md` to exist; verify and extend).
6. You write nothing under `issues/` inside the worktree and commit nothing.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/brief.md`, `<LEAF>/design.md`, `<LEAF>/plan.md`
- `<LEAF>/implementation/scan-A.md`, `scan-B.md`, `scan-C.md`, `claims-A.md`, `claims-B.md`, `claims-C.md`
- Live tree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u1` (your worktree; all reads here)

## 4. Change list and needed interfaces

Writes only: `<LEAF>/implementation/scan.md`, `<LEAF>/implementation/pins.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`. Consumes scan-*/claims-* from wave 1. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit, rename, or commit any worktree file. Exception: none.
- Do not re-classify a slice's `true` row down without a quoted reason; disagreements stay `true` and carry a `note:` for the judge/evidence pass. Exception: a row whose quotes fail live re-verification becomes `unsure` with `note: quote drift`.
- Do not drop `excluded-surface` rows; they keep that provenance. Exception: none.
- Do not decide sides. Exception: none.
- Restated: merge faithfully, verify quotes, no edits, no decisions.

## 6. Ordered steps

1. Read plan + the six slice artifacts. ~6 files; under 60 turns.
2. Build the merged row table: group rows by normalized proposition, apply dedup (2.2), keep verbatim quotes per occurrence.
3. Run the cross-slice claims diff (2.3); append new rows.
4. Re-verify every quote at its cited line (2.4).
5. Write `scan.md` with a header summary (row count by class) and `pins.md` (2.5).

## 7. Commands

No code changes: `test_changed` does not apply. `grep -rn` freely.

## 8. Done-when, evidence and report

Both artifacts written; every row's quotes re-verified live. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
