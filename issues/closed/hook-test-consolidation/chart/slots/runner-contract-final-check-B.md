# Runner-contract final check, slot B

Verified on bun 1.4.0 with scratch files in /tmp/bt1 (repo untouched). Shape is workable; four mechanisms break or need amending.

## Verified true
- One process, shared globalThis across files: confirmed (global set in a.test.ts visible in b.test.ts).
- bunfig `[test] preload` works; a `beforeEach` registered in the preload applies to tests in every file, not just one. Item 3's mechanism is sound.
- Rename is mandatory: dir scan skips `test-foo.ts` and prints "Tests need .test/_test/.spec/_spec_ in the filename". `bun test ./file.ts` runs an explicit non-suffixed path, so hooks:parity could keep its name, but renaming all to `*.test.ts` is cleaner.
- `bun test <dir>` works as a path filter.

## Breaks / amendments

- B1 Interleaved module-scope setup silently reorders. Harness `test()` runs the body at the call site (documented in `harness/test-harness.ts`); bun:test collects first, runs after. Verified: `await test()` does not serialize; a `v=42` assignment between two test() calls is visible to the first. 6 files use `await test(`, and sequential-state files like `test-parallel-tracker.ts:28-52` depend on call-site ordering. Conversion needs a per-file audit, not a mechanical import swap.
- B2 One process leaks module-level caches, not just `.spec` files. `infrastructure/hook-state-core.ts:231-234` holds `cachedState`/`cachedStatePath` with a 1s TTL that survives across test files. `resetHookState()` must call the exported `invalidateCache()` (line 624) and `resetState()` (606), plus equivalents in other stateful modules. Alternative: `bun test --isolate` gives each file a fresh global (flag exists in 1.4.0); costs speed, removes the whole leak class.
- B3 `process.exit` in 28 files terminates the entire run mid-suite, not just that file. Hard break, must be removed in conversion.
- B4 Default per-test timeout is 5000 ms. Spawn-per-case files (`test-spawn-gate-rule.ts` has 79 spawn sites) will need explicit `{ timeout }` or they flake.

## Scope note
- Root `bunfig.toml` `[test] preload` is repo-global: it also loads the spec sandbox for the 10 existing bun:test files outside hooks/tests. Harmless but a behavior change beyond the stated scope; run those suites once after adding it.

No objection to recording option B.
