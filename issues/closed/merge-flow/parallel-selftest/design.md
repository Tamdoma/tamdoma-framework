# Design: parallel-selftest

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/gate-speed.md, Taken, operator 2026-10-11 `1a | 2a | 3b`:
- Q1 1a: hooks:selftest runs with --parallel=N after check-scratch merges, N below core count from one --timings run. Kept only if full framework:verify gets faster with no shared-state failures, measured in the leaf. Foreclosed: selector wiring for speed, leaving it sequential.
Excluded here: Q2 (playback-to-core), Q3 (core-speed chart).
From split.md, Taken 1a: blocked by check-scratch and playback-to-core.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- The wall-time measurement is evidence in the implementation report, not a committed test. Whole-run behavior is under test, so one full framework:verify run before and after is required.
- No new runner: bun's own --parallel.
- Measurement: bun run framework:verify before and after, wall time and per-stage times in the report. This is evidence for the keep-or-drop decision, not a check the leaf runs as proof. (B,C)
- Timings (C): hooks:selftest already has --isolate (package.json:8). `--timings=<file>` reads a JSON of per-file durations written by `--update-timings`. Bare `--timings` before the test dir fails with EISDIR. One run with `--timings=<file> --update-timings` produces the file, then the N run reads it.

## Leaf architecture
- Owned: the hooks:selftest script line in package.json. Fixing a test that fails only under parallel is in scope when the fix gives that test its own state and changes no assertion.
- Excluded: framework:verify:core members, test bodies beyond isolation fixes.
