# Plan: selftest-shell-runtime

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the worktree is clean at base `1f6f247` (fixture-isolation merged), and the target test passes here in 3286.81ms inside a 14.70s file run.

## Decisions

- D1: Measure before touching anything. Run the single test on the clean HEAD checkout with `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"`, record pass/fail output and the per-test millisecond figure bun reports, then classify: product defect, stale fixture/assertion, or runtime cost. The baseline seed already names the observed failure output: "5s timeout" on WSL2/bun 1.4.2.
- D2: Expected verdict is runtime cost. The test spawns one `bun .claude/hooks/pretool/pretool-bash-astro-init.ts` process per command — 29 literal commands plus 5 named constants plus the 7-entry `NON_STDIN_INTERPRETER_REDIRECTIONS` spread, 41 sequential `spawnSync` calls against the default 5s test timeout. It passes on this host at ~3.3s; WSL2 process-spawn latency pushes the same loop past 5s. The remedy for that verdict is `{ timeout: 120000 }` on the test at :963, matching the sibling spawned-hook test at :690 which already carries that option for the same reason.
- D3: If the HEAD measurement instead shows a non-timeout failure, the remedy follows the measured cause: product defect fixes the exercised source (`pretool-bash-astro-init.ts` / `classify-spec-bash-mutation.ts` path only), stale fixture/assertion updates the command list or expectation. The timeout remedy is then wrong and must not be applied.
- D4: The per-command spawn loop is untouched in every branch. No batching of commands into one shell input, no shared spawned process, no global or file-level timeout change — one hook invocation per command is the coverage the test proves (B).
- D5: The leaf report is `implementation/leaf-log.md` written in the registered checkout's issues tree, not the worktree (leaf artifacts in the worktree get force-committed then rejected by requireCodeOnly). It states the verdict, the baseline failure output, the measured HEAD timing, and the justification for any changed timeout.

## Read-first

- `.claude/hooks/tests/write-lane-reachability.test.ts` — target test :912-963, spawn loop :953-960; sibling timeout precedent :669-690; `NON_STDIN_INTERPRETER_REDIRECTIONS` :119-127; constants :253-257
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — the spawned entrypoint under test
- `.claude/hooks/tests/harness/run-hook.ts` — existing `spawnSync('bun', ...)` conventions (`runCliHook`, :100-115)
- `issues/seeds/8-hooks-selftest-has-6-failing-tests-on-a.md` — baseline failure output and environment
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifact location rule

## Interfaces

- `bun:test` `test(name, fn, { timeout })` — per-test timeout option, already used at :690.
- `spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-astro-init.ts'], { cwd: sourceRoot, input, encoding: 'utf8', env })` — per-command invocation shape, unchanged.
- `bun test -t "<name substring>"` — single-test filter for the measurement run.

## Ordered checklist

1. Measurement run on the clean worktree: `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"` → record the reported ms and outcome.
2. Apply the remedy the verdict names (expected: append `{ timeout: 120000 }` to the test closing at :963).
3. Re-run the file; confirm the case passes and the loop still issues one `spawnSync` per command.
4. Write `implementation/leaf-log.md` in the registered checkout with verdict, baseline output, measured timing, and timeout justification.
5. `bun run hooks:selftest`, then `bun run hooks:parity && bun run contracts:verify`.

## Acceptance criteria

1. `implementation/leaf-log.md` states the verdict with the observed baseline failure output and the measured timing from HEAD.
2. The case passes in `bun run hooks:selftest` on the leaf worktree; any changed assertion or timeout is justified in the report by the verdict.
3. Every command in the list at :913-952 still results in its own spawned hook invocation.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.

## Verification

```text
bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts -t "spawned Bash hook allows canonical"
bun run hooks:selftest
bun run hooks:parity && bun run contracts:verify
```

## Open limitation

The baseline failure was observed on WSL2/bun 1.4.2 and cannot be re-run on this host; the runtime-cost verdict rests on the baseline's own "5s timeout" label plus the HEAD measurement, not on a WSL2 reproduction. A 120s timeout also leaves total suite time on slow environments high; reducing spawn cost is out of scope.

## Dependencies

None. `fixture-isolation` is merged; the suite is safe to run.

## Implementation notes

- 2026-09-16: D5's report filename refines to `implementation/report.md`, the convention the implement-issue skill and merged leaves (fixture-isolation) use; `leaf-log.md` was the older name. Content requirements unchanged.
