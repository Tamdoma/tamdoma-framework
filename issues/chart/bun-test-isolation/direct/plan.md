# Direct plan: bun-test-isolation

Source: CHART.md Forks taken 1-3.

## Units (serial, A alone)

1. Test first (committed red): in `.claude/hooks/tests/verify-aliases.test.ts`, `bunTestInvocations` reports `isolated` per invocation (`--isolate`, or `--parallel[=N]`, and never `--no-isolate`). Two tests:
   - classifier cases: plain (unsafe), `--isolate` (safe), wrapped `guard -- -- bun test --isolate` (safe), chained `bun test --isolate a && bun test b` (second unsafe, not hidden), `--parallel=4` (safe), `--parallel=2 --no-isolate` (unsafe);
   - live manifest: every `bun test` invocation in package.json scripts is isolated. Red on base (58 scripts).
2. Code: add `--isolate` right after `bun test` in each unisolated invocation of package.json. Nothing else in a script body changes.

## Proof

- `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`: red at unit 1 commit, green at unit 2 commit.
- Manifest diff: only ` --isolate` insertions.
- Changed multi-file suites run once after the fix (emdash-conversion timed, plus `bun run framework:verify` through `akrogon verify`).
