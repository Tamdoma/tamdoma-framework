# Brief: playback-pause-wait

## What

The test `pause persistence observes the page re-entry callback inside the window` in `bun run test:playback-probe` stops waiting out a full 60 s poll after a missed first pause click. The leaf first diagnoses why the first click misses, then fixes that cause in `playback-probe.test.ts`, or in `playback-probe.mjs` only when the defect is shown there. The suite finishes in at most 80% of its before time on the same host, and every pause-persistence and re-entry check still holds.

## Why

The suite takes 98.17 s idle, and this one test takes 68.06 s of it (`issues/chart/check-speedups/slots/map-C2.md` C1). Its paused poll (`pagePoll`, a fresh 60 s deadline per call) waits out the deadline, returns a miss without failing, and then a re-click succeeds. `issues/chart/leaf-speed/forks/flaky-tests.md` records five strict red runs from a playback pause/CDP timeout.

## Done-criteria

1. The implementation report names the cause of the first-click miss. The evidence comes from an instrumented run of base behavior, using a temporary in-page witness that is removed afterwards and kept apart from the timed base runs. If the diagnosis stays inconclusive, the report says criterion 4 is unmet and no wait change lands. (A,C)
2. On head, `bun run test:playback-probe` still admits a real pause, still observes the page re-entry callback inside the window, and still rejects a toggle that never pauses. (A,B)
3. When the cause is in `playback-probe.mjs`, the probe no longer misses the first pause click on the test's page. (A,B)
4. Cost: median external wall time of `bun run test:playback-probe` on head is at most 0.80 × the median on base, under the measurement rule in design.md, with every run's wall time, loadavg and Bun version recorded in the implementation report.
