# Final-shape check D: test-portability

Checked 2026-11-13 at the main checkout (HEAD now `9a03e89f3a`, past the brief's `033322bc19`). Tiers: [read], [run].

- **C2: the skip has no stated carrier, and two code facts constrain it.**
  - Fixtures are top-level scripts imported by `run-fixtures.ts`; a module cannot return early, so "prints SKIP" must be a throw the runner recognises. [read]
  - `run-fixtures-proof.test.ts` copies `run-fixtures.ts` alone into a temp dir and runs the copy (`copyFileSync(RUNNER_SOURCE, ...)`). The runner must stay import-free, so it cannot import a skip class from `fixture-harness.ts`. [read]
  - Change: the fixture throws an error whose `name` is a fixed string; the runner matches on `error.name`, prints `SKIP`, and counts it. Add one skip case to the proof test.

- **C3: two statements cannot be proven as written.**
  - "Keeps it when any fixture failed" conflicts with the start sweep under parallel verify runs: another run starting on the same host removes the kept root, because its pid is dead. Change: state that a kept root lasts until the next runner start, or drop "keeps".
  - "Removes it on SIGINT/SIGTERM": fixtures spend their time in `spawnSync`, which blocks bun's event loop (stated in `root-registry.ts` header). The handler runs only when the current fixture's synchronous body ends. Change: the done-criterion proves removal by the dead-pid sweep on the next run, not prompt removal on signal.
  - `run-fixtures-proof.test.ts` induces two failures on every run, so it leaves one kept root per run until the next sweep. Either the proof test removes it or the shape accepts it. [read]

- **C6: one builder must take a prefix.** The three producers differ before the bun call: a `WRANGLER_REPLAY_CASE` default (two values), an argv log line, a config-capture block, and env assignments (`site-fixture.ts` `createFixture`, `createShutdownFixture`; `deploy-core.test.ts` `writeWranglerWrapper`). [read] Change: the builder returns only the `"<execPath>" "<shim>" "$@"` and cmd equivalents; callers keep their own prefixes.

No disagreement on C1, C4, C5 (already rebutted, no new evidence), Q6, Q7.

Supporting probe for Q1: `git clone --shared --no-checkout` of a lifecycle worktree (`formspark-allowance-floor`) resolves `PUBLISHED_RELEASE` and `OLD_BASE` through the main repo's object store, so the helper works where merge checks run. [run]
