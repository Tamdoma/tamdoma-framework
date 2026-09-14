# Verify coverage

## Question
Q5 May the parallel verify group change coverage?

### Carries
L3 selftest blocking. Root state guard wraps the outer command only (run-with-root-state-guard.test.ts:44).

## Findings
(both) package.json framework:verify:core and hooks:verify:core are sequential; all six tsconfigs are noEmit with no incremental, biome lint is read-only, no shared state. (A) Bun 1.4.0 has bun run --parallel, no new dependency. (both) ahrefs:typecheck is not in the chain today; hooks:typecheck lives inside hooks:verify:core.

## Taken
Operator 2026-09-14: "5a". Parallelize only checks that already run. hooks:verify stays standalone, the guard stays around the outer command, the runner fails on any nonzero child. Foreclosed: adding ahrefs:typecheck as new coverage.
