# Opening map: merge-speed, seat C (blind)

My own position, from the live surfaces named in the brief. I ran no verify or browser suite. Evidence: `package.json` scripts, `run-verify-stages.ts`, the declined-guide-publish, handback-offer-evidence and media-range-seek merge logs read through `akrogon log`, `issues/verify-runs.jsonl`, `merge-attempts.jsonl`, `timings.jsonl`, framework `issues/config.yaml`, akrogon `src/verify.ts`, `src/batch.ts`, `src/land.ts`, and the earlier charts' `CHART.md` files plus suite-reshape `forks/lanes.md`.

## What sets the wall time today

- F1: A clean merge attempt is the verify run plus about 4 s. Sample 2026-10-19 evening: attempt 286-295 s, verify 281-291 s, about 2 s before (sparse worktree, fetch, rebase already applied) and 2 s after (gates, push). Setup `bun install --frozen-lockfile --backend=copyfile` medians 2.2 s (last 100 `timings.jsonl` setup records). Setup, worktree creation, guard, push and queue bookkeeping are not the problem.
- F2: The verify is two serial stages, `framework:verify:fast` then `framework:verify:core`, split by `run-verify-stages.ts` so a red fast skips core. Sampled walls: fast 71-81 s, core 202-207 s.
- F3: Per-member wall time already exists in every log. Bun prints a `Done in` line per script, including each lane itself. Three sampled green logs agree within a few seconds:

| Member | Wall (s) |
|---|---|
| `framework:verify:rest-a` (80 sequential scripts) | 202-207 |
| `framework:verify:rest-b` (20 sequential scripts) | 145-151 |
| `framework:verify:rest-c` (24 sequential scripts) | 128-132 |
| `test:cf-workers-deploy` | 111-115 |
| `test:playback-probe` | 99-100 |
| `test:meta-content-coverage` | 94-98 |
| `test:audit-satellite-network` | 70-75 |
| `test:motion-probe` | 51 |
| `test:render-satellite` | 39 |
| `test:variant-review` | 25 |
| `test:port-parallel`, `test:recording-replay` | 4, 0.1 |
| `framework:verify:cheap` (in fast) | 26 |
| `hooks:selftest` (in fast) | 45-55 |

- F4: Core's wall is rest-a's wall. Core 202-207 s equals rest-a 202-207 s in all three logs, and rest-a's last script prints last. That is why halving meta (174-222 s down to 94-99 s) moved nothing: meta was never the slowest member once it became its own member. Suite-reshape `lanes` 1a split the rest-b remnant into rest-b and rest-c and left rest-a whole. Its own notes flag this: rest-a as the next pole was an open question, and its keep rule only asked that each move be green and shorter. It is now measured: rest-a is the pole.
- F5: Rest-a is heavy because it is one sequential chain of 80 `bun run` invocations, not because of one huge test. Its largest items in the declined-guide log: `test:audit-design-impeccable` 33.5 s, `test:factory-update` 30.3 s, `test:satellite-network` 25.0 s, `test:satellite-network-plan` 19.1 s, `test:index-urls-runner` 13.0 s, `test:renderer-expectations` 11.6 s, `test:drip-cadence` 11.3 s, then a long tail. Its bun-test blocks sum to about 115 s; the other about 90 s is sequential node/bun fixture scripts and one nested `tsc`. Rest-b and rest-c each hold one movable heavy item: `test:variant-parity` 54.3 s (rest-b), `test:e2e:emdash-kit` 67.6 s plus `test:emdash-kit` 20.9 s (rest-c).
- F6: Fast costs 71-103 s of pure serial time on every green merge. Cheap is 26 s (of which `test:browser-owner`, a browser suite, is 13.8 s; four typechecks about 6.5 s). `hooks:selftest` is 45-77 s: 4,385 tests, 289 files, `--parallel=8`, recorded file times in `.claude/hooks/selftest-timings.json` sum to about 205 s of work. Fast-before-core buys one thing only: a red fast skips core (merge-gate fail-fast). In the current shape (2026-10-19 from 15:55, 22 merge verifies) only 1 of 7 reds stopped in fast (79 s); the other 6 paid the full 266-367 s.
- F7: Red runs cost the same as green runs, then cost again. Core runs `--parallel --no-exit-on-error`, so one red member does not stop the rest (the verify-speed lock: every failure shown). Current-shape reds median 293 s, greens 291 s. A red then rerun makes one attempt about 590-650 s (network-build-audit-repairs 647 s, site-client-target 629 s, each holding two verifies). The `--known-red` path adds a full base verify (about 285 s) on top. Of 22 current-shape merge verifies, 7 were red, about 32 minutes of merge-turn time that landed nothing.
- F8: Throughput is one leaf per verify. `merge-issue` gives each leaf its own turn; `buildStack` in `src/batch.ts` stacks one holder head onto the base; `land` verifies, gates, pushes that one top. The verify-speed destination (one full run covering a batch of leaves) is not what the live code does. On 2026-10-19 evening merges landed back to back about 5 minutes apart, so a leaf's wait to land is roughly the queue length times 285 s. Per-merge wall and queue throughput are the same number here.
- F9: Host headroom is not the limit. This host has 32 cores and 123 GB RAM. Late in core, most members have finished and rest-a runs one script at a time, so most of the machine is idle while the wall clock runs. The merge-attempt pressure fields exist but nothing in the sampled logs suggests memory pressure.

## Redundant or removable before anything is added

- R1: The rest-a/rest-b/rest-c split itself. Three hand-balanced sequential lists are a standing maintenance cost: every new test lands in one list and quietly unbalances it, and this is the third chart to pay for rebalancing (verify-speed five lanes, suite-reshape lanes, now rest-a). Removing the static lists removes the whole class. Keeping them and rebalancing again buys one chart's worth of time.
- R2: The fast/core stage split for `hooks:selftest`. Selftest is not a cheap gate; it is the second-largest single suite in the whole verify. It sits before core only by grouping. Cheap alone is a 26 s gate; selftest as a core member would run during core's 200 s, much of it on cores rest-a cannot use.
- R3: `test:browser-owner` (13.8 s, real browser) inside the "cheap" gate. Cheap without it is about 12 s. It is a leaf-level check too (`checks: cheap` in `issues/config.yaml`), so it also slows every leaf check.
- R4: Exact duplicate runs inside one verify: `test:backlink-promotion-map` runs in cheap and again in rest-b (about 0.03 s; suite-reshape kept it only because the lock said every current invocation still runs, which is a reason to fix the lock's wording, not the duplicate). `test:backlink-audit-spine` runs standalone in cheap (3.2 s) and again inside `hooks:selftest`, which runs the whole `.claude/hooks/tests` directory (1.7 s recorded there). Small seconds, but they prove there is no duplicate guard, and verify-speed already took a no-double-run rule that is not stopping these.
- R5: `test:audit-satellite-network` spends about 70 s in `run-fixtures.ts` and 0.13 s in its bun tests. Whatever the fixtures rebuild each run is candidate removable setup, in the same family as the capture sharing suite-reshape already did for meta. Same question inside rest-a's `test:factory-update` (30.3 s) and `test:audit-design-impeccable` (33.5 s, of which one forced-failure timeout test is 24.1 s).
- R6: Single tests that wait in real time: playback-probe's pause-persistence test is 68.2 s of its 99 s (7 tests total); meta's spaced-checkout test is 47.2 s of its 97 s. These matter only after the lane problem is fixed, when cf-workers (115 s), playback (99 s) and meta (97 s) become the floor.
- R7: `test:cf-workers-deploy` runs 539 tests with no `--parallel` flag while sibling suites use `--parallel=4` or `8`. One file, `deploy-core.test.ts`, is 11,569 lines and about 368 tests. Whether it can parallelise is a question about shared state in that file, not about Bun.

## Forks

### K1: How core's 12 members are laid out

- O1: Rebalance the static lists again. Split rest-a into two lists by the `Done in` numbers (verify-aliases already discovers lanes by the `framework:verify:rest` prefix) and move `test:variant-parity` out of rest-b. Expected core: about 115-130 s, set by cf-workers. Breaks nothing new; every script still runs once in the same order within its list. Invites: a fourth rebalancing chart when the lists drift again.
- O2: Delete the static lists; run all rest items through one bounded parallel pool. The pool runner would extend the existing `run-verify-stages.ts` pattern (spawn, time, report per item) instead of nested `bun run --sequential` inside `bun run --parallel`. This removes lane balancing permanently and gives per-item wall lines for free. Risks: items that share ports, browsers, or scratch state were made safe per lane (test-cost: own port per check, one browser per lane), so pool width and browser items need care; a red seen only under the pool must drop the move or be fixed at its source, per the suite-reshape rule.
- O3: Keep lists, but split only rest-a's five heaviest items (about 121 s combined) into direct core members. Smaller diff than O1, core about 130-150 s. Invites the same drift as O1, slower.

My position: O2 if a load probe shows the item set tolerates it, else O1. O3 is the worst trade: same recurring cost, less gain.

### K2: Whether fast must finish before core starts

- O1: Keep fast before core (merge-gate fail-fast; verify-speed did not choose fast beside core as a sixth lane, citing selftest under browser load). Cost: 71-103 s on every green merge, forever. Benefit: a red in cheap or selftest skips core; in the current sample that saved about 200 s once in 22 runs.
- O2: Split fast. Cheap stays the gate (26 s, or about 12 s if browser-owner moves to core); `hooks:selftest` becomes a core member. Saves most of selftest's 45-77 s on green merges. Risk: selftest under core load runs slower per test and its timeout-sensitive tests may flake; that risk is testable in one probe run, and core's tail is mostly single-threaded rest-a work, so contention is bounded. A red selftest no longer saves a core run, which costs about 200 s on the rare red-selftest merge.
- O3: Run all of fast beside core as one more member. Saves the full 71-103 s on green merges and loses the fail-fast saving entirely. This reopens the verify-speed lock directly, so it needs an explicit operator decision, not a leaf-level choice.

My position: O2. It keeps the cheap gate that actually catches cheap reds fast, and removes the serial cost of the one suite in fast that is not cheap.

### K3: One leaf per verify, or a batch per verify

- O1: Keep one leaf per turn (live behaviour). Every landing pays the full verify; queue wait grows linearly; a red blames exactly one leaf.
- O2: Revive the verify-speed destination: stack several ready leaves, verify the stack once, land all, and split the stack on red to find the culprit. `buildStack` already builds a rebased top in disposable state and akrogon once landed a two-way batch split (verify-speed off-route note). Throughput gain is the largest available anywhere in this map: N leaves for about one verify. Costs: a red stack needs bisection verifies; `Test-Change` trailer and receipt rules are written per leaf and per tested top; the merge-issue flow (wake=red, sole holder, broadcast per owner) assumes one holder. This is an akrogon change, not a framework package.json change.
- O3: Keep one leaf per verify but let the next leaf's verify start while the holder's push and bookkeeping finish. Worth about 4 s. Not worth doing.

My position: K1 and K2 first because they are small and measured; K3 O2 is the real systemic lever and should be charted on its own evidence, starting with why the earlier batch work stopped at one holder.

### K4: What a red core run should cost

- O1: Keep `--no-exit-on-error` everywhere (every failure shown, per verify-speed). A red costs a full run, every time.
- O2: Inside core, let the first red member stop the members that have not started, while members already running finish and report. With a pool (K1 O2) this is natural; with `bun run --parallel` it is not available. Saves real time only when the red item runs early. Breaks the letter of the every-failure-shown lock; the fix round then discovers further reds one merge later.
- O3: Keep full red runs at merge, but stop paying for them twice: the merge-issue red flow already reuses receipts by tree, yet a repaired head reruns all 163 invocations, including the roughly 150 that passed on a tree differing only in the repair. Any narrower rerun is merge-time subset selection, which verify-speed rejected. Naming it here only to keep the lock visible.

My position: O1 until K1/K2 land. Red cost is a green-rate problem (7 of 22) more than a runner problem.

### K5: The next floor after lanes (cf-workers 115 s, playback 99 s, meta 97 s)

- O1: Leave them; accept a core floor of about 115 s.
- O2: Attack each by cause: cf-workers file split or `--parallel` if its state allows; playback's 68 s real-time wait shortened at the probe level or the case split so the long wait overlaps the other cases; meta's spaced-checkout case (47 s) given the capture-sharing treatment. Each is its own leaf with its own proof; none should be bundled into the lane change, or a red cannot be blamed.

## Pitfalls, and what removes each

- P1: Optimising a member that is not the pole, again. The capture-session result is the standing example: meta halved, merge unchanged. Removed by reading the `Done in` lane lines before choosing any target, and by the keep rule suite-reshape already used: a move stays only if the merge verify is green and the whole wall is shorter.
- P2: Load flakes from new parallelism (browser tests timing out under CPU contention). Removed by probing candidate versus control under the same host load, treating a red seen only under new parallelism as a reason to drop or fix that move, never to retry until green or relax a timeout.
- P3: Shared-state collisions in a pool (ports, browser profiles, scratch roots, the root-state sentinel). Removed by keeping per-item scratch isolation as the entry condition for pool membership, and by the existing checkout and root-state guards staying on.
- P4: Quiet proof loss during list surgery: a script dropped from every list, or run twice and counted once. Removed by a mechanical before/after diff of the full invocation set (163 leaf invocations today, 162 unique) as part of the lane leaf's proof.
- P5: Timing comparisons polluted by other work on this host (a second verify, a browser suite, agent load). Removed by comparing merge-log `Done in` lines across several real merges, as this map does, rather than one timed run.
- P6: Fixing per-merge wall while the queue stays serial. At about 285 s per landing the queue, not the run, is what a waiting leaf feels. Removed only by K3, or by accepting the serial turn as a stated cost.

## Questions I would ask

- Q1: Is the destination per-merge wall time, or leaves landed per hour? They pick different forks (K1/K2 versus K3).
- Q2: Why did batching stop at one holder when verify-speed's destination was one run per batch and a two-way split landed in akrogon? What broke, or was it replaced by the land flow?
- Q3: What is `test:cf-workers-deploy`'s shared state that keeps it off `--parallel`, and is the 11,569-line `deploy-core.test.ts` one file by need or by growth?
- Q4: What does `test:audit-satellite-network`'s fixture step build for 70 s to support 0.13 s of tests, and how much of it is identical across runs?
- Q5: Does playback-probe's 68 s case need real elapsed time, or is it waiting on a window that a fake clock or a shorter fixture video would satisfy with the same assertion?
- Q6: Is the operator willing to reopen the two locks this map touches (fast beside core, every failure shown), or should both stay hard bounds for the forks?
- Q7: Which of the 163 invocations have never gone red at merge? Any answer is evidence for the cheaper-proof review verify-speed already took, not for dropping proofs by age alone.

## Sources

Primary and local: framework `package.json` (`framework:verify*`, `hooks:selftest`, core members), `.claude/hooks/scripts/run-verify-stages.ts` and `run-with-root-state-guard.ts`, `.claude/hooks/selftest-timings.json`, `issues/config.yaml` (setup, checks, `merge_covers`), `issues/verify-runs.jsonl`, `merge-attempts.jsonl`, `timings.jsonl`; akrogon `src/verify.ts` (fresh sparse worktree per run, receipt reuse by tree, `--known-red` base run), `src/batch.ts` (`buildStack`, one holder), `src/land.ts`, `src/turn.ts`; merge-issue skill (one turn per leaf, red endings); prior charts verify-speed, suite-reshape (`forks/lanes.md` for the keep rule and the rest-a question), test-cost, merge-flow, merge-gate, merge-green-rate, leaf-speed, capture-session.

Practitioner: Bun's own docs for `bun run --parallel/--sequential` script execution and for `bun test --parallel` and `--isolate` (bun.sh/docs/cli/run, bun.sh/docs/cli/test), which match what the logs show: `--sequential` chains whole processes, `--parallel` starts all members at once with prefixed output, and each script prints its own `Done in` wall time. That last line is the measurement this chart was missing; it was already in every merge log.

Bottom line: rest-a, a single sequential chain of 80 scripts, sets core's 205 s, and fast adds about 80 s in front of it, of which selftest is about 55 s. Rebalancing or pooling rest-a and moving selftest into core are both list edits with measured effects, worth roughly 285 s down to 150-180 s before any test itself is touched. Batching several leaves under one verify is larger still and belongs to akrogon.
