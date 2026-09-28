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
