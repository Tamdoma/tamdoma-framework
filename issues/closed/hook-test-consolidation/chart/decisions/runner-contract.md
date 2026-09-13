# Keep the shared harness and && chain, or move to bun:test?

## Question
Does the consolidated suite stay on `harness/test-harness.ts` plus the `hooks:selftest` `&&` chain, and do `*.test.ts` names become `test-<module>.ts`?

### Carries
- akrogon config names toolkit `typescript: bun:test`.
- Seed: shared harness only, no behavior change.

## Findings
- Operator follow-up asked which is better long-term. A view: the 96-entry `&&` chain, its wiring test and the hand-rolled runners are the fragile parts; bun:test removes that class. 10 files in integrations/ and skills already use bun:test and the akrogon toolkit names it. B final check (slots/runner-contract-final-check-B.md, verified on bun 1.4.0 in scratch): preload beforeEach works across files; rename to `*.test.ts` is mandatory for discovery; harness `test()` runs at call site while bun:test collects first, so 6 `await test(` files and sequential-state files need per-file audit (B1); one process leaks module caches such as hook-state-core.ts cachedState, `bun test --isolate` exists in 1.4.0 and gives each file a fresh global (B2); `process.exit` in 28 files kills the whole run (B3); default 5000 ms per-test timeout will flake spawn-heavy files (B4); root bunfig preload also applies to the 10 existing bun:test suites.
- test-harness import installs the spec sandbox at import time; bun:test would need that reimplemented (B).
- test-hooks-selftest-sandbox-wiring asserts the exact chain entries; test-verify-script-graph asserts hooks:verify verbatim (B).
- The two `*.test.ts` files already use the harness, not bun:test (B).
- Both recommend keep harness and chain; B recommends renaming `.test.ts` files.

## Resolution
Operator 2026-09-12: "which one is better long-term? if B, let's go with B. I want to make it simpler, faster, more elegant". Recorded as B, with the amendments B checked:
- Hook tests use `bun:test` (`test`, `expect`, `beforeEach`, `afterEach`). `harness/test-harness.ts` and `harness/asserts.ts` are deleted.
- Files are named `<source-module>.test.ts`. `hooks:selftest` becomes `bun test --isolate .claude/hooks/tests`. The `&&` chain, `test-hooks-selftest-sandbox-wiring.ts` and the selftest assertions in `test-verify-script-graph.ts` are removed. `hooks:parity` runs its one file through `bun test`.
- Root `bunfig.toml` sets `[test] preload` to the spec sandbox preload. `--isolate` gives each file its own global and sandbox root, so cross-file leaks cannot exist. `resetHookState()` (state-leak-reset decision) covers intra-file cases and calls `invalidateCache()` and `resetState()` from hook-state-core.
- Conversion is a per-file audit for call-site ordering (B1), removes every `process.exit` (B3), sets explicit timeouts on spawn-heavy files (B4), and the 4 `process.chdir` files use spawn cwd options instead.
- The 10 existing bun:test suites run once after bunfig lands.
Foreclosed: keeping the harness and chain.
