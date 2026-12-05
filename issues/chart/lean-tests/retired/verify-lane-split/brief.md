# Brief: verify-lane-split

## What

Split `test:emdash-conversion` (`.claude/skills/dev-build-emdash/test/`) and `test:satellite-network` (`.claude/workspaces/seo/satellite-network/test/`) into lanes that run in parallel inside `framework:verify:core`, benchmarked toward 6 minutes on the same host before and after, and keep `framework:rerun` and the verify wiring test working with the new lanes. `verify-collapse` consumes the new script names and keeps the split.

## Why

Cut-rule 2026-12-05 4a: "One new leaf splits `test:emdash-conversion` and `test:satellite-network`, benchmarked toward 6 minutes on the same host before and after, coordinating script ownership with `verify-root-collapse`." Replaces N2 "No speed goal". `verify-collapse` supersedes `verify-root-collapse`.

## Done-criteria

1. Every test file the two scripts ran before runs in exactly one new lane, shown by comparing the file lists before and after; tests that start a browser, a server or a build stay in one serial lane (flaky 1a).
2. `framework:verify:core` wall time and its longest script are lower after than before, measured on the same host and base, both recorded in the report with the 6-minute target named and not promised.
3. Each new lane script is reached from `framework:verify:core`, exits non-zero on a deliberately failing test placed in its scope, and `framework:rerun` reruns a named failure from each new lane.
