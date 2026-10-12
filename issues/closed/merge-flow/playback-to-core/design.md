# Design: playback-to-core

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/gate-speed.md, Taken, operator 2026-10-11 `1a | 2a | 3b`:
- Q2 2a: playback-probe.test.ts moves to framework:verify:core with its own script and a typecheck home. A browser that does not launch fails that one test with its reason instead of page-measure.mjs process.exit(3), and the other tests keep running. Foreclosed: move only, keep in fast.
Excluded here: Q1 (parallel-selftest), Q3 (core-speed chart).
From split.md, Taken 1a: blocked by probe-waits.
Note (B): playback-probe.test.ts holds one test (:10-36) whose hidden and visible iterations both run after the launch, so "the other tests keep running" means the test process continues to a normal failure report and cleanup, not that later cases in this file report.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- The launch-failure criterion is proven at the real boundary by pointing CDP_BROWSER_BINARY or CHROME_PATH (page-measure.mjs:242) at a missing binary, not by mocking launch. (C)
- No new runner.

## Leaf architecture
- Owned:
  - package.json: new script, core list entry (:164), exclusion from hooks:selftest (:8)
  - `.claude/skills/_shared/libraries/page-measure.mjs` launch path: throw a typed error carrying the binary path and the launch diagnostic instead of process.exit(3). The launch at :296 ignores stdio today, so keeping the diagnostic is in scope. (B)
  - the playback test: new location, fixed relative imports and fixture paths, server start moved inside the cleanup scope (:19-21, :30-34) so a launch failure cleans up (B)
  - a declaration beside playback-probe.mjs (like page-measure.d.mts) and the tsconfig include that type-checks the moved test, since tsconfig.hooks.json:16 excludes `.claude/**/tests/**` and no tsconfig sets allowJs (C)
- No production caller relies on exit code 3. Only test importers use page-measure.mjs (C, grep 2026-10-11).
- Excluded: probe logic (probe-waits), other core members.
