# Sub-brief U4: lesson retirement for 2026-09-29-missing-guard-evidence-must-fail

## 1. Goal

Implement plan decision criterion 6 of leaf trap-armed-evidence: the lesson line naming
`learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` in `learnings/LESSONS.md` is
removed, and that history file gains its `Applied` line in the same commit, because the mechanism
it names is now stopped by the leaf's earlier units (U1-U3 already landed: the trap preload writes
an armed line, `checkTrap` fails `trap-not-armed` on a missing or unarmed log, and every trap-log
reader goes through the armed read).

## 2. Numbered acceptance criteria

1. `learnings/LESSONS.md` line 98, the line beginning `- 2026-09-29: a check that proves a guard
   ran cleanly` and ending `see learnings/history/2026-09-29-missing-guard-evidence-must-fail.md.`,
   is removed. Nothing else in the file changes: no renumbering, no other line touched, surrounding
   lines keep their exact text.
2. `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` gains exactly one line at the
   end of the file, in the exact form:
   `Applied 2026-12-02 by .claude/workflow/scripts/check-satellite-live-replay.ts:444: checkTrap fails trap-not-armed on a missing or unarmed trap.log, and readTrapHitsArmed (.claude/workflow/scripts/lib/satellite-replay-consumer.ts:434) refuses unarmed evidence in every trap-log reader`
   The historical Case/Evidence/Learning sections keep their exact text; nothing else in the file
   changes.
3. One commit holds both files and nothing else.

## 3. Read-first list

- `learnings/LESSONS.md` — the region around line 98
- `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md` — the file you append to (small, read fully)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `learnings/LESSONS.md`
- `learnings/history/2026-09-29-missing-guard-evidence-must-fail.md`

Changes: exactly the removal and the append from section 2.

Chunks that must land first: U1-U3 (already on the lane you are created from).
Shared test resource: none.
Worker worktree creation commit: bb0f96d6f7ea4ad870e2f65f5acb61783dd204c4

## 5. Do-not, reasons and exceptions

- Do not reword or reformat any other line of either file. Reason: adjacent lesson lines belong to
  other live lessons; the retirement is one line plus one append, never a cleanup.
- Do not touch any file outside the two owned files.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can
  lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before
  returning, `git reset --soft <creation commit>` and make the unit's single returned commit.
  To check behavior on the base, use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop;
  run a slow command once in the foreground with the tool timeout above its expected run time
  and wait on its exit inside your turn. Re-express a harness denial inside the same grant and
  identity (simpler single command, the configured runner, your own read or edit tool), never
  around a secret, `.env` or grant rule; when no permitted formulation answers, return a
  mismatch to A with the denial text verbatim. Name no env file path on a command line; a value
  you need that is not declared is a mismatch, not a formulation to work around. Reason: no
  human answers a seat's command; there is no exception.
- Restated: scope changes and test edits are mismatches returned with evidence; the only
  exception is a revised brief from A. The stash and unattended-command exclusions have no
  exception.

## 6. Ordered steps

1. Read the two files.
2. Remove the LESSONS.md line; append the Applied line to the history file.
3. Verify with `git diff` that the change is exactly one removal and one append.
4. Commit both files in one commit on the detached HEAD.

Advisory size: 2 files, under 6 turns.

## 7. Commands

No test commands are named for this unit: the proof is the diff itself (criterion 6 of the plan).
Run no test command.

## 8. Done-when, evidence and report

`git show HEAD --stat` shows exactly the two files; the diff shows one line removed from
`learnings/LESSONS.md` and one line appended to the history file; the commit message carries no
Test-Change trailer (you changed no test file). Report with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
