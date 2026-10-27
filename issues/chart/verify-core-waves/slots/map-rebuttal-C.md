# Rebuttal C (disagreement only)

Codes below are the merged map's. My staging, deploy-split, and flake items are its I2, I3, I4.

## Points

1. I2 as merged changes behavior, against the brief's bar. `run-verify-stages.ts` stops at the first failed stage and reports later stages `not_run` (its `reportSkipped` path, read 2026-10-26). Today's `--no-exit-on-error` reports every member in one red run. Staging core through that wrapper unmodified hides later failures on red runs and costs extra diagnosis rounds. The candidate survives only with an aggregating wrapper that runs all stages, so it is package.json plus a small script change, not package.json only. Tier: better-than-training (code).

2. I1's gain is counted in bytes, not seconds. No timing shows `buildScratch`'s share of the 38.0 s driver file. Measured today (2026-10-26, hot page cache): copying all of `.claude/hooks` (163 MB, 7,243 files) took 0.19 s, and a full `.claude` copy about 1 s. RUNS in `run-effort-guard-live.ts` has 4 cases per invocation. At hot-cache rates, 12 copies explain only a few seconds, not 20-40% of 50.8 s across the two files. Cold cache inside a fresh verify worktree could be slower, but nobody has measured that number. Tier: better-than-training (measured copy, code) for the hot-cache bound; B's 20-40% is an unmeasured estimate. I1 needs one timed buildScratch share before it outranks I2/I3.

3. A's possible link (I1 and I2 share a disk bottleneck) is weak on this host. The driver and capture tests put scratch under a private TMPDIR (`driver-failure-mode.test.ts` header, read 2026-10-26), and /tmp here is tmpfs (`df -T /tmp`, 2026-10-26). Copy destinations are RAM. I1 therefore does not explain the in-core inflation behind I2, and the two gains should not be treated as one pool or sequenced as substitutes. Tier: better-than-training (measured, code).

4. I5 is mis-sized as a candidate. The saving is 25 ms per fresh registry lookup. Skill calls run to tens per leaf, so the pool is under 1 s per leaf, the same below-the-bar class as hook latency in the shared baseline. Measured today: 0 of 99 SKILL.md files sit under another skill's directory, so the dropped case is unused now, but the failure mode after the change is a silently missing registry entry for the first future nested skill. Tier: better-than-training (measured file walk, 2026-10-26).

5. I6 should be dropped, not carried as a candidate. 5-7 ms is 25-35% only of a 17-23 ms hook process (my measurement, 2026-10-26); as a share of a leaf it is under 1%, which the shared baseline already states. Two seats judging it below the bar settles it. Tier: better-than-training (measured).

## A's 2026-10-24T22:00 split and my ranking

Yes, it changes my ranking. I re-ran the split today: after it, 15 merge verifies, 2 red, 2 mixed trees, median 246 s; 13 of 13 merge attempts merged (`issues/verify-runs.jsonl`, `issues/merge-attempts.jsonl`, checked 2026-10-26). The error pool I4 was sized on is mostly pre-fix, so I4 drops out of my top 3 until about 50 post-fix runs exist to size what remains.

The split does not change I2's speed case. The 2-3x member inflation came from green-run member medians and the io-pressure split, not from the red rate, and post-fix verify still medians 246 s. It only removes I2's secondary "fewer load reds" claim, which I now drop.

## Top 3 after the merge

1. I2 stage core, with the aggregating-wrapper correction in point 1 and the A/B gate.
2. I3 split deploy-core.test.ts.
3. I1 drop hooks/tests from effort-guard copies, sized as a few seconds per selftest run at hot-cache rates unless a cold-cache timing proves more. It enters the top 3 because I4 falls out, not at B's stated size.
