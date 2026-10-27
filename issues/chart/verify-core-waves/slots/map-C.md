# Map C: framework speed, cost, error bottlenecks

Seat C, blind. Measured 2026-10-26 on this host unless a source date is given. Windows: "≥10-19" means rows from 2026-10-19 to 2026-10-25 in the named file.

## Baseline picture

- Merge verify is the time pool. `issues/verify-runs.jsonl` ≥10-19: 249 merge-scope runs for 122 leaves (2.0 per leaf), 1526 min total, median 309 s. 120 of 249 failed (48%). Failing runs hold 848 min (56%) of merge verify time. First merge verify per leaf passes only 59 of 122 times (48%).
- Load sensitivity is visible by day: 2026-10-24 merge verify median 478 s, 68% fail (n=66); 2026-10-25 median 246 s, 18% fail (n=11). Same config, different host load.
- Leaf cheap is small: median 30 s, 2.7 runs per leaf ≥10-19 (`issues/timings.jsonl`). Prior chart already made it parallel.
- Fix rounds: merged leaves ≥10-19 average 1.21 fix rounds (`issues/log.jsonl`). 51 of 167 merge entries bounced merge→check.fix.

## Candidates

### I1: Stage `framework:verify:core` instead of running all 13 members at once

Change: split core's one `bun run --parallel` list into 2 to 3 sequential stages (each stage still parallel inside), using the existing `run-verify-stages.ts` wrapper that `framework:verify` already uses for cheap→core. Same members, same failures reported. Files: `package.json` only.

Baseline: member medians measured inside core run 2 to 3 times their solo medians. In-core medians from `issues/closed/verify-revisit/verify-lanes-rebalance/implementation/medians.txt` (6 merge logs, 2026-10-24): test:cf-workers-deploy 193.5 s, test:render-satellite 176.2 s, test:audit-satellite-network 129.2 s, test:factory-update 67.0 s, hooks:selftest 146.8 s. Solo medians from named checks in `issues/timings.jsonl` (various dates and load, so rough): cf-workers-deploy 89 s (n=2), render-satellite 58 s (n=4), factory-update 21 s (n=3). The same report's solo full run shows unsharded hooks:selftest at 106.2 s against its 146.8 s in-core median. Sum of all core member medians is about 1900 s of work finishing in a 215 s wall on a 32-core host, which means the limit is a shared resource, not core count. Supporting load evidence: merge attempts with high io pressure (`issues/merge-attempts.jsonl` ≥10-19, split at median) run median 508 s and go red 39%, against 287 s and 24% for low io pressure. Seven check starts on 2026-10-24 waited 7 to 17 min for admission (`issues/timings.jsonl` wait_ms), the same day merge verify failed 68%.

Expected gain: estimate, 20 to 40% of core wall (core is about 215 s of the 245 s solo verify), plus fewer load timeouts. Share: every merge verify, about 250 runs a week at current rate. This is not the rejected re-deal (that balanced lanes but kept everything concurrent) and not rejected in-suite parallel (that added more concurrency).

Risk: if the shared limit is not concurrency, staging makes verify slower. Removal: gate the leaf on a same-host A/B, median of 3 idle full verifies before and after, keep only if after ≤ 80% of before with identical member sets and failure lists. Revert is one line.

Tier: better-than-training (measured medians and pressure data; solo samples are small and from mixed load, so the gain is an estimate until the A/B runs).

### I2: Split `deploy-core.test.ts` so `test:cf-workers-deploy` can run in parallel

Change: split the 12,045-line, 350-test file into per-describe files (14 describes today) over a shared fixture module, and add `--parallel=4` to the script, matching `test:render-satellite`. Files: `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, `package.json`.

Baseline: the suite is core's largest single member at 193.5 s in-core median and about 89 s solo (source as I1). Bun parallel splits by file, and one file holds 79% of the suite's lines, so today parallel can shave only the small files. The other 10 test files total about 3,200 lines.

Expected gain: estimate, 40 to 60% of this suite solo (89 s toward 35 to 50 s), and it stops being a core pole next to the 215 s lanes. Share: one suite, but it runs in every merge verify and in every cf-workers leaf's local checks.

Risk: the file stubs `Bun.spawn` globally and captures the real spawn at module load (lesson 2026-09-18 in `learnings/LESSONS.md`), so a careless split can leak stubs across files. Removal: keep stubs and helpers in the shared module, gate on identical test count (350) and names before and after, run the suite solo and inside full verify. Mechanical move, no test logic changes.

Tier: better-than-training (file sizes and medians measured; post-split time is an estimate).

### I3: Fix the Oct 24 flake cluster in the capture and scratch-root selftests

Change: diagnose first, then fix by cause in `.claude/hooks/tests/capture-failure-mode.test.ts` and `.claude/hooks/tests/phase-capture.test.ts`, the files holding the top current flaky names. No change if the cause turns out to be pure host load (then I1 is the fix).

Baseline: `akrogon flaky` on 2026-10-26 tops out at "(unnamed)" ×12 and ×6, "a failing second prepareRun still removes the first scratch root" ×7 (in capture-failure-mode.test.ts), "runParity is importable…" ×6, "phase-capture captureStage" ×5, all stamped 2026-10-24. Independent proof of nondeterminism: ≥10-19, 31 merge-verify tree groups (70 runs) contain both a pass and a fail on the identical tree (`issues/verify-runs.jsonl`). Red merge attempts ≥10-23 average 25 min against 7 min for merged ones (`issues/merge-attempts.jsonl`), so each avoided flake red saves roughly 15 to 20 min plus a check.fix round.

Expected gain: error rate, not raw speed. Failing runs are 56% of merge verify minutes; if this cluster is even a third of the reds, cutting it saves about 15 to 20% of verify minutes and a similar share of merge bounces. Estimate, because per-run failure logs are deleted when leaves close, so the cluster's share of all reds cannot be counted exactly from what remains.

Risk: fixing tests to pass under load can hide a real cleanup race in the driver. Removal: reproduce under parallel load first, keep a red/green pair for any changed assertion, change test isolation only (unique scratch roots), not what is asserted.

Tier: better-than-training for the counts; model-knowledge for the isolation cause until reproduced. New evidence since the leaf-speed flaky leaf (those units were Oct 13 era, these are Oct 24).

## Rejected

- R1 Same-tree verify reuse, refined count: only 17 runs ≥10-19 came after an earlier pass on the same tree and scope, 100 min of 1699 min total verify (6% upper bound). Confirms the prior rejection, below the bar.
- R2 Skipping worktree setup: `setup` median 2.2 s (n=1222, `issues/timings.jsonl`), about 7% of cheap. No.
- R3 Hook latency: measured today, empty-object stdin, 17 to 23 ms per hook process including Bun startup (pretool-read, posttool-read, bash-lease, index, pretool-skill). Against seconds of model time per tool call this is under 1% of a leaf. No.
- R4 Duplicate verify members: expanding `package.json` gives 177 unique scripts under framework:verify, zero duplicates, cheap ∩ core empty. Nothing to remove.
- R5 Fail-fast between verify stages: already done in `.claude/hooks/scripts/run-verify-stages.ts` (a failed stage skips the rest).
- R6 Typecheck speed: measured today, hooks:typecheck 3 s, skills:typecheck 3 s, state-fixtures 1 s. No pool.
- R7 Splitting hooks:selftest pole files: top 3 files are 91 s of the 383 s timings sum (`.claude/hooks/selftest-timings.json`), but with `--parallel=8` the wall floor is sum/8 ≈ 48 s, above the 38 s largest file, so splitting alone gains about nothing. The gap between the 48 s floor and the 106 s solo run in the rebalance report is unexplained; it needs a probe, not a blind split. I1's A/B will show how much is load.
- R8 Reviving test:changed as the leaf gate: when last used (2026-10-12 to 14) its median was 971 s (n=95), slower than full verify. The breadth leaf in the leaf-speed chart owns any redesign.
- R9 Token cost cuts: the only ledger is `issues/token-ledger.yaml`, last updated Aug 24. Per-chart USAGE files show average context per call of 110k to 123k tokens (check-speedups chart), but there is no current per-phase cost source to size a 20% cut against. See Q1.
- R10 Full-verify reruns during red diagnosis: real pool (timings ≥10-19 show about 180 min of ad-hoc named verify reruns on top of 303 canonical verify runs, and 46 verify runs in check.fix), but the instruction that drives seat behavior lives in the akrogon merge-issue skill outside this repo. Not chartable here unless Q2 says otherwise.

## Questions

- Q1: Is there a current per-phase token or dollar source beyond the Aug ledger and per-chart USAGE files? Without one, cost candidates cannot be sized.
- Q2: Does this chart's route cover editing akrogon-side skills (merge-issue), or framework repo files only? R10 depends on it.
- Q3: For I1, is "median of 3 idle-host full verifies, keep only at ≤80%" an acceptable gate? It costs about 25 min of host time inside the leaf.

## Top 3

1. I1 (staged core): biggest measured pool, one-file change, self-gating A/B, also attacks the load flakes behind the 48% merge verify fail rate.
2. I2 (deploy-core split): clear mechanical win on the largest single suite, independent of I1's outcome.
3. I3 (flake cluster): largest error-rate pool, but diagnose-first and partly dependent on what I1 shows about load.
