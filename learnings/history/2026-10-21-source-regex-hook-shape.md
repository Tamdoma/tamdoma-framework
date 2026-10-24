# Source-regex shape checks for hook timeouts

Case: selftest-in-core added `teardown-timeout.test.ts`, which scans sibling test files' source with a regex window to prove every `afterAll` declares an explicit timeout. Mechanism: the check reads code shape, not behavior — a call restructured as `afterAll(namedFn, TIMEOUT_CONST)` or a bare `afterAll(async () => {...})` split across a wider window reads red falsely, while a genuinely missing timeout still reads red correctly.

Evidence: `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` (leaf `selftest-in-core`, reviewed 2026-10-21); bun's per-hook timeout is ~5 s by default and `createFixtureRoot` disposal of a copyfile-installed fixture exceeded it under parallel-core load — that is what the pin protects.

Learning: source-shape checks are the smallest pin for "every call site carries X" when there is no runtime hook to intercept, but keep the pattern and the scanned window tight to the exact convention, and prefer adding a behavioral repro alongside it when one exists. When editing a file under such a pin, expect red on any structural rewrite of the pinned call shape; fix by restoring the shape or updating the pin deliberately, not by weakening it.
