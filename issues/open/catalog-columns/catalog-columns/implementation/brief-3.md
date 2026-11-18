# Sub-brief 3: retire the catalog-row-stale lesson

## 1. Goal

Retire the `2026-09-19 catalog-row-stale-after-inputs-drop` lesson (plan decision D4, leaf criterion 3): its mechanism is stopped because no catalog column remains to restate subroutine inputs or outputs.

## 2. Numbered acceptance criteria

1. `learnings/LESSONS.md` no longer contains a line referencing `catalog-row-stale` (the line at :93 is removed; all other lines untouched).
2. `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md` ends with one new line: `Applied 2026-11-18 by <commit>: catalogs no longer restate subroutine inputs or outputs` — where `<commit>` is your own commit's short id (amend the file and re-commit once you know it, or commit the line with the commit id after a first commit, then amend). Acceptable: write the line with your commit's full or short hash.

## 3. Read-first list

- `learnings/LESSONS.md` (:85-100 for context)
- `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md` (whole file)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `learnings/LESSONS.md`, `learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md` only.

Chunks that must land first: none. Shared test resource: none. Worker worktree created at lane HEAD `1e182f02d2`.

Note: `learnings/LESSONS.md` is `merge=union` in `.gitattributes` — other leaves also edit it; keep your removal surgically one line.

## 5. Do-not, reasons and exceptions

- Do not edit any other file — catalog and producer edits belong to other workers; touching them collides with parallel commits.
- Do not rewrite the history file's existing Case/Evidence/Learning text — the Applied line is appended, never rewrites history.
- Do not run `git stash` — all worktrees share one stash. To set work aside, commit WIP then `git reset --soft 1e182f02d2` and make your single returned commit.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

Restated: edit only the two learnings files; delete one line, append one line.

## 6. Ordered steps

1. Delete the `catalog-row-stale` line from `learnings/LESSONS.md` (criterion 1).
2. Commit once to learn your commit id, append the Applied line with that id to the history file, `git commit --amend` so one commit carries both files (criterion 2).

Advisory size: 2 files, ~6 turns.

## 7. Commands

Run inside this worktree:

- `akrogon run-check --name u3-lesson -- sh -c '! grep -n catalog-row-stale learnings/LESSONS.md && grep -n "^Applied " learnings/history/2026-09-19-catalog-row-stale-after-inputs-drop.md'` — exits 0 and prints the Applied line.
- `git diff` review: confirm exactly one deletion in LESSONS.md and one addition in the history file.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Two files edited, one commit on your worktree HEAD. Commit message like `docs(catalog-columns): retire catalog-row-stale lesson`. No Test-Change trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
