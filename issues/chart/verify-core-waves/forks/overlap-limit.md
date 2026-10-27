# Would limiting check overlap on the host pay off

## Question

Q1: Should A measure from existing logs whether limiting how many heavy checks run at once would save ≥20% net? 1a log analysis, about 10 min; 1b stop.

### Carries

- [candidate-pick](candidate-pick.md) Findings: on a quiet host core runs about 2x faster than merge-time medians.
- Existing lock: akrogon `src/admission.ts` `withAdmission`, comment: the memory reading, 48 GiB limit, per-run reservations and 30 s start spacing "were dropped by the operator on 2026-10-14". Any limit re-adds a removed mechanism.

## Findings

A, 2026-10-26, script over every registered repo's `issues/timings.jsonl` `check_end` rows since 2026-10-14T12:00Z. Overlap = seconds of other ≥60 s checks running during a framework merge `verify`, divided by its duration.

| Overlap, since 10-21 | n | Median | Red |
|---|---|---|---|
| none (<0.25) | 107 | 255 s | 37% |
| light (0.25-1) | 45 | 308 s | 49% |
| medium (1-2) | 30 | 414 s | 60% |
| heavy (≥2) | 26 | 543 s | 92% |

- Since 10-21: 101 of 208 merge verifies overlapped. If they had run at the quiet median, 290 of 1,179 verify minutes would be saved (25%). Overlap explains about 26 of 104 red runs.
- Cost of a limit: 291 other heavy checks started during those merge verifies and would have waited about 400 min in total. That overstates the cost, because the waiting checks would also run faster. Net is roughly even.
- Since the fixture-flakes fix (2026-10-24T22:00Z): 14 runs, 6 overlapped, 9% time saving, 0 of 6 overlapping runs red. The failure link is not visible after the fix (small n).
- 55% of overlap comes from framework named checks seats run during implement and check.fix (`akrogon run-check --name ...`), 11% from check.fix full verifies, the rest from other repos.
- Confound: busy days were also pre-fix flaky days, so pre-fix red rates mix both causes.

Verdict (A): net gain is below 20% after the waiting cost, the post-fix data shows 9% and no failure link, and it re-adds an operator-removed limit. Does not meet the bar.

Throughput follow-up (A, 2026-10-26, `issues/merge-attempts.jsonl` and `issues/timings.jsonl` since 10-21): 142 merge attempts, 98 merged; framework merge lane busy 22.9 h of 66 active hours (35%); wait from entering `merge` to attempt start median 0 min, p90 41.6 min, total 39.6 h; merge attempt median 6.3 min. Merge is a bottleneck only in bursts.

Priority instead of waiting (A): akrogon `src/scope.ts` `runUnitArgv` already starts every check in its own `systemd-run --user --scope` unit, so a CPU weight per unit (merge checks high, leaf checks low) gives merges the machine under contention and makes nothing wait when the host is idle. IO weight does not apply: the NVMe scheduler is `kyber` (`/sys/block/nvme0n1/queue/scheduler`), and `io.weight` needs `bfq`. Whether the contention is CPU is unproven.

## Taken

Operator 2026-10-26: "1a". Log analysis run, result above.

Operator 2026-10-26 follow-up: "would this honestly speed up the overall process? meaning, would there be more merges per unit of time? If yes, I probably wouldn't mind changing it, if you can prove it."

Operator 2026-10-26 on the priority round (1a run the ~25 min test, 1b close): "yes, run it, I need some type of proof." Taken as 1a. Pass bar: core next to a low-weight competitor finishes within ~10% of its quiet time (222-244 s), and the competitor loses no more time than core gains.

## Findings (priority probe)

A, 2026-10-26 09:37-10:01Z, two scratch worktrees at 8d9d17959, `framework:verify:core` in each, run at the same time in sibling `systemd-run --user --scope` units under one slice. Pairs alternated: equal (both CPUWeight 100) and priority (core 100, competitor 10). Host load from other work 57-95 throughout. Every run exits 1 on the known scratch artifact (rest-c satellite-network-plan) plus scattered 5 s timeouts under load.

| Mode | Core run 1 / 2 | Core mean | Competitor run 1 / 2 | Competitor mean |
|---|---|---|---|---|
| equal | 392 / 357 s | 375 s | 391 / 353 s | 372 s |
| priority | 346 / 340 s | 343 s | 376 / 359 s | 368 s |

- Priority made core 8% faster. The competitor lost no measurable time.
- Pass bar failed: core with priority (343 s) is still 41-55% slower than quiet core (222-244 s). The slowdown comes from the rest of the host, which a weight between two checks does not touch.
- Throughput: the merge lane is busy 35% of active hours and the median wait to start a merge is 0 min, so 8% on merge check time does not raise merges per hour measurably.

Verdict (A): CPU priority is safe but gains 8%, below the bar. Not charted. Scratch worktrees and logs removed.
