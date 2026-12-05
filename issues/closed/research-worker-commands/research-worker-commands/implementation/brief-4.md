# Repair brief 4 — F1: newline refusal in the command lexer

## 1. Goal

Repair review Fix F1 / review-A Fix 1: the command lexer in `.claude/hooks/pretool/pretool-bash-lease.ts` treats a raw unquoted newline (`\n`) as a word separator like space and tab, but bash executes text after a newline as a second command, so any second command smuggled after `\n` collapses into a trailing `<args>` match and passes. Design binding decision 2 lists a newline among the refused characters outside quotes. The reproduction tests are already committed red on the lane (commit `1e4d7f190c`); your repair turns them green without weakening them.

## 2. Numbered acceptance criteria

1. In `lexWorkerCommand`, a raw unquoted `\n` is a refused character (outside single and double quotes), producing a lexer refusal. Inside single quotes and inside double quotes a literal newline stays part of the word (matching what bash does). A backslash immediately followed by newline remains the line-continuation case (consumed, joining words) exactly as today.
2. The reproduction tests added at commit `1e4d7f190c` in `.claude/hooks/tests/worker-command-scope.test.ts` pass: 'a raw newline smuggling a second command into trailing args is refused through Bash and Monitor', 'a trailing newline after a declared blepsis form is refused the same way', and 'carve-outs: backslash-newline continuations and quoted literal newlines still pass'.
3. Every pre-existing test in `worker-command-scope.test.ts` passes unchanged (20 tests total in the file after the repair: 17 old + 3 new).

## 3. Read-first list

- `.claude/hooks/pretool/pretool-bash-lease.ts` — the lexer and its comment block.
- `.claude/hooks/tests/worker-command-scope.test.ts` — the reproduction tests, already committed; read the exact strings they send.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns exactly one file: `.claude/hooks/pretool/pretool-bash-lease.ts`.
- Expected repair size: a few lines inside `lexWorkerCommand` — remove `\n` from the separator set and refuse it when unquoted; keep the two carve-outs. Update the section comment if it describes newline as a separator.
- The worker worktree is created at the lane's committed HEAD (which already carries the red reproduction tests); A fills in the exact commit at launch.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The reproduction tests are the contract; a test you believe is wrong returns as a mismatch to A, never a test fix. Reason: tests are locked outside this leaf's red-first reproductions. Exception: none.
- Do not change the entry matching, the selection logic, the cwd rule, or the write rule. Reason: scope is the newline lexer defect only. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. The replacement for setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Standing exclusion: run commands unattended — no command that waits on a human; no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line, and a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command. There is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`); stop a run with `akrogon stop-run <run-id>`.

## 6. Ordered steps

1. Read the lexer and the three reproduction tests.
2. Run the reproduction tests once to see them red in your worktree (they were committed red on the lane).
3. Repair `lexWorkerCommand` minimally.
4. Run the full file's tests; expect 20 pass / 0 fail.
5. Report per section 8.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Targeted: `akrogon run-check --name u4-command-scope -- bun test --isolate ./.claude/hooks/tests/worker-command-scope.test.ts` — run it red-first (before your edit) and green after.

## 8. Done-when, evidence and report

The lexer refuses raw unquoted newlines with both carve-outs intact; the full worker-command-scope file passes 20/20 under the named run-check command, citing the `check <label>: <exit> <path>` line. Your commit message carries no `Test-Change:` trailer (you change no test file) and explains the repair in one line. One commit on top of the creation commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
