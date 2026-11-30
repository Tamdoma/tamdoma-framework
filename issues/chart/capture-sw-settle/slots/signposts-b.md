# Signposts: missed angles (B), session 2026-11-29

Evidence read: both INTAKE.md, the draft, `akrogon flaky` (2026-11-29), `issues/verify-runs.jsonl`, `issues/config.yaml`, `package.json` verify scripts, `deploy-core.test.ts` test names.

## Missed session-wide questions

M1. Is the shared load cause in scope, or only per-test races?
- Evidence: `akrogon flaky` lists about 80 distinct tests since 2026-11-22. They cluster per run: 15 tests flipped in the one merge verify ending 2026-11-24T01:52Z (checkout), 7 at 2026-11-25T22:55Z. Both handed tests flipped in that same checkout run and again in the page-data-derivation run (19:48Z).
- Three of the five capture flips and the 2026-11-28 emdash flip had no other verify run overlapping (page-data-derivation, variety-pair-carry, pagespeed-cause). So the load is the suite's own parallelism (`framework:verify:core` runs about 15 lanes at once, `test:cf-workers-deploy` adds `--parallel=3`) or other work on the host (`max_active: 7`).
- Options: M1a (rec) each chart's map must first say whether its test fails from a race in the test or from starvation by neighbouring lanes. A lane or ordering change in `package.json` is an allowed fix surface when starvation is the cause. M1b per-test fixes only.
- Steers: draft items 1, 2 and 4. Under 2a "remove the cause", a starved test has no clock-free fix inside its own file.

M2. Diagnose before reproduce.
- Draft 3a forces "the race" on purpose. Both intakes say the failure text is gone, so the race is a guess. A forced race can go red on main and green after while the real flake stays.
- Rec: step one of each chart is to capture the real failure text (repeat the lane under verify-like load, keep the log). 3a then proves the fix against that captured failure. Repeated runs are the diagnosis tool, not the proof.
- Steers: every done-criterion, and leaf order (a capture step precedes the fix leaf).

M3. What number means "eliminated"?
- Base rate: 145 merge verifies since 2026-11-24, 5 capture flips (about 1 in 29) and 7 emdash flips (about 1 in 21). 41 merge verifies fell in the 48 h window.
- A quiet 48 h proves little at these rates. Rec: state the exit bar up front, for example zero flips over the next 100 merge verifies, checked by the Watcher after the leaves land. The leaves close on 3a, the chart goal closes on the count.

M4. Fix the family, not the one named test.
- "capture reset asset rejects naming its URL and settles every handler" flipped 2026-11-23T23:41Z. It has the same shape as the handed test: `sharedCaptureBrowser`, then `expectNoUnhandledRejection()`. Four tests in the file use that helper.
- emdash: three different `startLocalEmDash` tests plus the `(script)` and `(unnamed)` rows flipped, so the scope is the launcher and fixture path, not one case.
- Rec: draft 1a should name the unit of scope as "tests sharing the helper or launcher", decided now instead of per fork.

## Missing hard limits

L1. The in-run rerun (`rerun: verify: bun run framework:rerun`) stays as is. Seven of the eight flip runs I checked ended verify exit 0, so the rerun hides the flake from the merge. No leaf may count a rerun pass as fixed, and none may widen the rerun.
L2. Draft 2a bans raised timeouts, yet per-script `--timeout` already exists (`test:cf-workers-deploy` 30000, `test:browser-owner` 240000). State whether the ban covers changing those existing values. Rec: yes, frozen.
L3. Draft 5a (delete) needs the same bar as a fix: the named surviving test must fail on the reintroduced bug, shown red.
L4. `deploy-core.test.ts` is 11,400 lines and was touched by production-compare (merged 09:50Z today). Open leaf static-head-and-urls works in `dev-build-astro/test/emdash-kit/`. Leaves need narrow owned surfaces and an order against that leaf.

## Needs the draft's "none" misses

N1. Registry access. The emdash fixture runs an install (`createFixtureRoot: install failed ... lockfile is frozen`), and verify setup is `bun install --frozen-lockfile`. Reproduction needs the package cache or network.
N2. Host capacity. M2 load runs compete with live merge verifies on the same 32-core host and can cause new flips in other leaves. Needs a rule: run them when the queue is idle, or accept the noise.
N3. Akrogon change. If the map wants red logs kept after a leaf closes (the reason both charts start blind), that is a change in the akrogon repo, outside this repo's leaves. Record as a seed, not a fork here.
N4. No key, account or paid run found. Agree with the draft on that part.

## Disagreement with a recommendation

Only 3a as written, per M2. 6a order is fine, with one note: both charts share the M1 question, so answer M1 once before mapping either.
