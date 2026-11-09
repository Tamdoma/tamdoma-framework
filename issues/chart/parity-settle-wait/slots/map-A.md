# Opening map: parity-settle-wait (slot A)

## Surface (better-than-training, inspected 2026-11-09)
- verify-variant-parity.ts runScenario: reads start once, runs record actions (the record's `wait` is a fixed page.waitForTimeout), reads each observed property once, compares within tolerance. runParity: page.goto + fixed 200 ms before every scenario; sectionBoxes and the reduced-motion/js-off visibility contexts also read once after fixed 200 ms.
- Fixture fail-fallback-never-runs: native adds `.tl` on the first scroll event, opacity transitions 200 ms linear; record waits 300 ms then reads. Exact `0` in the failure means either no scroll event dispatched or the transition never advanced by the read: both depend on rendered frames, not JS speed.
- Production gate: post-build-gate.md runs the same script on real builds, non-zero BLOCKS. Same flake can block a real client build.
- Writer contract: design-create-components/kit/contracts.md `_motion-record.json Schema`. Its own example has `actions: [scroll]` and no wait; nothing tells the writer when `end` is read. Writer and checker do not share the timing rule.
- Precedent lock: merge-flow/forks/flake.md Taken 2026-10-11 (operator): fixed sleep before a state read becomes a bounded wait on that state, one total deadline, 100 ms polls, elapsed recorded; retries/quarantine off route.

## Measurement (2026-11-09, scratch, discarded)
- Fixture alone via runParity, idle: 5/5 native pass. Under 64 busy loops (load avg 42 on 32 cores): 10/10 pass. CDP Emulation.setCPUThrottlingRate 6x and 20x: 6/6 and 6/6 pass. Limits: mechanism stays suspected; the real failures ran inside the full suite with other browsers and seats; no trace was kept (self-test scratch is removed at exit).

## Forks
1. How the end read settles. Pick: after the record's actions, poll the observed property every 100 ms until within tolerance or one total deadline, failing with last value and elapsed ms. Rejected: getAnimations().finished (misses a transition not yet started, scroll-driven animations never finish); longer fixed wait in the fixture (moves the threshold, production gate keeps the flake); whole-run retry (off route by lock).
2. Scope inside the file. Pick: scenario reads (start and end; drop the post-load 200 ms sleep before scenarios since start then settles). Layout and visibility reads stay: no observed failure, different settle mechanism (stability, not an expected value). Cost: those sleeps remain until one goes red.
3. Writer contract. Pick: contracts.md states the end value is the value the target reaches within the checker's deadline after the actions, so `wait` is not a settle device. One sentence, writer and checker share the rule.
4. Deadline value: one constant, test scale (about 3 s), not record-supplied.

## Pitfalls
- Transient pass-through (an animation crossing the end value then settling elsewhere) passes a first-match poll. Today's single read has the same exposure at one instant. Cost of fork 1, stated.
- `end == start` scenarios (nothing should change) match at the first poll right after actions, same as today: no regression; the record's wait keeps running as a minimum.
- Failing fixtures cost the deadline per failing check (about +9 s on a ~53 s self-test).
- Proof must not depend on load: a new pass fixture whose native reveal lands later than the record's wait (class added by setTimeout ~700 ms after scroll) is red on today's code and green after; fail-end-state (0.5 never reaches 1) and fail-fallback-never-runs (forced-fallback only) keep failing as expected.

## Split
One leaf, framework repo: settle the scenario reads in verify-variant-parity.ts plus the contracts.md sentence. No external operation, no grant, no need.
