# Brief: test-runner-and-prune

## What
`.claude/hooks/tests/` runs under `bun test --isolate` from a root `bunfig.toml` preload, with the same set of source modules covered as on main minus dead files. Every surviving file is renamed `<name>.test.ts`, converted from `harness/test-harness` to `bun:test`, and free of `process.exit`. The 15 orphan and failing files are each deleted, folded or wired per the orphan-disposition decision. `hooks:selftest`, `hooks:parity`, `hooks:test-git`, the wiring test and the selftest assertions in `test-verify-script-graph.ts` are rewired or removed. `harness/` exports `resetHookState()`. `.claude/hooks/AREA.md` records the rule. File boundaries otherwise stay as on main; per-module folding is the sibling leaves' work.

## Why
The 96-entry `&&` chain, its list-asserting test, 20 hand-rolled runners and 15 unwired or failing files make every contract change expensive and hand agents false failures.

## Done-criteria
1. `bun run hooks:selftest` resolves to `bun test --isolate .claude/hooks/tests` and exits 0 on a clean checkout with the sandbox preload active (no `.spec` write outside the temp root, checked by `test-hooks-selftest-hermeticity`).
2. `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify` and `bun run test:integrations` exit 0; the 10 pre-existing bun:test suites still pass with the root bunfig present.
3. No file under `.claude/hooks/tests/` imports `harness/test-harness` or `harness/asserts`, calls `process.exit`, or calls `process.chdir`; `harness/test-harness.ts` and `harness/asserts.ts` do not exist.
4. Every test file is named `*.test.ts` and no npm script lists individual hook test files except `hooks:parity`; `hooks:test-git` and `test-hooks-selftest-sandbox-wiring` are gone.
5. Each of the 15 files (11 unwired, 4 behind `hooks:test-git`) has a one-line disposition (deleted / folded into X / fixed and kept) in the leaf log, and every module they were sole coverage of (`lock-ownership`, `parallel-tracker`, `gates.ts`, checkpoint-gate null paths) still has a passing test naming it.
6. `harness/resetHookState()` exists, calls `invalidateCache()` and `resetState()` from `hook-state-core`, and `test-checkpoint-gate`, `test-git-messages`, `test-git-signal-queue` pass in isolation and in the full run.
7. `.claude/hooks/checksums.json` regenerated after rebase and `bun run hooks:verify` passes the checksum check.
8. `.claude/hooks/AREA.md` states: one test file per source module named `<module>.test.ts`, bun:test only, never spawn the real hooks against the checkout cwd.
