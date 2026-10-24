# Map A (blind, written before reading map-B.md or map-C.md)

## Critical path, measured

Source: merge verify log issues/open/satellite-plan-fit/pool-parity/pool-parity/implementation/check-verify-1792378782429-2313376.log (last 5 green merge verifies average 12.33 min).

- `framework:verify` = fast (77.4 s: cheap 25.6 s, hooks:selftest 51.9 s), then core (655.6 s). Stages run one after the other (package.json:174-179, run-verify-stages.ts).
- core runs its members in parallel, so core = its slowest member = rest-b 655.6 s. Next slowest: rest-a 189.1 s, playback-probe 104.8 s, cf-workers-deploy 103.9 s.
- rest-b runs its members one after another. meta-content-coverage alone takes 420.2 s (64% of rest-b). The rest of rest-b is about 235 s.
- meta-content-coverage = `bun test ./.claude/skills/test-verify/test/` (10 files, serial) then test-meta-content-coverage-cases.ts.
- Inside it, `storefront-evidence.test.ts` runs the real capture CLI 8 times (lines 80, 116, 148, 185, 240, 241 `--no-card-measure`, 271, 286) on the same fixture `kit/fixtures/storefront-capture`, about 45 s each, so about 6 min.

## New measurement (A, 2026-10-19, this host, idle)

One real `run-site-capture.ts` run on that fixture: 46.7 s wall, 33.1 s user CPU. Per-capture page work reported in the output (`timings.core_ms + evidence_ms`) is about 1.5 s × 14 captures (7 routes × 2 widths) ≈ 21 s.

A PATH wrapper logged every `blepsis` call: **556 blepsis process spawns per run**, summing to 45.4 s (all of the wall time). Every op is a fresh Node process that connects to a per-tab daemon: eval 298 calls avg 64 ms, navigate 28 avg 384 ms, press_key 58 avg 65 ms, open_tab 28 avg 100 ms, and set_viewport, set_script_enabled, emulate_media, stop, screenshot, reload at about 40-80 ms each. The floor per call is about 40-65 ms whatever the op does. So about 30 of the 46 s is process startup and IPC, not page work. The 15 s launch and 30 s op timeouts in page-measure.mjs:23-24 are never hit, and the 2000 ms sleeps (lines 375, 501) only run on retries. The 45 s is not a wait.

Spawn site: page-measure.mjs:312-336 `bc()` runs `spawn('blepsis', args)` per op. `captureFinishedSite` (finished-site-review/site-capture.ts:731-790) opens two pages per route and width (`capturePage` plus `measureRouteExtras`).

## Forks

F1. How to cut the storefront capture cost (the biggest single lever, about 6 of 11 min of core).
- O1a: run the capture once per distinct argument set (normal and `--no-card-measure`) and have the 8 tests assert on that read-only output. 8 runs become 2 (saves about 4.5 min). It only touches the test. Pitfall: the output must be immutable (read only, each test copying it if it writes). A test that later needs different inputs must not mutate the shared directory.
- O1b: remove the per-op process spawn in page-measure (one long-lived blepsis client or a direct CDP socket per run, or fewer, larger evals). Every capture speeds up, including production site review, satellite capture and the other capture tests in rest-a and rest-b. The estimated gain is about 30 of 46 s per run, an estimate. Pitfall: page-measure is shared production code with lifecycle, runtime and browser-owner tests (`page-measure-lifecycle.test.ts`, `page-measure-runtime.test.ts`, browser-owner). blepsis lives in another repo (/home/ivan/Work/infra/blepsis, 5126527), so a library import couples the two repos.
- O1c: both. O1a removes repeated work and O1b removes the fixed cost. Together the suite pays about 2 × 15 s instead of 8 × 45 s.
- A leans to O1a first. It deletes redundant work in the test, with no production change and the same assertions. O1b is a separate, larger product change whose gain should be measured, not assumed.

F2. How to shorten rest-b after F1.
- After O1a, meta-content-coverage drops to about 2.5 min and rest-b to about 6.5 min. That is still core's slowest member (rest-a 189 s).
- O2a: split rest-b into two parallel lanes by measured duration (longest first, LPT). The target is the next slowest core member, about 3-3.5 min.
- O2b: run meta-content-coverage as its own core member and leave the rest of rest-b sequential.
- O2c: leave rest-b alone and take only F1.
- Pitfall: rest-b is sequential for a reason that must be proven, not guessed. I found no fixed ports (mpa-navigation uses listen(0)) and unique temp dirs. Browser tests (offer-tracking, variant-parity, emdash-kit) use workers 1, and browser-owner reaps by user-data-dir. Parallel browser lanes add CPU contention on this host. Core already runs 7+ members at once, so more lanes can slow every member. Measure before choosing.

F3. Duplicate check: `test:backlink-promotion-map` runs in both cheap and rest-b. Drop it from rest-b. Same assertions, run once. Small gain (its duration is in the log, under 10 s).

F4. fast stage (77 s) runs before core, one after the other. hooks:selftest is 51.9 s. Running fast in parallel with core would save about 77 s but loses fail-fast on cheap checks. That costs a full core run on every cheap red. Off route unless the operator wants it. The cheap red rate decides it.

## Fog

- Whether test-verify's other 9 files hide a similar repeat (the 89 s line 238 test runs two captures).
- spaced-checkout at 24.4 s: not yet inspected.
- Whether core members slow each other now (CPU contention). One run with core members timed alone versus together would show it.

## Practitioner sources

- Duration-based bin-packing (LPT) and "the slowest file sets the floor": Tuist test sharding (2026-03-25), python rstest sharding docs, Depot (2026-07-15).
- Shared fixtures are safe only when immutable or read only: oneuptime Terratest (2026-08-14), Currents Playwright anti-patterns, shiplight test-data guide, PHPUnit fixture docs (shared fixtures couple tests and hide state leaks).

## Lifetime pitfalls

- A shared capture fixture invites later tests to add routes or flags to the one shared run, which makes it slow again. Keep one run per distinct argument set, named by its arguments.
- Lane splits rot as durations change. A static split by hand drifts. Decide whether the split is recomputed from recorded durations or reviewed on a trigger.
- Any change must keep the same red and green verdicts. A test that fails today must still fail, so each changed test keeps a deliberate break.

## Measurement needed before handoff

1. Recount meta-content-coverage after F1 on one run (cheap, local).
2. If F2 is chosen: one core run with rest-b split, compared with today, on the same host load.
