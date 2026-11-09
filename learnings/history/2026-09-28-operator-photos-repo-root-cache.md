# Fixture tests that switch repo root per file must reset the cached root

## Case

operator-photos check.review (2026-09-28). `fixture-ctx.ts buildFixtureSites`
sets `CLAUDE_PROJECT_DIR` to a fresh mkdtemp run root and chdirs there in each
test file's `beforeAll`, deleting the root in `afterAll`. `repo-paths`
`detectRepoRoot` caches the first resolved root in module state, so in a
shared-process `bun test` run every file after the first resolved network
artifact paths into the first file's deleted root and failed `INPUT_MISSING`
(7 photo-gate tests). Each file passed alone and the set passed `--isolate`.

## Evidence

- `bun test ./photo-emission ./site-dist-photos ./photo-gate ./satellite-review-records ./verify-rendered-review`: 7 fail, all `INPUT_MISSING` in photo-gate.
- Same set after adding `resetRepoRootCache()` to `repo-paths` and calling it
  in `buildFixtureSites` after the env assignment: 60 pass, 0 fail.

## Learning

A module-level cache keyed implicitly on an env var is a cross-file leak
whenever tests reassign that var per file. Either reset the cache at the
reassignment point (chosen here: two lines, no caller changes) or key the
cache on the current var value. `--isolate` hides this class; a combined
in-process run is the check that finds it.

## Case 2026-11-08: suite-test-isolation chart

Reports: https://github.com/Tamdoma/tamdoma-framework/issues/577, https://github.com/Tamdoma/tamdoma-framework/issues/578.

A plain four-directory `bun test` over the satellite skill and workspace tests (no `--isolate`) failed 7 blueprint tests and printed 3 between-test ENOENT errors for `<tmp>/pool-parity-<id>/.claude/schemas/operator-invariant.schema.yaml`. Two producers: `pool-parity.test.ts` never called its `createTempProjectRoot` `cleanup()`, so `CLAUDE_PROJECT_DIR` stayed on its deleted root; `prepare-briefs-live-plan.test.ts` and `live-plan-run.ts` restored the env but never reset the cache. A reset added only in the test file's `finally` missed the helper's second rebinding site. Measured at main cbc1a8d3ba: 13 fail / 3 errors; pool-parity restore only 4 fail / 0 errors; pool-parity restore plus a cache keyed to `CLAUDE_PROJECT_DIR` 1 unrelated fail / 0 errors. Chart record: issues/chart/suite-test-isolation/forks/runner-contract.md; leaf issues/open/suite-test-isolation/repo-root-follows-env keys the cache to the env value. The lesson line stays: chdir-only root switches remain uncached-by-input.
