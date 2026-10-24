# Merged map: suite-reshape

Merged by A from map-A.md, map-B.md and map-C.md (2026-10-19). Tags name the slots whose own files state the line.

## Critical path (A,B,C)

- Green merge verify is about 12.2 min: fast about 73-77 s, then core about 656-662 s. Core = rest-b, which runs 45 members one after another. Three logs agree (B: L1-L3; C: verify-runs.jsonl median 723 s over 137 green).
- meta-content-coverage is 420 s of rest-b's 656 s. Inside it, storefront-evidence.test.ts is 359 s: 8 real captures at about 45 s each, 7 of them with identical default arguments plus 1 `--no-card-measure`. (A,B,C)
- rest-b without meta is about 235 s. rest-a is 189 s. Every other core member is 105 s or less. (A,B,C)
- Same-load arithmetic, not measured: share captures only about 463 s (7.7 min). Meta in its own lane only about 497 s (8.3 min). Both about 312 s (5.2 min). (B,C) Splitting the rest-b remnant too gives about 266 s (4.4 min). (C)

## Why one capture costs 45 s

- Each run captures 7 routes × 2 widths (360 and 1440). No assertion in storefront-evidence reads a 1440 file. (C; B notes the 1440 default)
- One run spawns 556 separate `blepsis` processes. Every op (298 evals, 28 navigates, 58 key presses, and so on) pays about 40-65 ms of process start and daemon connect. About 30 of the 46 s is that overhead, not page work (page work about 21 s). No timeout or sleep is hit. Spawn site: page-measure.mjs:312-336. (A, measured 2026-10-19)

## Why rest-b is sequential

No shared resource requires it. Servers bind port 0, fixtures use per-run temp copies, and browsers have owned profiles. Env is set per child. (A,B,C) The order comes from the verify-speed lane design, and the alias test requires emdash-kit unit before e2e in one lane (verify-aliases.test.ts:524-545). (B) Rest-b members already run beside 9 other parallel core members, including browser lanes. What is unproven is load, not ports or files. (C) cf-pages-deploy swaps process globals in its own Bun process, so its cases must not be made concurrent inside the process. (B)

## Forks

F1. Cut the repeated captures (A,B,C agree it comes first).
- O1a: one shared read-only output per distinct argument set (default and no-card). The 7 default tests read it. Saves about 270 s. (A,B,C)
- Shape of failure: keep the CLI result and let each existing status assertion fail with stderr (B), instead of a throwing `beforeAll` (C mentions it, B rejects it).
- The scroll-0 test compares two captures back to back by PNG hash. It is the only guard against capture nondeterminism and must keep its own A/B pair. (C) Whether its run A can reuse the shared capture is open. (C)
- Pitfall: the shared dir must stay read-only, and a future flag added "for one test" changes every test's input. (A,B,C)

F2. Capture width (C). Keep 1440 in these real-Chrome tests, or capture 360 only there. Cutting 1440 halves each remaining capture but stops catching a 1440-only crash in the capture code. This is a precision-lock call for the operator.

F3. Per-op process spawn in page-measure (A). Replace about 556 spawns with one long-lived client per run. This speeds every capture, including production site review and other capture tests (estimate about 30 of 46 s per run). It is a shared production library change, and blepsis lives in another repo. A proposes it as a separate chart, not this destination.

F4. Meta's lane. Make it its own core member (B recommends), keep it in rest-b after F1 (A: rest-b would still be the slowest at about 6.5 min), or split by file (C lists it). Moving a script must keep every test reachable exactly once (verify-aliases.test.ts:255-295). (B,C)

F5. The rest-b remnant (235 s). Keep it one list (B), split it into two lists by duration, or move the three heavy members out as core members, the motion-probe precedent (C). Gain about 45 s after F1+F4. (C) Hand-split lists drift. (A,C)

F6. One leaf or two. One leaf pays one full merge run (B). Two leaves land dedup first, with no added load, then the lane move, kept only if a measured full verify is shorter (C, motion-probe rule).

F7. Probe before lane changes. B ran one overlap probe: storefront per-route timing test beside variant-parity, both green in 48.95 s, and says no further pre-fork run is needed. C asks for A1 (rest-b heavy remnant parallel vs sequential, about 4 min) and A2 (meta beside rest-a and playback-probe, about 12 min) because load inflation is unmeasured. Precedent: rest-a took 235 s alone and 327 s inside parallel core (2026-10-11). (C)

F8. Duplicate `test:backlink-promotion-map` in cheap and rest-b (package.json:174, :177). A: drop the rest-b copy. B: keep both invocations. Small gain either way.

## Off route (A,B,C)

- Running fast in parallel with core: verify-speed rejected it (selftest under browser load), and stage order means a cheap red never pays for core. (A,C)
- Retries, relaxed assertions, sampling, deferred checks, a duration ceiling. (B,C)

## Lifetime pitfalls

- R1 Added lanes inflate each other and push timed tests toward their timeouts. Do not turn a load red into a pass. (A,B,C)
- R2 A shared capture hides capture nondeterminism unless scroll-0 keeps its pair. (C)
- R3 The shared output gets mutated or extended by a later test. (A,B,C)
- R4 Lanes drift as tests are added to whichever list the author picks. Meta itself grew 360 s inside one script name. (A,B,C)
- R5 More parallel browsers means more leaks when a run is killed. Keep the browser-owner reaper path. (C)
- R6 Failure counts must still show the same tests ran (68 tests, 343 expects in meta). (C)

## Practitioner sources

Duration-based splitting and the slowest lane setting the wall: Buildkite 2024-12-18 (B), Playwright sharding and parallelism docs (B,C), Tuist 2026-03-25 and Depot 2026-07-15 (A). Shared fixtures are safe only when immutable: Fowler 2011-04-14 (B), Meszaros xUnit Test Patterns 2007 (C), Playwright fixtures and auth docs (B,C), oneuptime 2026-08-14 (A). Hermetic tests before trusting new parallelism: Bazel test encyclopedia (C).
