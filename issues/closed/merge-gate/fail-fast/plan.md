# Plan: fail-fast

## Objective

Drop the outer `--no-exit-on-error` on `framework:verify` so a red fast stage ends the run before core starts, and add per-stage reporting: on exit (red or green) one line per stage with wall time and exit code or terminating signal, stating that core did not run when fast was red. The root-state guard still wraps the whole run.

## Decisions

- D1: New wrapper `.claude/hooks/scripts/run-verify-stages.ts` owns stage sequencing, timing, reporting and signal trapping. `package.json` `framework:verify` becomes:
  `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:fast -- bun run framework:verify:core`
  Stages are separated by literal `--` argv tokens, each keeping an unquoted `bun run <name>` pair so `reachableScriptNames` (contracts-verify.ts:878-897) still visits `framework:verify:fast` and `framework:verify:core`, and `collectScriptPathsFromCommand` picks up the wrapper path as evidence. Two refused shapes: quoted stage strings like `'bun run framework:verify:fast'` resolve no names because the `[^&|;]*` capture is quote-naive (worker-verified: quoted args empty `leafScriptNames`, silently killing `test:changed` selection in run-test-changed.ts:44-47); and `bun <wrapper> framework:verify:fast` bare-name-arg form, because contracts-verify follows only `bun run` tokens.
- D2: Stage commands are argv token groups split on `--` (bun strips the first `--` after the script path, so `bun wrapper.ts -- bun run X` arrives as `bun run X`), each run via async `spawn(group[0], group.slice(1))` with `stdio: 'inherit'` — no `sh -c`. Wall time via `performance.now()`. Stop after the first stage with a non-zero exit or a signal.
- D3: Stage-line format per executed stage: `verify-stage <name> wall_time=<seconds>s <result>` where `<name>` is the last token of the stage segment and `<result>` is `exit_code=<n>` or `signal=<SIGNAME>`; skipped stages print `verify-stage <name> not_run` plus one line stating the stage did not run because the previous stage was red. Format is the plan's contract; tests assert these tokens.
- D4: Signals. Wrapper traps `SIGTERM` and `SIGINT` while a stage runs (async spawn, so handlers actually fire), forwards the signal to the stage child, prints the stage lines naming that signal when it exits, removes the listeners, then `process.kill(process.pid, signal)` to re-raise. A stage child killed alone prints the stage line with `signal=<SIG>` and the wrapper exits non-zero without re-raising.
- D5: Guard interaction unchanged: guard re-raises a signalled wrapper (`run-with-root-state-guard.ts:79-81`), exits with the wrapper's status otherwise, and still fails on sentinel change after a red child. No guard edits.
- D6: Proofs use fixture package.json roots (the existing `fixtureRoot` helper in verify-aliases.test.ts) and stage commands of the form `bun run <fixture-script>` or inline `bun -e`/`sleep` commands. The real core is never run to prove stopping (design: do not run the real core).
- D7: All four owned surfaces land in one unit; the literal-shape assertions in both test files must be updated in the same change as the package.json edit or the tree goes red.

## Read-first

- `package.json:162-166` — `framework:verify`, `:fast`, `:core` bodies.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` — guard contract: argv after `-- --` is one command + args; exits `child.status`, re-raises `child.signal`, sentinel violation wins.
- `.claude/hooks/tests/verify-aliases.test.ts` — `fixtureRoot`, `manifestAt`, the literal assertion "framework:verify stays wrapped…", the sequential/parallel reporting fixture tests.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — "framework public wrapper…" literal assertion, destructive-child fixture, `withProjectRoot`/`runGuard` helpers, the `--no-exit-on-error` wait-for-slow-child test.
- `.claude/workflow/scripts/contracts-verify.ts:878-915` — `reachableScriptNames` regex `\bbun\s+run\b([^&|;]*)` and `collectFrameworkVerifyEvidence`.
- `.claude/workflow/scripts/run-test-changed.ts:44-47` — `leafScriptNames` consumes the same traversal.
- `learnings/LESSONS.md` — 2026-09-26 fixture-serve-worker-thread (spawnSync blocks the loop: signal tests must spawn the outer bun detached and kill the group, never self-kill inside spawnSync); 2026-09-13 bun-test-path-needs-dot-slash (not relevant to `bun run`, noted only); 2026-09-18 real-subprocess-spawn-capture if `Bun.spawn` stubbing is nearby (check before adding spawns).

## Interfaces

- `run-verify-stages.ts` CLI: `bun run-verify-stages.ts -- <argv group> -- <argv group> ...`; usage error on zero groups, mirroring the guard's `Usage:` throw.
- Stage-line tokens for tests: `verify-stage`, `wall_time=`, `exit_code=`, `signal=`, `not_run`.
- Exit contract: last executed stage's non-zero status, or re-raise of trapped/child signal per D4.

## File/criterion checklist

### Wave 1 (one unit — files interlock; splitting would leave red literals)

U1 owns:

- `.claude/hooks/scripts/run-verify-stages.ts` (new): stage loop, timing, stage lines, signal trap/re-raise per D2-D4.
- `package.json` `framework:verify` body: new guard-wrapped two-stage form per D1.
- `.claude/hooks/tests/verify-aliases.test.ts`:
  - update "framework:verify stays wrapped by the root-state guard over fast plus core" to the new body string;
  - new fixture tests: (a) red fast fixture — non-zero exit, output names the failing fast member, stage line for fast with `exit_code=`, line stating core did not run, core marker file absent; (b) green fast + one red core lane — non-zero exit, every core lane ran (marker files), output names the failing core member; (c) green run prints a stage line with `wall_time=` and `exit_code=` per stage.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`:
  - update "framework public wrapper invokes one guard over sequential fast and core" literal;
  - update the destructive-child fixture's `framework:verify` script to the new body shape (it pins the public entry point);
  - extend or add a sentinel test proving a sentinel change by a red stage child still fails the guard (criterion 4);
  - signal tests for the wrapper: outer `bun run` spawned detached, `process.kill(-pid, 'SIGTERM')` → captured output holds stage lines with `signal=SIGTERM` and the process ends with that signal; a lone killed stage child prints its `signal=` stage line. Per the 2026-09-26 lesson, drive signals against a detached process group, not inside `spawnSync`.

Shared test resource: none (temp dirs only). Dependencies: none; unit is self-contained.

## Docs

- Agent docs: none affected. `bun run framework:verify` invocation and semantics (all failures inside a stage listed, non-zero on failure) are unchanged; no SKILL.md or hooks AREA.md describes the per-stage line.
- Human docs: none affected (docs/reference-index.md describes entry points by name only).
- `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js` and `.claude/workflow/scripts/run-test-changed.test.ts` mention `no-exit-on-error` inside fixture data, not the live `framework:verify` body; verify-aliases/run-with-root-state-guard tests cover the live body.

## Verification mapping

| Done-criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 red fast stops run, lists fast failures, states core not run, starts no core script | `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (fixture test a) | missing stop, missing report line, core actually started | seconds | edit to wrapper, package.json, or the fixture |
| 2 green fast + red core lane: all lanes run, failures named | same file (fixture test b) | premature stop inside core, dropped failure names | seconds | same |
| 3 stage lines with wall time + exit code / signal; SIGTERM/SIGINT re-raise; killed child prints signal | `bun test --isolate ./.claude/hooks/tests/run-with-root-state-guard.test.ts` (signal tests) + verify-aliases (test c) | missing lines, swallowed signal, un-reraised signal | seconds | same |
| 4 sentinel change during red-child run fails guard | same file (sentinel test) | guard bypassed by new wrapper shape | seconds | same |
| Whole leaf green | `bun run hooks:parity && bun run contracts:verify` (checks `parity`, `contracts`); `bun run hooks:selftest` via `selftest` check | traversal/closure regression, suite red | minutes | any diff change |

Note: `checks.test` runs `hooks:parity && contracts:verify`; `merge_checks.verify` runs `framework:verify` — that real run is also the live evidence that stage lines print on a green run (minutes; restart boundary: the whole merge check).

## Implementation notes

- 2026-10-10: Stage command strings inside the `framework:verify` body simplify to `bun run framework:verify:fast` and `bun run framework:verify:core`. Outer `--sequential`/`--no-exit-on-error` flags on a single-name `bun run` are ignored (the runner only sequences multiple names); each stage script already carries its own `--sequential`/`--no-exit-on-error` internally. Refines D1's example; the constraint that matters (each stage is a complete `bun run` segment for `reachableScriptNames`) is unchanged.
- 2026-10-10: The wrapper must trap signals asynchronously, so stages run through an async `spawn` (not `spawnSync`): a handler cannot run while `spawnSync` blocks the event loop, which would drop the trap entirely. On receiving SIGTERM/SIGINT the wrapper forwards the signal to the current stage child, prints stage lines when the child exits, removes its listeners and re-raises. Refines D2/D4 mechanics.

## Open limitations / notes

- A core failure hidden behind a red fast surfaces only at the next merge run (design 2a, accepted).
- No cancellation inside a red core lane; `--parallel --no-exit-on-error` waits for every lane (locked 1a forecloses 1b).
- Stage granularity is fast/core only; per-lane timing inside core is not added (locked scope).
- `akrogon status fail-fast` reports no `Missing:` env lines; the design names no credentials.
