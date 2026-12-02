# Source-regex shape checks for hook timeouts

Case: selftest-in-core added `teardown-timeout.test.ts`, which scans sibling test files' source with a regex window to prove every `afterAll` declares an explicit timeout. Mechanism: the check reads code shape, not behavior — a call restructured as `afterAll(namedFn, TIMEOUT_CONST)` or a bare `afterAll(async () => {...})` split across a wider window reads red falsely, while a genuinely missing timeout still reads red correctly.

Evidence: `.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts` (leaf `selftest-in-core`, reviewed 2026-10-21); bun's per-hook timeout is ~5 s by default and `createFixtureRoot` disposal of a copyfile-installed fixture exceeded it under parallel-core load — that is what the pin protects.

Learning: source-shape checks are the smallest pin for "every call site carries X" when there is no runtime hook to intercept, but keep the pattern and the scanned window tight to the exact convention, and prefer adding a behavioral repro alongside it when one exists. When editing a file under such a pin, expect red on any structural rewrite of the pinned call shape; fix by restoring the shape or updating the pin deliberately, not by weakening it.

## 2026-11-19: reviewed-pages-stay-complete

Case: The F2 repair moved step commits behind a shared completion path and split verification from progression. Four tests in `hook-runtime-overhead.test.ts` and `verification-gates.test.ts` failed at merge because they read the old wrapper count, function names, and guard text.

Evidence: `bun run framework:verify` failed on `755fca9c4`. The same four failures reproduced in the two files alone and passed after commit `11b1175ac` updated their source anchors. The current runtime tests in `posttool-skill.test.ts` and `promotion-recheck.test.ts` also passed, including fail-open Git handling, a failing gate that prevents promotion and progression, and an accepted close that progresses.

Learning: When changing a shared hook path, search for tests that read the old source shape as well as callers that exercise the code. Use runtime outcomes where existing fixtures can show the same ordering or failure handling.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/996
