# Seat A map

Written after B and C returned. A's own evidence below was gathered independently; A had read B and C before writing, so A's agreement tags on their candidates are judgments, not blind notes.

## Corrected baselines (better-than-training, queried 2026-10-25)

- Merge verify today is ~245 s, not 416 s. The 7 merge runs after the verify-revisit rebalance (2026-10-25 08:59 to 09:31 UTC, `issues/verify-runs.jsonl`) took 240 to 246 s. The 416 s average mixes pre-rebalance history. `issues/closed/verify-revisit/verify-lanes-rebalance/implementation/report.md:36` records core 214.9 s with balanced lanes (rest-a 175, rest-b 198, rest-c 211, rest-d 215 s).
- Merges run one at a time: those 7 runs sat back to back, ~4 min each. Merge verify wall is queue throughput.
- Merge bounces: `issues/log.jsonl` has 867 exits from `merge`: 641 merged, 212 to `check.fix`, 14 failed. Each bounce cost a median 18.6 min (p90 95 min) until the leaf re-entered merge; 147.6 h of leaf time in total. On 2026-10-24, 15 of 30 merge exits bounced.
- `merge-attempts.jsonl`: 184 of 495 attempts red (37%).
- Leaf `cheap`: median ~30-36 s, runs a median 4 times per leaf (p90 10).

## A1. Merge bounces: already fixed, dropped as a candidate

Red-merge scan of the 25 most recent red merge verifies (kept logs in closed evidence archives, 2026-10-24 15:44 to 2026-10-25 09:04): cheap passed in all 25, core failed in all 25, and `hooks:selftest` failed in 22, with the same tests recurring across unrelated leaves (second prepareRun scratch root, phase-capture, effort receipts, recorded skill source replay). Those are exactly the tests `issues/closed/verify-revisit/fixture-flakes/brief.md` rewrote; it merged 2026-10-24T20:04Z. `issues/merge-attempts.jsonl` since 2026-10-24T22:00Z: 11 attempts, 0 red (35 attempts and 15 red from 12:00 that day). The bounce waste was real (212 bounces, 147.6 h) but its main cause is already removed. Sample is small: worth a watch line, not a leaf.

## A on B's O1 (cheap two-lane overlap)

Agree it is real and small. Its weight is low: cheap is ~3% of all check hours. Its value is agent wait time: each leaf waits on cheap ~4 times. Measured gain on the affected batch is solid; the whole-cheap 24.7% is a projection.

## A on C's C1 (per-suite `--parallel` plus re-deal)

Agree on the mechanism: verify-revisit re-dealt lanes but never added `bun test --parallel` inside the heavy single suites. The gain must be re-based on 215 s core, not 416 s. Because merges are serialized, a cut to core wall is a direct queue-throughput gain. Risk: verify-revisit's own selftest shard was slower in a whole run (`ab5a3874f`: 295 s vs 284 s), so per-suite isolated speedups do not prove whole-run gains under contention. The leaf needs C's keep-rule on whole runs.

## A on C's C2

Agree with C: under 20% alone, fold into C1 or drop.

## Forks

- What counts as the 20%: per-leaf agent wait, merge queue throughput, or total leaf lifetime?
- One leaf or several independent leaves in one chart.
