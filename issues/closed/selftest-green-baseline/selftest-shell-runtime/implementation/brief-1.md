# Implementation brief 1: selftest-shell-runtime

## 1. Goal

Give the test `spawned Bash hook allows canonical assignment-prefixed writes, post-terminator operands, and non-executed interpreter text` at `.claude/hooks/tests/write-lane-reachability.test.ts:912-963` a current-HEAD verdict and the remedy the verdict names (plan D1-D5).

Measured verdict is already established: **runtime cost**. The test spawns one `bun .claude/hooks/pretool/pretool-bash-astro-init.ts` process per command — 29 literal commands plus 5 named constants plus the 7-entry `NON_STDIN_INTERPRETER_REDIRECTIONS` spread, 41 sequential `spawnSync` calls — against the default 5s `bun:test` timeout. On this host the case passes at 3471.74ms (`bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"` → 1 pass, 0 fail). The baseline failure on WSL2/bun 1.4.2 was reported as "5s timeout" (issues/seeds/8-hooks-selftest-has-6-failing-tests-on-a.md). No assertion failed and no hook output was wrong; the loop simply outruns 5s on slower-spawn environments.

The remedy for a runtime-cost verdict is a per-test timeout, justified by that measurement.

## 2. Numbered acceptance criteria

1. The test at :912-963 carries `{ timeout: 120000 }` as its third argument, matching the sibling spawned-hook test at :669-690 which already uses `{ timeout: 120000 }` for the same spawn-loop reason.
2. The per-command spawn loop at :953-960 is byte-identical: every command in the list still gets its own `spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], ...)` invocation. No batching, no shared process.
3. `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` passes the case.
4. `AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify` exits 0.

## 3. Read-first list

- `.claude/hooks/tests/write-lane-reachability.test.ts` — target test :912-963; sibling timeout precedent :669-690; `NON_STDIN_INTERPRETER_REDIRECTIONS` :119-127
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/tests/write-lane-reachability.test.ts` — one change: the test closing `});` at :963 becomes `}, { timeout: 120000 });`. `bun:test` accepts `test(name, fn, options)`; the sibling at :690 is the exact pattern to copy. No other byte in the file changes.

## 5. Do-not, reasons and exceptions

- Do not touch the command list, the spawn loop, or any assertion: per-command spawned-hook coverage is the locked coverage this test proves (design exclusion B). No exception.
- Do not change any other test's timeout, any global/file-level timeout, or `bunfig.toml`: the design excludes global timeout changes. No exception.
- Do not touch hook source (`pretool-bash-astro-init.ts`, `classify-spec-bash-mutation.ts`, anything outside `tests/`): the verdict is runtime cost, not product defect. Exception: a revised brief from B if your own measurement contradicts the verdict.
- Do not write anything under `issues/` in the worktree: `akrogon phase` refuses `issues/` paths on the leaf branch. No exception.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

Reasons restated: the loop is locked coverage, global timeouts are excluded, source is out of scope on a runtime-cost verdict, and `issues/` writes break the phase gate.

## 6. Ordered steps

1. Re-run the measurement command to confirm the verdict on your checkout: `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"` — expect pass, ~3.5s (criterion 3 baseline).
2. Edit :963 to add `{ timeout: 120000 }` (criterion 1).
3. Re-run the full file `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — expect 35 pass, 0 fail (criterion 3).
4. Run `AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify` (criterion 4).

Advisory size: 1 file, under 6 turns.

## 7. Commands

```text
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts
AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

The test carries the timeout option, the file passes, parity and contracts exit 0, and the report below is filled with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
