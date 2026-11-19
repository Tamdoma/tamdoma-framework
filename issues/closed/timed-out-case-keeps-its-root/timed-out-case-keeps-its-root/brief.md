# Brief: timed-out-case-keeps-its-root

## What

A test case that times out, throws mid-setup or never cleans up no longer changes the next case's project settings. The shared test preload puts `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` back after every case and resets the workspace cache. `createTempProjectRoot`'s `cleanup()` changes env only while env still holds its own root. The in-process deployed-snapshot write takes its spec root as an argument, so the discard fixture's late body cannot write into the next case's root.

## Why

`test:satellite-update-discard` failed under load: case 1 timed out, its late `cleanup()` restored stale env under case 2, and its late body published a snapshot into case 2's root (Tamdoma/tamdoma-framework#705).

## Done-criteria

1. Lock #705, "A timed-out case does not change the environment of the case that runs after it, so the next case passes or fails on its own behaviour": a fixture file no suite discovers, run by a child `bun test` with a short `--timeout`, has case 1 time out by awaiting a promise only case 2 resolves, then write through the snapshot path and clean up; the child's exit code and per-case result lines show case 1 timed out and case 2 passed with its own env and files. Red on the current code, green after. Proof: the leaf's own test in `bun run test:satellite-update-discard`.
2. A case that leaves either env value changed, by a throw or by never calling `cleanup()`, is followed by a case that sees the per-case baseline, under `--isolate`. A later `cleanup()` from an earlier root leaves the current root's env untouched, and nested roots (file-scope plus per-case) restore in order. Proof: the leaf's own harness tests in `bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts`, red first where the current code fails.
3. Plain `bun --preload` processes that load the preload keep working, because the new hooks register inside the preload's existing `bun:test` mode guard. Proof: the leaf's own test running one such process.
4. `bun run framework:verify` passes in a clean worktree, as it did at base b510c9faa (akrogon verify run 9c22d192, exit 0) (leaf review 2026-11-19) (A,B), because the preload hook runs after every case in every test file and about 105 files set these values themselves (the property no smaller test proves: no file relies on env set in one case carrying into the next).
