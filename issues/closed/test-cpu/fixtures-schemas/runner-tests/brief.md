# Brief: runner-tests

## What
Outside `.claude/hooks/tests`, this leaf deletes these kinds of test work:
- **Tests that re-run other test files or lanes.** On main the remaining one outside hooks and playback is `test:sb-runner-reporting` (below). `test:sb-mpa-meta` stays: it is a negative run with an invalid composition map and a deleted analytics config (`run-meta.test.mjs:19-31,49-59`), not a duplicate.
- **A fixture typecheck.** The `astro check` in `mpa-navigation/run.js:166` checks the fixture site, not the skill.
- **Child processes in `test:satellite-content`.** `prepare-briefs.test.ts:63-82,316-359` spawns `git init` 45+ times and the bun CLI 70+ times. `verify-network.test.ts` and `finalize-network.test.ts` spawn the CLI for cases an exported function proves. The leaf replaces these with in-process calls and keeps one CLI smoke run per script.

It also decides what happens to the tests of the test runner in `.claude/skills/dev-build-astro/test/runner-reporting/` (`test:sb-runner-reporting`).
- That directory copies fixture trees, corrupts cases and spawns runners to check they report every failure.
- If the runner is test-only machinery, delete these tests.
- If agents run it as a product verify step, keep one case per reporting rule.

## Why
These are the reruns and spawns outside hooks that remain after L1-L3. `test:satellite-content` takes 43.3 CPU-s and `test:sb-runner-reporting` takes 20.7, all measured on an idle host.

## Done-criteria
1. No test in the owned surfaces spawns another test file, lane or `--self-test` run.
2. `test:mpa-navigation` runs no `astro check` of its fixture site, and its build and browser steps still pass.
3. Each `prepare-briefs`, `verify-network` and `finalize-network` behavior is still asserted, and each script keeps one real CLI run.
4. The report states the runner-reporting decision and its evidence: who runs the runner and from where.
5. `test:satellite-content` uses at most 20 CPU-s (baseline 43.3), measured with bash `time`.
