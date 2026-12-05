# Brief: verify-area-lanes

## What

Split `test:emdash-conversion` (`.claude/skills/dev-build-emdash/test/`) and `test:satellite-network` (`.claude/workspaces/seo/satellite-network/test/`) by area and weight. In each area, the tests that start a browser, a server or a build go into one named serial script that runs one test at a time. The two serial area scripts are the first direct children of one `--sequential` member of `framework:verify:core` (the heavy chain, which `verify-area-collapse` extends to every area). Each area's other tests form a light area root, a direct member of `framework:verify:core`. `framework:rerun` and the verify wiring test keep working with the new scripts. Supersedes `verify-lane-split` (unstarted).

## Why

Cut-rule 2026-12-05 4a keeps the lane split. Lane-shape 2026-12-05 Q1 (a): the operator chose V3 (verify-input-cache), which keys each direct child of the parallel core stage and each direct child of the one `--sequential` member inside core (akrogon door t57w). One shared serial group would be one key that re-runs every heavy test on any area's edit. A top-level heavy stage would add its time to core's and never run when core is red.

## Done-criteria

1. Every test file the two scripts ran before runs in exactly one new script, shown by comparing the file lists before and after. A script, not reading, decides which files start a browser, a server or a build; its rule and output are in the report. Those files sit in their area's serial script and run one test at a time (flaky 1a). The other files sit in their area's light root.
2. `framework:verify:core` gains one new `--sequential --no-exit-on-error` member, the heavy chain, whose direct children are the two serial area scripts. Each light area root is a direct member of `framework:verify:core` over `./` folder prefixes, ignoring that area's heavy files by `--path-ignore-patterns`. Serial scripts name `./` file paths or folder prefixes; no script uses a computed file list. The other `framework:core-lane-b` scripts (`test:form-delivery`, `test:port-parallel`, `test:recording-replay`) and the other existing core members stay as they are until `verify-area-collapse`. `hooks:selftest` stays one member, unchanged.
3. Before and after, on the same host and base, in a run placed in `akrogon-land.slice` (for example `AKROGON_RUN_SLICE=akrogon-land.slice`) with that day's quota value recorded, the report records `framework:verify:core` wall time, the time of the replaced scripts before and of their replacements after, the longest core member in each run, and the whole `framework:verify` time. It names the 6-minute target without promising it. No criterion requires the time to fall.
4. Each new test-owning script (the light roots and the serial area scripts) exits non-zero on a deliberately failing test placed in its scope. The same red placed in a serial script makes the heavy chain exit non-zero. `framework:rerun` reruns a named failure from each test-owning script, including each serial script, by running that script's file, not the chain.
