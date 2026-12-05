# Sub-brief U2: checker trap matrix

## 1. Goal

Implement plan decisions D3, D6, D7 of leaf trap-armed-evidence: `checkTrap` in
`check-satellite-live-replay.ts` uses the shared parser and fails missing/empty logs
`trap-not-armed`, malformed lines `shape-invalid`, any hit `trap-hit` (judged before the
armed count), and zero armed `trap-not-armed`. Its private line-filter parse is deleted.
The planned checker tests and fixtures (already committed in the leaf diff) must pass.

## 2. Numbered acceptance criteria

1. `checkTrap` reads `<evidenceDir>/trap.log`; a missing file returns `fail('trap-not-armed')`.
2. Content parses through `parseTrapLog` imported from `./lib/satellite-replay-consumer`;
   a throw maps to `fail('shape-invalid')` (wrap the parse in try/catch, the pattern other
   checks in this file use for parse halts).
3. Any hit returns `fail('trap-hit')` — checked before the armed count (fixture
   `trap-hit-no-armed.json` pins this precedence).
4. Zero armed lines returns `fail('trap-not-armed')` — so an empty log fails `trap-not-armed`.
5. A log of armed lines and no hits passes (returns null).
6. The old private line filter/parse in `checkTrap` is deleted; no other check in the file changes.
7. `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` green — all 32 cases:
   the passing fixture (now carrying one armed line), the 4 new trap fixtures, the updated
   `trap-hit.json`, and every pre-existing fixture unchanged in expectation.

## 3. Read-first list

- `.claude/workflow/scripts/check-satellite-live-replay.ts` — `checkTrap` near the end of the
  sync-checks section; note the import block at the top
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — the `parseTrapLog` export your
  unit consumes (U1 lands it before your wave starts; read its final shape from the worktree)
- `.claude/hooks/tests/check-satellite-live-replay.test.ts` — the exact expectations
- `.claude/workflow/scripts/fixtures/satellite-live-replay/trap-hit.json`,
  `trap-hit-no-armed.json`, `shape-invalid-trap.json`, `trap-not-armed-missing.json`,
  `trap-not-armed-empty.json` — the fixture contract
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/workflow/scripts/check-satellite-live-replay.ts`

Change: rewrite `checkTrap` per section 2; add the `parseTrapLog` import to the existing import
from `./lib/satellite-replay-consumer` if one exists or add a new import line following the
file's import style. The interface you consume:

```ts
parseTrapLog(text: string): { armed: number; hits: { url: string; at: string }[] }
// throws Error 'satellite-replay-consumer: malformed trap log line: <line>' on any other line
```

Chunks that must land first: U1 (trap lib + consumer lib) — your wave starts after A has
cherry-picked it onto the lane; the worker worktree is created at a commit that already
contains it.
Shared test resource: none.
Worker worktree creation commit: 1fe8336f82ca7b4a47aab5536e06befa95dccdae

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file or fixture JSON. A planned test or fixture that is wrong
  or red once your code is correct is a mismatch returned to A with evidence. Reason: tests
  are locked after planning; the exception is a revised brief from A.
- Do not touch any other check function in the file, and do not reorder the sync-checks array.
  Reason: the checker judges first-failure-wins; unrelated order changes break sibling leaves'
  fixtures.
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

1. Read `checkTrap`, the parser interface in the consumer lib, and the test file's expectations.
2. Rewrite `checkTrap` and adjust imports.
3. Run the targeted command from section 7; green is the acceptance evidence.
4. Commit only `check-satellite-live-replay.ts` in one commit on the detached HEAD.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run in the worker worktree through `akrogon run-check`:

- `akrogon run-check --name u2-checker-test -- bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`

If a dependency error appears, first run
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
in the worker worktree.

## 8. Done-when, evidence and report

The command prints `0 fail` (32 pass), cited by its `check <label>: 0 <path>` line; one commit
on the detached HEAD contains exactly `check-satellite-live-replay.ts`; the commit message
carries no Test-Change trailer (you changed no test file). Report with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
