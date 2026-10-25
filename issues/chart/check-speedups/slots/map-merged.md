# Merged opening map

Sources: A `map-A.md`, B `map-B.md`, C `map-C2.md` (C second run, current model). C's first run `map-C.md` came from another model; its items are tagged `C-r1` and count as evidence, not as a slot vote.

The operator now wants the full list of worthwhile items, not one pick. Each item below is a candidate leaf.

## Shared baselines

- Merge verify is ~245 s today (7 post-rebalance merge runs 2026-10-25 08:59 to 09:31 UTC, 240 to 246 s, `issues/verify-runs.jsonl`). Solo after the re-deal: cheap 26.7 s and core 214.9 s, with lanes rest-a 175, rest-b 198, rest-c 211 and rest-d 215 s (`issues/closed/verify-revisit/verify-lanes-rebalance/implementation/report.md:36`). (A,C). C-r1's 416 s average predates the re-deal.
- Merges run one at a time, so core wall is merge-queue throughput (A).
- Leaf `cheap` takes a median 27 to 36 s and runs a median of 4 times per leaf (p90 10) (A,B,C).
- Loaded medians inflate a lot: `test:emdash-kit` 95.4 s loaded vs 3.8 s idle (C). Baselines need idle solo runs plus one whole run under real load.
- Token ledger ends 2026-08-24, so there is no current token-cost baseline (A,C).

## Items

### I1. Run cheap's members concurrently (B,C)

- B: two lanes. The static checks (`hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `contracts:verify`, `lint`, `skills:scan`, `sections:scan`) run sequentially in one lane, beside `test:browser-owner` in the other. The affected batch measured 22.3 to 13.5 s (−39.6%). Whole cheap is projected at −24.7%.
- C: make all of `framework:verify:cheap` (`package.json:177`) `--parallel --no-exit-on-error`. With `test:browser-owner` at 13.4 s of 26.7 s, the projection is ~14 to 15 s (−44%).
- The design fork is two lanes vs full parallel. B keeps concurrency at 2 to protect browser-owner sweeps. C would prove that no other cheap member launches a browser or writes a shared path.
- Axis: speed of every leaf check, plus ~13 s off the cheap stage of each merge verify (~5% of full verify) (C).
- Risks: hidden shared writes (tsc build info, contracts ledger at `contracts-verify.ts:1352`, temp roots) (B,C), interleaved logs (C), and text pins at `verify-aliases.test.ts:318` and `browser-owner.test.ts:456` (B). These are removed by the existing alias coverage and duplicate tests (`verify-aliases.test.ts:332,377,382`) (B), repeated parallel runs including beside a core run (C), and a two-member planted break that must report both members and keep core `not_run` (B,C).
- Open: Q1, why cheap stayed sequential while core went parallel (C).

### I2. Playback-probe test burns a full 60 s poll deadline every run (C)

- In `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts:116`, `pause persistence observes the page re-entry callback inside the window` takes 68.1 s of the suite's 98.2 s. `pagePoll` (line 144) polls up to 60 s (line 153) and returns `hit:false` without failing. The first paused poll misses, and a retry click succeeds.
- Gain: ~38 s off a 98 s check (−61%). This leaves the verify wall unchanged today, since it is a parallel core member below the ~215 s lane pole. It frees one browser for ~60 s of every merge verify, and it is a quality gain because a first click that never pauses is hidden today.
- Fork: the cause could be test timing or a probe product defect in `playback-probe.mjs` `TOGGLE_POINT_EXPR`/`measurePausePersist`. The leaf diagnoses before choosing.
- C-r1 noted the same 68 s test as the residual critical path (Q3 there).
- Proof: the test drops under ~15 s, and making the toggle a no-op must fail inside the overall deadline.

### I3. Unchanged-output capture pays Playwright's 500 ms `networkidle` floor per route, width and site (C)

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:677` waits on `networkidle`, while the same function already tracks every request (lines 655 to 668). The fixture does 10 waits per join test, about 5 s of floor, which matches the 5.2 s test cluster.
- Gain: `test:cf-workers-deploy` 89.7 s idle (193.5 s loaded median) to ~45 to 55 s. This is product code, so production join prep also gets faster per route.
- Risk: late-starting fetches get captured incompletely. That is removed by a fixture that fetches 300 ms after load and must still be captured. Product wait semantics change, which is an operator fork.
- Confidence medium: wait time was not instrumented apart from build and browser launch.

### I4. `--parallel` inside the heavy single suites, then re-deal the rest lanes (C-r1)

- C-r1 measured: `test:satellite-network` 106 to 23 s, `test:satellite-network-plan` 39 to 17.5 s, `test:satellite-update-discard` 32 to 2.4 s, `test:cf-pages-deploy` 25 to 9.3 s and `test:meta-content-coverage` 63 to 35 s, all with `--parallel=4`. Each test file owns a private temp spec root.
- This is the only item that moves the merge-verify wall, where the lanes pole at ~215 s. verify-revisit re-dealt the lanes but never added in-suite `--parallel` (A).
- Risk: whole-run contention. verify-revisit's selftest shard was faster in pieces but slower whole (`ab5a3874f`, 295 s vs 284 s) (A). That is removed by a whole-run keep-rule.
- C-r1's numbers came from a dirty tree with pre-existing fails and need re-measuring. C's second run rejected none of them by name but found no single change cutting total verify by 20%.

### I5. Collapse verify's cheap-then-core serial stages (C-r1)

- ~7% on passes, under 20% alone. I1 already takes most of this gain (A,C-r1). Proposed: drop it.

## Measured and rejected

- Merge bounces (A). 212 bounces at a median 18.6 min each (147.6 h). In the 25 latest red merges cheap passed every time, core failed every time and `hooks:selftest` failed in 22, on the tests `fixture-flakes` rewrote (merged 2026-10-24T20:04Z). Since 2026-10-24T22:00Z: 11 attempts, 0 red. Already fixed, so keep a watch only.
- Same-tree verify reuse: 3% of verify hours (C).
- Current flaky list as a leaf: no single flake carries 20%. The 2026-10-25 verify failure rate is 1 of 9 (C).
- Token cost: no current baseline (A,C).

## Where slots differ

- I1 is two lanes (B) vs full parallel (C).
- The bar: B and C both say no single item cuts total verify wall by 20%. A adds that I4 is the only candidate that could, and it needs re-measuring.
- I3 touches product behaviour, unlike the others (C flagged it as an operator fork).

## Operator forks

- D1: Is the 20% bar judged on the changed check (I1, I2 and I3 pass), on leaf-loop latency (I1), or on merge-queue wall (only I4 could)?
- D2: For I1, two lanes or full parallel?
- D3: For I3, allow a change to product capture wait semantics?
- D4: Run these as independent parallel leaves in one chart, or chart only the top N?
