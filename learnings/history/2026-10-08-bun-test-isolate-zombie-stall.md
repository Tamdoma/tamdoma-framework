# Bun `--isolate` test run stalls on an unreaped child process

## Case

`declared-surfaces-contrast` merge attempt 2026-10-08: `bun run framework:verify` exited 143 on the leaf head `6e5abc636`. Inside, nested `bun test --isolate ./.claude/hooks/tests` printed `(pass) passing fixture exits 0` then `killed 1 dangling process`, produced no further output for 7+ minutes, and sat at 87% CPU with a `Z` (defunct) `bun` child it never reaped. SIGTERM to the `bun test` process let the outer suite continue and record `Signaled: SIGTERM`.

A second reproduction followed on a detached base worktree at `e077b26b8` with no leaf code: same tail (`check-batch-lane-trace.test.ts` pass line, then `killed 1 dangling process`), same zombie child, same 87% CPU stall, SIGTERM, exit 143 for `framework:verify:fast` and exit 1 for `framework:verify`.

Logs: `/tmp/dsc-framework-verify-2.log` (leaf head, exit 1 — 1 timeout fail in `strategy-output-relocation.test.ts` repo scan under load) and `/tmp/dsc-framework-verify-base.log` (base `e077b26b8`, exit 1 via the SIGTERM'd selftest). Evidence snapshot: `/tmp/dsc-base-stall-evidence.txt`.

## Evidence

- `ps` tree: `bun test --isolate` (509449, R, 87% CPU, 11+ min) with child `bun` (537991, Z, defunct ~10 min).
- Test just before the stall both times: `check-batch-lane-trace.test.ts` "passing fixture exits 0" (a spawned-subprocess fixture).
- Standalone `bun run hooks:selftest` on the same head passes (2370 tests) — the stall only reproduces nested under `bun run --sequential` inside `run-with-root-state-guard`.

## Learning

A `bun test --isolate` run under `bun run --sequential` can wedge on an unreaped child of a subprocess-spawning test: the runner prints `killed 1 dangling process`, spins at high CPU, and never exits. It is environmental/transient, not a code regression — verify by checking for a `Z`-state `bun` child of the test runner before treating a silent nested-selftest hang as a leaf defect. Recovery is SIGTERM to the `bun test` pid; the enclosing `--no-exit-on-error` suite records `Signaled: SIGTERM` and continues.
