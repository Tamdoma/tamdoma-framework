# Brief: fixture-flakes

## What

The hooks tests that build whole-checkout fixtures and the flaky family named in `akrogon flaky` stop doing whole-checkout work and stop flipping: `phase-capture.test.ts` (git archive of HEAD plus `bun install`), `validate-phase-sequence.test.ts`, `capture-failure-mode.test.ts` cleanup cases (82 s and 51 s, real capture driver against the real checkout), the shallow replay test in `check-shape-inline-trace.test.ts` (depth-1 checkout of the 36k-file repo) and the stale-axis case in `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` (5.3 s against a 5 s default). Owned test files are listed in design.md. One real capture-evidence case and one real shallow boundary stay. Unnamed failures in `akrogon flaky` are classified per log.

## Why

These fixtures are the flaky tests (second prepareRun, failed new-entries, phase-capture, shallow replay, stale-axis) and a large share of hooks:selftest's 166 s. Under load they hit their timeouts and fail merges with no code cause.

## Done-criteria

1. Phase-capture resolver and handoff validation, phase-sequence validation, and failed-setup and failed-check cleanup are proven on minimal private fixtures, with no archive or install of the whole checkout and no real capture-driver launch per cleanup case; one real capture-evidence case keeps the real-checkout no-drift check, and each cleanup witness runs the same cleanup path the driver uses (B F7, F10). `implementation/report.md` records `bun run hooks:selftest` wall before and after on this host with revision and load. The full-run before is the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); the full-run after is this leaf's own merge verify, which the door reads (C X1).
2. Recorded skill source replays in a minimal real shallow repository lacking the source commit, with no clone of the framework checkout, and a deliberate break of the replay path turns its proof red (B F10).
3. The stale-axis proof prepares one valid evidence template and gives each arm private state, keeps the missing, config, citations and pages refusal diagnostics, and a deliberate break of the stale-axis check turns it red; its measured time is recorded and any budget follows cut-rules 5a (B F8, C).
4. Every flip with no test name present at plan time is re-derived from same-tree red-then-green pairs in `issues/verify-runs.jsonl` and listed in `implementation/report.md` with run, log path (or `log gone`), script, cause, and test name only where a `(fail)` line exists; each entry gets its own disposition: fixed here under cut-rules 5a with its proved cause, infrastructure or no-test with its evidence, or reported with its owner (B F9, C).
5. Each fixed flake shows its mechanism removed in `implementation/report.md`: intact cases pass and a deliberate break gives the expected red.
