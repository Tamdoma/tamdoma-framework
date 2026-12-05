# Sub-brief U1: trap preload armed line + consumer parser and armed read

## 1. Goal

Implement plan decisions D1, D2, D11 and the export half of D4 of leaf trap-armed-evidence:
the preload appends one armed line at load; `parseTrapLog` and `readTrapHitsArmed` exist in
`satellite-replay-consumer.ts`; `readTrapHits` parses through the shared parser. The planned
tests in the leaf diff (already committed) must pass. Plan: read `plan.md` sections
"Interface decisions", D1, D2, D4, D11.

## 2. Numbered acceptance criteria

1. `satellite-replay-fetch-trap.ts` appends `{"event":"armed","at":<ISO8601>}\n` with
   `appendFileSync` at module load when `SATELLITE_REPLAY_TRAP_LOG` is set, before the fetch
   wrapper is installed. No line and no throw when the variable is unset. Hit lines keep
   `{url, at}` exactly as today, with no `event` key.
2. `satellite-replay-consumer.ts` exports
   `parseTrapLog(text: string): { armed: number; hits: { url: string; at: string }[] }`.
   Empty lines are skipped. A line whose parsed `event` is `'armed'` with a string `at`
   counts as armed; a line with no `event` key and string `url`/`at` is a hit; anything else
   throws an Error whose message contains `malformed trap log line: ` followed by the exact
   offending line (the message must contain the line text verbatim — the tests assert this).
3. `readTrapHits(consumer)` keeps its signature. Empty-string `trap_log_path` returns `[]`.
   A missing file returns `[]` (unchanged). Otherwise it returns `parseTrapLog` of the file's
   hits.
4. `satellite-replay-consumer.ts` exports
   `readTrapHitsArmed(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]>`.
   Empty-string `trap_log_path` returns `[]` with no refusal. Otherwise: when
   `consumer.trap_preload_flag !== ''` and the parsed armed count is zero — missing file
   included — it throws an Error whose message contains `trap-not-armed`; the planned tests
   assert `toContain('trap-not-armed')`, nothing more specific. When the flag is empty it
   never refuses. It returns the hits in all non-refusing cases.
5. All planned tests pass:
   `bun test ./.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` green (5 tests),
   `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` green (14 base tests +
   4 added cases).

## 3. Read-first list

- `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts` — the file you edit (small, read fully)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `readTrapHits` at the end of the file
- `.claude/hooks/tests/satellite-replay-fetch-trap.test.ts` — the exact expectations (read fully)
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — the added cases at the end of the
  `trap blocks` test region: `parseTrapLog` cases, `stubConsumer` helper, the four armed-read tests
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/workflow/scripts/lib/satellite-replay-fetch-trap.ts`
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`

Changes:

1. Preload: insert the armed write before the `globalThis.fetch` assignment. Reuse the existing
   `TRAP_LOG_ENV` constant and `appendFileSync` import; shape
   `{ event: 'armed', at: new Date().toISOString() }` + `'\n'`.
2. Consumer lib: add `parseTrapLog` and `readTrapHitsArmed` as exported functions; rewrite
   `readTrapHits` to use `parseTrapLog` for file content. Keep the existing error message prefix
   `satellite-replay-consumer: malformed trap log line: ` — the checker and tests rely on that
   phrasing family; the malformed-line throw inside `parseTrapLog` carries the same prefix.

Chunks that must land first: none (wave 1).
Shared test resource: none.
Worker worktree creation commit: 64c800513ea2d3983876ab02982044d382309506

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. A planned test that is wrong or red once your code is
  correct is a mismatch returned to A with evidence. Reason: tests are locked after planning;
  the exception is a revised brief from A.
- Do not change the hit-line format, the throw for blocked fetches, or any export's existing
  signature beyond what section 4 states. Reason: sibling consumers (checker, four runners)
  land in later units against exactly this surface.
- Do not touch `.claude/hooks/tests/` or any other path outside the two owned files.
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

1. Read the two product files and the two test files fully.
2. Edit the preload (armed write before the fetch wrapper install).
3. Edit the consumer lib: `parseTrapLog`, `readTrapHits` rewrite, `readTrapHitsArmed`.
4. Run the two targeted commands from section 7; both green is the acceptance evidence.
5. Commit only the two product files in one commit on the detached HEAD.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Run in the worker worktree, each through `akrogon run-check`:

- `akrogon run-check --name u1-preload-test -- bun test ./.claude/hooks/tests/satellite-replay-fetch-trap.test.ts`
- `akrogon run-check --name u1-consumer-test -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`

If a dependency error appears, first run
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
in the worker worktree.

## 8. Done-when, evidence and report

Both commands print `0 fail`, cited by their `check <label>: 0 <path>` lines; one commit on the
detached HEAD contains exactly the two product files; the commit message carries no Test-Change
trailer (you changed no test file). Report with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
