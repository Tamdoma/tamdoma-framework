# Brief 5 — U5: docs clauses for the absent-child proof and suspension notice

Worktree: /home/ivan/.akrogon/worktrees/framework/crashed-child-stop-u5
Created at commit: f343e6bba5 (leaf crashed-child-stop HEAD at wave 2)

## 1. Goal

Implement plan decision D9: name the new shared proof module in `.claude/hooks/AREA.md` and the suspension notice in `.claude/workflow/orchestrator/invoke-contract.md`. One clause each — document current behavior, nothing more.

## 2. Acceptance criteria

- `.claude/hooks/AREA.md`: the agent-ledger bullet in "Key files" gains one clause naming `infrastructure/absent-child-proof.ts` and what it holds (the absent-child transcript proof shared by the live stop path and `recheck-completion.ts`; `rejudgeSuspendedWorkerStop` may be named if it fits one clause). Keep the file's existing style and the ~40-line cap.
- `.claude/workflow/orchestrator/invoke-contract.md`: the forked-completion notice paragraph (~line 120) gains one clause: a bound worker's stop that stays suspended only on a child that cannot be proven ended queues one notice naming the child, the condition and the `recheck-completion.ts` replay command, delivered through the queued-notice surface.
- No other file changes. No tests needed (doc-only unit).

## 3. Read-first list

- `.claude/hooks/AREA.md` — the "Key files" agent-ledger bullet.
- `.claude/workflow/orchestrator/invoke-contract.md` — the paragraph beginning "For fork-context skills, completion delivers one result notice".
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: the two files above. Prerequisites: none (wording describes the landed wave-1/2 behavior; land it in wave 2 alongside them). Consumed by: nothing.

## 5. Do-not, reasons and exceptions

- Do not rewrite surrounding lines, reorder sections or change AREA.md's section structure.
- Do not document behavior that is not landing in this leaf (no mention of internals beyond the module and the notice contract).
- Do not write or edit any test file.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Add the AREA.md clause.
2. Add the invoke-contract clause.
3. Verify no markdown/AREA lint exists for these files (`bun run lint -- --help`-style checks are not needed; a grep for the file in `package.json` scripts is enough). If a check exists, run it.
4. Commit the unit's work as one commit on the detached HEAD, return.

Advisory size: 2 files, under ~6 turns.

## 7. Commands

No targeted test commands. If a doc lint script covering these files exists in `package.json`, run it via `akrogon run-check --name u5-doclint -- <cmd>`; otherwise none.

## 8. Done-when, evidence and report

Both clauses land. Commit on the detached HEAD, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, or "none — doc unit">
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
