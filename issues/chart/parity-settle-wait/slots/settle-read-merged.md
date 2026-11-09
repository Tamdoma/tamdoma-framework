# Merged notes: settle-read (opening maps as blind fork notes)

Sources: slots/map-A.md, slots/map-B.md (both written blind against the same intake, surface and locks; B's map answers every question of this fork, so it stands as B's fork notes).

## Q1 Completion signal for scenario reads
- Poll the declared state every 100 ms until within tolerance or the deadline, fail with last value and elapsed (A,B). Reason: handles late frames, keeps real wrong-end failures. Cost: failing checks take the deadline.
- All observed properties of a scenario must match in the same snapshot (B). A did not address multi-property scenarios; A adopts.
- Rejected: longer fixed sleep (A,B), whole-scenario or whole-run retry (A,B; off route by the 2026-10-11 lock), getAnimations().finished (A,B: misses a transition not yet started, scroll-driven animations never finish).
- Mechanism: host-side loop over one property-vector snapshot with monotonic time, 100 ms yields capped by remaining time; not waitForFunction (needs explicit finite timeout, default 0) and not motion-probe's generated CDP expression (B). A had no preference; adopts.

## Q2 Record waits
- Every record action runs as written, in order, including `wait` (A,B). Polling starts after replay. `end == start` scenarios match at the first poll, same as today (A).

## Q3 Start read and budget
- Start also settles to the declared start, replacing the 200 ms post-load sleep before scenarios (A,B).
- Budget: one scenario deadline (B) of 5,000 ms plus the sum of declared waits (B); A proposed ~3 s constant from the end of actions. A adopts B's single budget: one deadline, record waits keep their allowance, no multiplied per-phase budgets.

## Q4 Scope inside the script
- Scenario path only; sectionBoxes and reduced-motion/js-off visibility sleeps stay, remaining risk stated (A,B). Reason: no observed failure, different predicate (stability, not an expected value).

## Q5 Writer contract
- A: one sentence in design-create-components/kit/contracts.md `_motion-record.json Schema` stating how the checker reads start and end (standing design: writer and checker share one rule).
- B: keep the record writer and schema unchanged; do not reinterpret `wait`.
- Differ. A's sentence states the read rule only and does not tell writers to drop waits.

## Q6 Deterministic proof
- A: a new pass fixture whose native end state lands ~700 ms after the scroll (past its record's 300 ms wait), red on today's code, green after, run by the existing self-test. No seam.
- B: a gated stale-first-read case injected at the browser boundary or a focused test seam (B P3 proved the strategy with a temporary wrapper), plus cases for multi-property conjunction, wait/interaction ordering, wrong start, and a controlled clock.
- Differ. A: the fixture is the cheapest sufficient test and uses existing machinery; existing negatives already cover wrong start (fail-double-init), never-reaching end (fail-end-state), fallback (fail-fallback-never-runs), missing target (fail-unresolvable-target).

## Evidence
- better-than-training: verify-variant-parity.ts runScenario/runParity/selfTest (A,B); fixtures (A,B); post-build-gate.md Gate 3 (A,B); contracts.md schema (A,B); component-construction.md Step 5 writes records (B).
- practitioner: Playwright actionability (opacity 0 counts as visible, click does not wait for a fade) and page.waitForFunction default timeout, CSS Transitions "starting transitions" (start time tied to style change events), scroll-animations event loop, CDP setCPUThrottlingRate (B, read 2026-11-09).
- Measurement: not reproduced under host load avg 42 (A, 10 runs), CDP throttle 1/6/20x (A 12 runs, B 9 runs). B P3: injected stale first read is red on current code and green with a 100 ms / 5 s endpoint poll; B P4: fail-end-state stays red with polling.

## Pitfalls
- Transient crossing of the end value passes a first-match poll (A,B). Same exposure as today's one-instant read. Stated as the option's cost and proof limit (B R8).
- Failing fixtures add the deadline per failing check (A,B). Measure self-test time before and after.
- Timeout erases evidence (B R5): detail keeps property, expected, last observed, elapsed.
- Browser errors propagate, never become pass (B R5).
