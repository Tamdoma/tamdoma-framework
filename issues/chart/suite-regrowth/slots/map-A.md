# Map: suite-regrowth, slot A

Written 2026-11-21 before reading any other slot's map.

## Evidence

E1. Per-script `Done in` times parsed from green merge verify logs (live in `issues/open/**/implementation/check-verify-*.log`, packed ones read from `issues/closed/<top>/evidence.tar.zst`), 3 runs per day, 10-28 to 11-21. Seconds:

```text
day    wall  rest-a rest-b rest-c rest-d factory audit-sat emdash-kit sat-net cf-workers
11-02   4.4    207    215    200    245     95      99      150      174     137
11-06   4.7    224    247    249    264    104     108      162      188     149
11-08   6.0    311    337    318    328    173     136      234      250     208   (all up ~30%, back down 11-11)
11-11   5.2    237    277    293    281    125     113      177      205     158
11-12   9.3    255    533    323    303    346     143      189      316     160   (factory +210)
11-13   9.6    271    554    350    320    373     369      204      323     177   (audit-sat +210)
11-14  10.4    270    598    364    314    405     363      191      311     283   (cf-workers +120)
11-19  11.5    359    669    416    326    465     366      181      322     275
11-20  13.0    518    756    460    352    539     408      349      349     316   (emdash-kit +130)
11-21  12.9    481    750    445    379    539     378      309      326     279
```

`framework:verify` = `cheap` then `core`; `core` runs 17 lanes in parallel (package.json `framework:verify:core`), so the wall time is the slowest lane. rest-a..rest-d run their scripts one after another. Script counts per lane barely moved (rest-b 40 to 42, rest-c 40 to 41, rest-d 41 to 42), so growth sits inside scripts, not in new lanes.

E2. Critical path today is rest-b (~750 s), and inside it `test:factory-update` (~535 s, was ~100 s). Next lanes: rest-a ~480 (emdash-kit ~310), rest-c ~445, rest-d ~380, test:audit-satellite-network ~380, test:satellite-network ~330, test:cf-workers-deploy ~280.

E3. factory-update step on 11-12 matches `25b9ba5ad3` (runInstall now `rm -rf node_modules` then `bun install --frozen-lockfile` with scripts, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` runInstall) and `9646c4ba88` (wrangler 4.54.0 pinned in root devDependencies, `project-wrangler.fixtures.ts`), plus 5 new fixture files 55 to 60 (install*, bun-pin-drop). Fixture framework package.json is empty (`fixture-harness.ts` EMPTY_PACKAGE_JSON), so which fixture pays the time is not proven. Low confidence on the per-file split: run-fixtures.ts runs all 61 files in one process in sequence and prints no per-file time.

E4. audit-satellite-network step on 11-13 matches the capture-settle and label-lines commits 11-12 19:38 to 11-13 00:36 (`524927140a` settle finite animations and fonts before each capture read; `bea2f08ebd` runtime leak checks). cf-workers-deploy step on 11-14 matches `6d27ccc25c` (form-delivery check inside join prep). emdash-kit step on 11-20 matches 11-19 dev-build-astro launcher fixes (`381a2bfbda` start EmDash dev child without Astro's 30 s cap, `c89c9c2dc5` slow-start and deadline cases). Each is a date match, not a measured attribution.

E5. The 11-08 rise hit every lane ~30% at once and went away by 11-11, so it reads as host load, not test growth. Load is a confounder for every single-run number.

E6. akrogon's slow alarm compares a run to the median of the last 20 eligible runs (`/home/ivan/Work/infra/akrogon/src/verify.ts`); the 11-21 17:27 merge run recorded `slow: {ms: 826918, normal_ms: 811544}`. The baseline follows the growth, so a step of +3.5 min per day never fires twice and gradual growth never fires. Nothing in framework holds a time budget per script.

## Forks

F1. Fix list vs budget guard. O1 repair the four step changes only (factory-update, audit-satellite-network, cf-workers-deploy, emdash-kit). O2 repair them and add a guard that stops regrowth (a per-script or per-lane time budget). O3 rebalance lanes only. Removing the four steps returns rest-b to ~330 s and the next lane is ~450 (rest-c) unless rest-c and rest-a also drop, so O1 alone reaches ~7 min, not 5. Without a guard the same thing happens again in three weeks (it already happened once after suite-reshape, 10-19).

F2. What counts as the guard. A fixed wall-second cap is refused by the shapes audit (guessed cap). A guard that compares against a baseline measured on the same host and fails the leaf that grows a script by a named factor needs the per-script times, which the logs already carry. Owner question: framework test (reads the run log) or akrogon (reads its own verify records, applies to every repo). Akrogon owns the run log and `slow`; that is the merge-lanes chart's surface, so this chart may only name it.

F3. factory-update shape. O1 run fixture files in parallel subprocesses (run-fixtures.ts already isolates temp space per run). O2 make each fixture's install cheap (no real `bun install` when the consumer lock is empty, or one shared install). O3 split factory-update across lanes. Needs a per-file timing first: one measured run of run-fixtures.ts with per-file times is the cheapest probe.

F4. Lane balance. Sequential lanes rest-b/c/d hold ~40 scripts each; core lanes run in parallel. `TAMDOMA_VERIFY_JOBS` in run-verify-stages.ts already expands lanes to per-lane children under a limit. More parallel lanes cut wall time but raise PC load (signpost hard limit). Does merge verify set TAMDOMA_VERIFY_JOBS today?

F5. Red runs. ~1/3 to 1/2 of merge runs exit 1 (INTAKE agent findings). `akrogon flaky` lists 19 framework tests. Some of these are this chart's (framework tests that flake), the line policy is merge-lanes'. Fork: bring the top flaky tests into this chart as leaves, or leave them to existing verify-flakes charts.

## Pitfalls

P1. Speeding a test by cutting what it proves. Every check still runs (Scope). A leaf must keep each fixture's assertions; deletion only under standing-design's duplicate rule.
P2. Parallel fixtures sharing global state (TMPDIR, git config, ports). run-fixtures.ts exports one TMPDIR per process; parallel children each need their own.
P3. Measuring on a loaded PC. Before/after times must come from the same host with the merge line's load recorded, or from several runs.
P4. The guard itself becoming a flaky red under host load (E5). A time guard that fails merges on a slow day adds reds, against signpost 1a.

## Proposed leaves (draft)

L1 factory-update back near 100 s. L2 audit-satellite-network back near 140 s. L3 cf-workers-deploy and emdash-kit steps. L4 regrowth guard (or recorded only, if owned by merge-lanes). Independent, parallel.
