# Map B: framework-speed-wins

Window W: 2026-11-28 to 2026-12-06 (8.4 days, 94 leaves merged). One week is W × 0.83. Client-run facts come from one 12-day local-business walk transcript (session 3b1c7061 under `~/.claude/projects`, "the walk"). It also holds framework debugging, so only its batch, hook and context numbers are used.

## 1. Where the time goes

- S1 Queue for a seat. 44 of 105 leaves waited for capacity, median 126 min, 186 h in total (`issues/timings.jsonl`: `visit_start` of plan.synthesis to first `prompt`, by `wait.reason`; includes the 11.4 h pause on 12-05). The cap is `issues/config.yaml:6` `max_active: 4`.
- S2 Fix loop. check.fix 66 h, check.repair 40 h, check.review 21 h. 60% of leaves take one or more rounds (`issues/log.jsonl`, time between phase moves). The findings are real: of 127 first-round findings in 40 sampled `review-B.md`, 56% are product defects, 39% test gaps, 3% records.
- S3 Implement. 142 h in 100 visits. Seat checks ran 20.7 h and waited 24.4 h (`check_end.duration_ms`, `check_start.wait_ms`).
- S4 Land. 136 full verifies for 94 merges, 27.3 h. 54% are red on the first run, 20% stay red after the rerun, 28 leaves bounced (`issues/verify-runs.jsonl`, scope merge). Median verify rose from 6.5 min (11-24 to 11-27) to 13.5 min (12-06). The longest script is `test:emdash-conversion` at 747 s. A land holds the repo (akrogon `src/admission.ts:341`), so seat checks waited 37.3 h in W, 1.37 seat-hours per verify-hour. One verify minute costs about 4.5 h a week (113 runs × 2.37 min).
- S5 Client walk. Batch phases stop at the 5-worker cap: two clean phases ran 17 and 16 workers in 27 min each, effective fan-out 4.2 and 4.0, peak 5. Slot refill takes 4 s median. Hooks take 0.35 s per Skill call.

## 2. Candidates

**B1. Six seats (trial).**
- Change: `issues/config.yaml` `max_active: 4` to `6`.
- Saved: S1 is 155 leaf-hours a week. Half more seats should cut a third or more, about 50 leaf-hours a week (estimate).
- Quality: every gate is unchanged. A land already runs alone, so more seats cannot load the merge verify.
- Cost: the same tokens per leaf, more leaves per week.
- Size: small.
- Could break: seat checks time out under shared load, and S4 waits grow with seats. Remover: revert the line if `timeouts` in `verify-runs.jsonl` or `wait_ms` per seat rise over two days.

**B2. Batch width 5 to 10.**
- Change: `.claude/skills/_shared/constants/batch-slot-pool.json` (`session_max_claims`, group capacity), new slot skills from `make-batch-slots.sh`, `parallel_max` in `write-content` and `dev-build-astro`, `orchestrator/parallel.md`.
- Saved: a 16-worker phase drops from 27 min to about 14 (two rounds). The walk had three such phases, so 25 to 35 min per large walk. Walks per week are not recorded.
- Quality: same worker text, units, evaluator and gates.
- Cost: the same tokens, twice the peak request rate.
- Size: small.
- Could break: account rate limits, and the 5 s hook-state lock (`hook-state-core.ts:778`) with 10 writers. Remover: a paired run of bench job `parallel-pages` at 16 pages, width 5 against 10.

**B3. Verify deadline.**
- Change: `.claude/hooks/scripts/run-verify-stages.ts` ends a lane that outlives a fixed bound (45 min; the slowest run that ended on its own in W took 17.8) and exits red naming the lane.
- Saved: on 12-06 `test:satellite-network` hung for 282 min until it was killed, and seat checks waited 17.6 h that day against about 3.5 h on other days. One hang since 2026-11-01, so about 3.5 h a week on average.
- Quality: a deadline can only turn a hang red.
- Cost: none.
- Size: small.
- Could break: a slow honest run is killed. Remover: the bound is 2.5 times the slowest honest run.

**B4. Ask the operator early.**
- Change: in the three website blueprints move `deployment-intake` (`local-business-website.md:157`, questions at `:1176-1188`) to follow `project-init`, and ask there for the analytics OAuth keys.
- Saved: one mid-walk operator stop per walk. One session was 60% operator wait (`issues/chart/lean-scoreboard/slots/map-merged.md:16`). The stop's own length is not recorded.
- Quality: the same answers, given sooner. None depends on a later output.
- Cost: none.
- Size: small.
- Could break: an answer changes before the build. Remover: `deployment-prep` (`:1304-1308`) is a checkpoint where the operator approves the prepared config.

**B5. Declared overlaps.**
- Change: `seo-planning` runs `parallel-with` wireframing (`orchestrator/parallel.md:286-291` shows it, the blueprint at `:51-55` lacks it), and `analytics-config` with composition maps.
- Saved: 3.5 min and 2.3 min per walk (bench median, walk median).
- Quality: both read only IA and business records (`:901-903`, `:1155-1158`).
- Cost: none.
- Size: small.
- Could break: the lean-walk-control rebuild drops `parallel-with`. Remover: its acceptance walk keeps the field.

**B6. Smaller orchestrator context (cost).**
- Change: `orchestrator.md` starts a fresh session at stage boundaries and reads position from disk.
- Saved: no proven wall time. The walk made 4,962 Opus requests at a median 190k tokens with 47 compactions.
- Quality: position is already on disk.
- Cost: input tokens per request fall by about two thirds.
- Size: medium.
- Could break: operator steers held only in chat are lost. Remover: write them to state first. One mixed sample: measure a clean walk before building.

## 3. Forks

- FK1 Seats: (a) 6 now with the two-day guard, (b) wait for K1, (c) 6 only when ready leaves touch different folders.
- FK2 Deadline home: (a) B3 here, (b) K2 in akrogon for every repo, (c) both.
- FK3 Batch width: (a) 10 for the sonnet group, (b) both groups, (c) wait for the lean-batch-context map.
- FK4 B4 and B5 edit blueprints while lean-walk-control rebuilds: (a) now in three blueprints, (b) inside lean-website-blueprint.
- FK5 Verify time costs 4.5 h a week per minute: lane-shape's 6-minute target (a) stays a record, (b) becomes the collapse leaf's pass line.

## 4. For the akrogon door

- K1 Replace the land hold with CPU weights (land high, leaf checks low), or admit `cheap` and `setup` beside a land: 37.3 h of check waits in W, one `setup` waited 15,875 s.
- K2 A deadline on every land check, recorded as red with cause timeout.
- K3 Skip the second verify when main moved only under `issues/` or `learnings/`: 7 of 123 attempts, 1.4 h in W.

## 5. Rejected

- Review paperwork as the round driver: 3% of findings (S2).
- Changed-tests selector: deleted 2026-10-14 (37aae4944a), slower than the full gate.
- Split `test:emdash-conversion`: lane-shape is taken, emdash-trim-area and V2 are in flight.
- Early abort of a red verify: loses the full failure list, and the rerun rescues 46 of 73 first-run reds.
- Verify during review: it holds the repo and adds a verify per leaf.
- Fast contract tests into `cheap`: about 5 of 27 final reds, and lean-tests cuts that class.
- Stale-text finder script: 21 of 71 product findings are stale instruction text, but semi-signposts 3a removes the copies at the source.
- Hook latency and `inject-context` spawns: under 1 s against 5.5 min workers.
- Second build and gates per walk: pass reuse is in code, and lean-astro-lane owns once per walk.
- Async-expect sweep (LESSONS 2026-11-21): the two slow tests checked do not wrap their heavy call.
