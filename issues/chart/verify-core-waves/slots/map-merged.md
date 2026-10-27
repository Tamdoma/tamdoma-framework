# Merged map (A, B, C)

Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the seats whose own file states the point.

## Shared baseline

- Tests are not the only wall cost any more. Leaf `cheap` is ~27 s and already parallel. Merge `verify` median ~309-339 s (A,C).
- Per-tool hook latency is 17-39 ms per process, under 1% of a model turn (A,C). B's I6 below is the only hook item.
- Token or dollar cost cannot be sized: `issues/token-ledger.yaml` stops 2026-08-24 (B,C).
- Worktree setup ~2.2 s median, not a pool (B,C). Same-tree verify reuse ≤6% (C), already rejected.
- Fix rounds: merged leaves average 1.21 check.fix visits (A,C). Removing review rounds changes the process (B).

## Disagreement on the error pool

- C: since 10-19, 120 of 249 merge verifies failed (48%), failing runs hold 56% of verify minutes, 30 identical trees both passed and failed. Red merge attempts average 25 min against 7 min merged.
- A (checked after C): split at the fixture-flakes fix 2026-10-24T22:00, before = 236 runs, 118 red, 30 mixed trees; after = 15 runs, 2 red, 2 mixed trees. All 13 merge attempts after the fix merged (A,B). So the large red pool is mostly gone, while a ~13% same-tree flake rate may remain (n=15, small). Logs for those 2 reds are deleted.

## Candidates

- **I1 (B) drop `.claude/hooks/tests` from effort-guard smoke copies.** `run-effort-guard-live.ts` `buildScratch` cpSyncs all of `.claude` (298 MB) and `integrations` per case. The tests subtree is 148.6 MB, 52% of bytes, 41% of files. 12 consumers per selftest run means ~1.8 GB and ~85k file copies removed per run. The affected files `driver-failure-mode.test.ts` 38.0 s (slowest selftest file) and `effort-guard-export.test.ts` 12.8 s. Gain estimate 20-40% of those two files. Risk: a consumer needs a test file. A verified the copy at line 133.
- **I2 (C) stage `framework:verify:core`.** Split the 14-member parallel list into 2-3 sequential parallel stages using the existing `run-verify-stages.ts`. Evidence: in-core member medians are 2-3x solo (cf-workers-deploy 193.5 vs ~89 s), ~1900 s of work in a ~215 s wall on 32 cores, high io pressure attempts run 508 s and 39% red vs 287 s and 24%. Gain estimate 20-40% of core wall plus fewer load reds. Risk: may be slower if the limit is not concurrency. Gate: same-host A/B median of 3, keep only at ≤80%.
- **I3 (C) split `deploy-core.test.ts`** (12,045 lines, 79% of the suite) into per-describe files with `--parallel=4`. Gain estimate 40-60% of `test:cf-workers-deploy`. Risk: global `Bun.spawn` stub leaking across files. Gate: identical 350 test names.
- **I4 (C) fix the 2026-10-24 flake cluster** in `capture-failure-mode.test.ts` and `phase-capture.test.ts` (top `akrogon flaky` entries ×7, ×5). Diagnose first. Gain is error rate, sized only on pre-fix data.
- **I5 (B) stop skill discovery below a found SKILL.md** in `skill-registry.ts`. Fresh lookup 81 -> 56 ms (31%), same 94-skill registry. Drops support for a skill nested inside a skill (unused today). Needs B's Q1.
- **I6 (B) move `isSlotSkillName` into `skill-registry.ts`** so lease-only hooks skip the state-tracking import. 5-7 ms per Read post-hook and Bash pre-hook. A and C judge hook latency below the bar.

## Possible link (A)

I1 and I2 may address the same shared resource. I1 removes ~1.8 GB of disk copy from hooks:selftest, which runs inside core beside everything else. C's io-pressure split points at disk, not CPU.

## Open questions

- Q1 (B): is a skill nested inside another skill supported? Decides I5.
- Q2 (C): does scope include akrogon-side skills (merge-issue rerun behavior)? Decides C's R10.
- Q3 (C): is a 3-run idle-host A/B (~25 min) acceptable inside a leaf as I2's gate?
