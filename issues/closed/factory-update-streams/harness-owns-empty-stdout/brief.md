# Brief: harness-owns-empty-stdout

## What

`spawnRunner` in `.claude/skills/admin-factory-update/test/fixture-harness.ts` throws when a current-generation updater run exits non-zero with non-empty stdout. The per-fixture copies of that check under `admin-factory-update/test/` are deleted. The lock-keep staged-failure case in `root-lock.fixtures.ts` reads bun's detail from stderr, and the refusal cases in `replay-consumer.ts` record their detail from stderr.

## Why

Tests that assert on `stdout + stderr` cannot see a line written to both streams; one such assertion passed only because the updater wrote each failure twice (Tamdoma/tamdoma-framework#933; learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md). The updater now writes failures to stderr once, but the contract has no single owner in the tests and two sites still read the concatenation.

## Done-criteria

1. A runner that exits non-zero after writing to stdout, run through `spawnRunner`, makes the harness throw naming the run; removing the check turns that case red (the harness's own proof test, `fixture-harness-proof.test.ts`).
2. The lock-keep staged-failure case in `root-lock.fixtures.ts` finds bun's `sharp` detail in stderr alone, and `replay-consumer.ts` refusal cases take their detail from stderr alone.
3. No fixture keeps its own empty-stdout check on a non-zero run made through `runRunner` or `runRunnerWithGenesis` (B,C), and the factory-update fixture suite (`test/run-fixtures.ts`) passes.
