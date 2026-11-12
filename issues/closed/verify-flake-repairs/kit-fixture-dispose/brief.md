# Brief: kit-fixture-dispose

## What

In `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` each test that creates a fixture folder removes it itself before the test ends, in its own `try/finally`, after stopping every server it started. The shared `afterAll` that removed all folders is deleted.

Observable outcome: no folder removal runs under the 5 s hook deadline any more, and no fixture folder is left after the tests.

Kept: the local-dev cases keep their present expectations. (A,B)

Unchanged: `cache-response.test.ts`, `worker-response.test.ts`, their guard `teardown-timeout.test.ts` and the fixture library `.claude/skills/_shared/libraries/fixture-install/index.mjs`.

Not claimed: cleanup after a test timeout or a forced kill.

## Why

`test:emdash-kit` failed twice (2026-10-29 and 2026-11-03) with `(fail) (unnamed) [6139.57ms]` and `a beforeEach/afterEach hook timed out for this test`. The file's one `afterAll` removes up to three installed fixture folders under Bun's default hook deadline of 5 s. It took 6.1 s and 7.7 s. Bun reports a hook timeout without a test name, which is why the flaky list shows `(unnamed)`.

The library also registers the removal on process exit, but a measurement at charting showed that removal does not run under `bun test`. So the hook cannot simply be dropped.

## Done-criteria

1. A test that creates a fixture folder through the library and removes it in its own `finally` leaves no folder once its test process has ended, in three cases: the test passes, the test fails in its body, and a server start rejects. The same test without the removal passes its own assertions and leaves the folder, and the leftover check reports it (the deliberate break).
2. In the local-dev tests no fixture folder is removed in a hook. Each folder is removed by the test that created it. (A,B)
3. Every server a test started is stopped before that test's folder is removed.
4. One recorded run of the real local-dev cases under a private temp root ends with that root holding no fixture folder.
