# Brief 1: suppress the shell notice for a superseded held stop (Fix F1)

## 1. Goal

Implement the F1 repair from `review-B.md`: in the early-stop drain, a held worker stop superseded by a later `SubagentStart` must never queue the shell-suspension notice, even when the held stop froze `handed_back` true and a `shell-running` condition.

## 2. Numbered acceptance criteria

1. In `.claude/hooks/posttool/posttool-skill.ts`, inside the suspended else-hand of the held-stop drain, the `queueShellStallNotice` call is gated additionally on `stillLatest === true`, so a superseded held stop queues nothing. No other gate, condition or line changes.
2. The existing test `shell-stall drain: a superseded held stop queues no shell notice` (replay order `[1, 2, 7, 4, 6]`: handback lands before the held shell-running stop, then a `SubagentStart` supersedes it before the receipt) fails before the change and passes after. Red evidence already recorded on this head: `check shell-stall-criteria: 1`, `implementation/check-shell-stall-criteria-1795472558312-1047724.log` (`no notice for a superseded held stop — Expected: false, Received: true`).
3. The other four `shell-stall` tests stay green.

## 3. Read-first list

- `.claude/hooks/posttool/posttool-skill.ts` — the drain's suspended else-hand; `stillLatest` is computed above it (`noStartAfterStop` result); the `conditions` variable is the drain-computed set.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `queueShellStallNotice` (shared notice builder; do not edit).
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — the failing test (do not edit tests).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/posttool/posttool-skill.ts` — change `if (held.handed_back === true)` to require `stillLatest` as well (e.g. `if (stillLatest && held.handed_back === true)`). `stillLatest` is a `boolean` already in scope.
- Owned paths: `.claude/hooks/posttool/posttool-skill.ts` only.
- Shared test resource: none beyond the test file run as a read-only proof.
- Prerequisite units: none. Worktree created at commit `ff76d0c3de`.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: the planned test is A's; a red or wrong test returns a mismatch, never a test fix.
- Do not touch `queueShellStallNotice`, `holdPendingStop`, the live stop handler, or the notice line/dedup shape: the defect is the missing `stillLatest` gate alone; wider edits break criteria 1 and 2. Exception: a revised brief from A.
- Do not reorder the else-hand or refactor sibling code: minimal diff keeps the review surface exact. Exception: a revised brief.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base, use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft ff76d0c3de` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Restated: tests are read-only, scope is the one gate, no stashing, one returned commit.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worker worktree (dependencies are not installed there).
2. Apply the one-line gate change in `posttool-skill.ts` (criterion 1).
3. Run the targeted command in section 7; expect all 5 tests green (criteria 2, 3).
4. Commit the change with message `fix(shell-stall-notice): suppress the shell notice for a superseded held stop` and return the commit ID.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run exactly this targeted command through run-check:

`akrogon run-check --name shell-stall-criteria -- bun test -t 'shell-stall' ./.claude/hooks/tests/fork-terminal-stop.test.ts`

Cite the printed `check shell-stall-criteria: <exit> <path>` line. Run no other suite.

## 8. Done-when, evidence and report

- `queueShellStallNotice` unreachable for a superseded held stop (stillLatest false), reachable for a handed-back held stop that is latest.
- The `shell-stall-criteria` run prints 5 pass / 0 fail on the worker's head; cite its `check` line.
- The commit exists at the worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
