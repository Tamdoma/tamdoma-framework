# Brief: satellite-tests

## What
Fold the 7 satellite test files (satellite token contract, approve trust boundary, network paths, resume force-reset, orchestrator wrapper) into one `<source-module>.test.ts` per hook source file they exercise, on bun:test, with no case lost and no hook behavior changed.

## Why
Tests are grouped by feature history, so one contract change touches many files. One owner file per source module makes the owner findable by name.

## Done-criteria
1. After the leaf, each source module exercised by the input files has exactly one test file named `<module>.test.ts` under `.claude/hooks/tests/`, and none of the input file names remain.
2. Every distinct assertion from the input files appears in an owner file, recorded as an input-file to owner-file mapping in the leaf log with the case count per file before and after.
3. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
4. `.claude/hooks/checksums.json` regenerated after rebase and `bun run hooks:verify` passes.
5. No file created or edited by this leaf imports anything from `harness/` other than `resetHookState` and the preload, calls `process.exit`, or spawns a hook with the checkout as cwd.
