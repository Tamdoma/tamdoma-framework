# Unit brief 5: `SKILL.md` subroutine index row for `finalize/forms-declaration`

Worktree: `/home/ivan/.akrogon/worktrees/framework/forms-declared-by-script-u5` (create at leaf HEAD; A fills at wave start — wave 2)

## 1. Goal

Plan decision D5 + leaf-review-D LR1: in `.claude/skills/dev-build-astro/SKILL.md`, replace the `finalize/forms-declaration` subroutine index row with Buffalo `f772a0b07`'s row. The index every dev-build-astro session reads must describe the script writer, not the removed log merge.

## 2. Acceptance criteria

1. The row currently reading:

   `| `finalize/forms-declaration` | Single-writer merge of collected form declarations into forms.yaml. | Form entries were collected by page-assembly-finalize. | yes | workspace, form_entries_log | see subroutine outputs |`

   is replaced by Buffalo's row:

   `| `finalize/forms-declaration` | Single-writer declaration of forms.yaml by `scripts/declare-forms.ts` from form-keys.yaml and the provision receipt. | Page-assembly finalize has built the site. | yes | workspace, project_name | see subroutine outputs |`

   (around SKILL.md line 342; confirm the actual current row text on your checkout — its key-inputs cell may differ; replace the whole row.)

2. Nothing else in `SKILL.md` changes — Buffalo's diff to this file is this one row.

## 3. Read-first

- Buffalo hunk (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- .claude/skills/dev-build-astro/SKILL.md`
- Current row: `grep -n "forms-declaration" .claude/skills/dev-build-astro/SKILL.md` (row near line 342; also note the `local_plans`/route-map entry near line 296, which must NOT change)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- One file, one table row.
- Owned path: `.claude/skills/dev-build-astro/SKILL.md` (index row only). Shared test resource: none. Prerequisite units: none — wave 2 only for the 3-per-wave cap. Creation commit: leaf HEAD at wave-2 start (worktree `forms-declared-by-script-u5`).

## 5. Do-not, reasons and exceptions

- Do not change any other row, the route-map block (~line 296), or the `context loading` table. One row only. Exception: revised brief.
- Do not modify tests or run `git stash` (shared); WIP commit then `git reset --soft <creation commit>` before one unit commit. Do not stop processes by pattern; `akrogon stop-run <run-id>` only.
- Prose deliverable; no asserting test. `git diff` confined to the row is the check.

## 6. Ordered steps

1. `cd` the worktree.
2. Replace the row text with Buffalo's row (content verbatim; keep the table's pipe alignment).
3. `git diff` self-check: exactly one changed line (the row); commit.

Advisory size: 1 file, under 4 turns.

## 7. Commands

- None required — prose change with no asserting test.

## 8. Done-when, evidence and report

- The row names `scripts/declare-forms.ts`, form-keys.yaml + provision receipt, and `workspace, project_name` inputs; one changed line; one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results or "none run, prose only">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
