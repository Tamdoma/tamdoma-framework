# Brief 5: retire the capture-child-reads-replay-test lesson

## 1. Goal

Plan D8: the shared consumer exclusion (landed in earlier waves) stops the mechanism the 2026-10-08 lesson describes on every reachable path, so its active line is removed and its history file gets the `Applied` record. Criterion 6.

## 2. Acceptance criteria

1. The bullet line in `learnings/LESSONS.md` that links `learnings/history/2026-10-08-capture-child-reads-replay-test.md` is removed (currently line 187: `2026-10-08: a live capture child can read the replay test inside its consumer …`). No other line changes.
2. `learnings/history/2026-10-08-capture-child-reads-replay-test.md` gains a trailing paragraph: `Applied 2026-11-18 by .claude/workflow/scripts/lib/consumer-exclusions.ts: consumer builders exclude judges for every caller`. The historical case text is not rewritten.
3. `grep -n "capture-child-reads-replay-test" learnings/LESSONS.md` prints nothing.

## 3. Read-first list

- `learnings/LESSONS.md` — the active list, merge=union file.
- `learnings/history/2026-10-08-capture-child-reads-replay-test.md` — the history file.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts` — the stopping mechanism (read only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `learnings/LESSONS.md`, `learnings/history/2026-10-08-capture-child-reads-replay-test.md`. Wave 3 of 3; depends on wave 1 (the exclusion mechanism). Worker worktree created at the leaf's committed HEAD `ef7f927b77`.

## 5. Do-not, reasons and exceptions

- Do not touch any other lesson line or history file; this leaf retires only the 2026-10-08 lesson.
- Do not rewrite the history file's case/evidence paragraphs; only append the `Applied` line.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised brief from A.
- Never run any `git stash` subcommand; to set work aside commit it as WIP, then `git reset --soft ef7f927b77` and make the one returned commit.

## 6. Ordered steps

1. Remove the LESSONS.md bullet (criterion 1).
2. Append the `Applied` line to the history file (criterion 2).
3. Run the grep check (criterion 3).
4. Commit as ONE commit.

Advisory size: 2 files, under 6 turns.

## 7. Commands

- `akrogon run-check --name u5-lesson-grep -- sh -c '! grep -n "capture-child-reads-replay-test" learnings/LESSONS.md'`

Cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Grep exits 0 (no match); one commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
