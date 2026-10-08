# Territory map · verify-speed · slot C

Read-only pass, 2026-10-08 08:50-09:10 CEST. Machine was running a live solo merge (lens-review-hub-publish) during the whole pass, so no suite was timed here. Durations come from `/tmp/dsc-framework-verify-4.log` (the only log present; `-3` and `-base` are gone). Bun 1.4.2, 32 cores, 123 GB RAM, load 4.8.

## 0. Summary

The suite is 138 scripts run strictly one after another (9 in `framework:verify:fast`, 129 in `framework:verify:core`, no overlap). Log 4 sums 151 `Done in` lines to 1,955 s of core plus about 180 s of fast. Four browser suites are 1,484 s of that (76%). Every one of them already launches Chrome on an ephemeral debugging port with a `mkdtemp` profile, every test server binds port 0, and every e2e writes under `mkdtemp` or a script-specific `.temp/<name>` folder. I found no shared port, no shared temp path and no `.spec` write that would stop these scripts from running at the same time. Bun 1.4.2 ships `bun run --parallel --no-exit-on-error` (probed: labelled lines, exit code of the first failure, every script still runs) and `bun test --parallel=<N> --timings`. The whole-suite wall time is therefore bounded by the longest single script (render-satellite, 516 s) rather than by the sum, with no new runner and no loss of merge proof.

Two things the intake got wrong or missed:
- Port 4377 is a string inside a config-rendering unit test (`local-dev.test.ts:4,23`), not a bound port. The Playwright e2e picks a free port (`e2e.spec.ts:69-81`).
- akrogon has batched merges since 2026-10-06 (`src/batch.ts`, commit d4bbbbf). Of 14 leaves in or past `merge`, 6 are `solo: true`. The live merge's review-B shows why: `checksums.json` conflicts on rebase dissolve the stack. So today each queued leaf still pays its own verify. That multiplier is outside #199's text but decides how fast the 7 clear.

## 1. Material forks

### F1. Where the concurrency lives

- O1a. Lane aliases in package.json: split `framework:verify:core` into N lane aliases, each `bun run --sequential --no-exit-on-error ...`, and make core `bun run --parallel --no-exit-on-error lane-1 ... lane-N`. `framework:verify` keeps the guard and `--sequential fast core`.
- O1b. A TypeScript runner with a worker pool that reads the script list and a concurrency cap.
- O1c. Only inside suites: `bun test --parallel` for folder scripts, concurrent cases in `review-variants.mjs --self-test`.
- O1d. Flat `bun run --parallel` over all 129 scripts.

What each invites: O1a keeps the alias traversal that contracts-verify (`contracts-verify.ts:778-784`, tokens starting `--` skipped) and `test:changed` (`run-test-changed.ts:34-42`, `--parallel` passes `isCompositionAlias`) already walk, so no consumer changes. Lane membership drifts as scripts are added, which the existing unowned-leaf refusal in `test:changed` does not catch for lanes; the alias test (`verify-aliases.test.ts`) would need one assertion that every core leaf sits in exactly one lane. O1b adds a runner, a second place to list scripts, and a new way to hide a failure. O1c alone leaves 129 sequential steps. O1d has no cap (`bun run --help` lists none, and the docs say nothing), so 129 processes, about 30 Chromes and three `astro build`s start at once.

Pick: O1a plus O1c. Lanes are the concurrency cap, bins are chosen by measured time (log 4) so the slowest four sit in four lanes of their own, and the 125 short scripts fill the rest. Reason: zero new moving parts, the output stays labelled per script, `--no-exit-on-error` still shows every failure (reporting-main-run 1a holds), and the guard wrapper is unchanged.

### F2. The four browser suites (1,484 s)

- O2a. Leave them, rely on F1 lanes. Wall time becomes 516 s (render-satellite) plus fast.
- O2b. Parallelise inside each: render-satellite as `bun test --parallel` so `site-nav e2e` (368 s) and `chrome-copy e2e` (118 s) overlap; `review-variants --self-test` spawns its 16 children concurrently instead of in a `for` loop (`review-variants.mjs:301-320`, each child is already an independent process with its own Chrome and own `outDir`); profile the two 60 s `join prep` tests in `deploy-core.test.ts:6269,6386` whose per-width `networkidle` waits carry 30 s timeouts (`unchanged-output.ts:627-630`).
- O2c. Shrink fixtures (site-nav back to fewer sites, fewer variant cases).

What each invites: O2a leaves a 6 min floor that only grows. O2b is three local changes with no gate semantics change; `bun test --parallel` implies `--isolate`, which is already the authoritative mode (LESSONS line 85). O2c removes proof the leaves added on purpose (site-nav went to 10 sites for a reason) and reopens settled leaves.

Pick: O2b, inside the lanes from F1. Site-nav then bounds the run at about 370 s, and variant-review drops from 502 s to roughly its slowest case plus launch.

### F3. Duplicate check runs at merge (akrogon prose)

The live merge runs, in order: parity, contracts, `test` (parity+contracts), `test_changed` (parity+contracts), selftest, then `framework:verify` which runs all of them again (`issues/config.yaml:7-14`, akrogon `merge-issue/SKILL.md:41,51`). Cost: selftest twice (163 s each), parity and contracts five times (about 8 s each).

- O3a. Leave it. About 3 min per merge, 8% today, 25% after F1 and F2.
- O3b. akrogon merge-issue prose: at merge, run `merge_checks` only, because every `checks` command is reachable from the merge check alias. Guard it with a framework assertion (alias test) that each `checks` command string is a script reachable from `framework:verify`.
- O3c. framework config: drop `selftest` and `test` from `checks` (they are duplicates of `test`/`parity`+`contracts` already).

What each invites: O3b changes an akrogon rule that every registered repo shares; a repo whose `merge_checks` do not subsume `checks` would lose proof. O3c touches a config lock (gate-composition 1a names selftest in the baseline) and is an operator step on main.

Pick: O3a now. Not worth a cross-repo rule while F1 and F2 give 5x. Put to the operator as Q3.

### F4. Batch dissolution (the queue multiplier)

- O4a. Out of scope here, name it in the handoff for its own chart.
- O4b. Include a leaf: make the `checksums.json` regeneration part of the stack build so a batch does not dissolve on it.

Pick: O4a, but say it plainly: with batching working, 7 queued leaves would run one or two verifies, not seven. This is bigger than any speedup inside verify. akrogon's `buildStack` (`src/batch.ts:50-67`) drops a member to solo on any rebase conflict, and the manifest conflicts on every pair of leaves that touch hooks.

### F5. Growth guard

- O5a. None (today). Suite went 899 s to 1,955 s in six days.
- O5b. A timing report at the end of every verify (`bun test --timings` files per folder suite, plus the `Done in` ranking) so the slowest ten are visible in review-B.
- O5c. A numeric budget that fails verify.

Pick: O5b. gate-composition Carries forbid a time or size gate that skips proof; a budget that fails the run does not skip proof, but it is one more gate agents will bounce on. A visible ranking is enough for the operator to charge new suites to their leaf.

### F6. Not reopened

- Full verify at every merge (gate-composition 2c) stands. Every script still runs, the lanes change only the order.
- `test:changed` as a merge-time selector (2a) stays foreclosed. Its folder map selected everything in 59 of 60 commits, and Hammant's caveats (below) say an import graph buys little when shared code changes often, which is this repo.
- No nightly run (reporting-main-run 2a).
- The nested selftest stall belongs to bun-spawnsync-stall. `bun test --parallel` for hooks:selftest is tempting (149 files, 60 spawn subprocesses) but changes the process model that stall lives in. Leave hooks:selftest alone until that chart lands.

## 2. Practitioner questions and sources

Q-P1. Is the suite CPU-bound or wall-bound? Wall-bound: 1,955 s of sequential work on a machine at load 4.8 of 32.
Q-P2. What is the critical path once parallel? The longest script, 516 s, then 370 s after F2.
Q-P3. What shares state between scripts? Audited below; nothing found.
Q-P4. How do you keep every failure visible when things overlap? Bun prefixes each line with the script name and `--no-exit-on-error` keeps the first non-zero code (probed).
Q-P5. How do you stop the suite growing back? Timing report (F5).

Sources:
- Primary docs · Bun `bun run` CLI · https://bun.com/docs/cli/run · read 2026-10-08 · `--parallel` "Run multiple scripts ... concurrently with prefixed output", `--no-exit-on-error` continues other scripts. No concurrency cap documented. Probed locally: `bun run --parallel --no-exit-on-error a b c` with b failing exited 3 after 2.0 s and printed all three scripts' lines; the same under `--sequential` took 5.0 s.
- Primary docs · Bun `bun test` CLI · https://bun.com/docs/cli/test · read 2026-10-08 · `--parallel`: "One worker per core, files handed out one at a time", implies `--isolate`; `--timings`/`--update-timings` schedule longest files first; `--randomize` to find order-dependent tests.
- Primary docs · Playwright "Parallelism" · https://playwright.dev/docs/test-parallel · read 2026-10-08 · each worker "starts its own browser"; for resources that do not allow concurrent access use named locks; prefer unique identifiers per test. The repo's three Playwright configs already pin `workers: 1` and bind port 0.
- Practitioner · Martin Fowler, "Continuous Integration" (2024 revision) · https://martinfowler.com/articles/continuousIntegration.html · read 2026-10-08 · "the XP guideline of a ten minute build is perfectly within reason"; parallel fleets "can get very rapid build times" when tests are independent. The ten minute figure is the target this map reaches (about 6 min after F1, under 10 with fast).
- Practitioner · Paul Hammant, "The Rise of Test Impact Analysis", 2017-08-22 · https://martinfowler.com/articles/rise-test-impact-analysis.html · read 2026-10-08 · savings vanish when "a frequently-changed method is tested by most tests"; maps go stale; resource files are not detected. Supports leaving 2a foreclosed.
- Carried from gate-composition: Hoare (not-rocket-science), Google SWE ch. 23. Not re-read.
- Searched and found nothing stronger: a Bun source or issue stating a `--parallel` concurrency limit (none in `bun run --help` or the docs page).

## 3. Measured facts

Durations (log 4, `Done in` per script, seconds):

| Script | s | Inside |
|---|---|---|
| test:render-satellite | 516 | site-nav e2e 368, chrome-copy e2e 118, 15 files sequential |
| test:variant-review | 502 | 16 cases, each a child process with its own Chrome, sequential `for` (`review-variants.mjs:301`) |
| test:cf-workers-deploy | 330 | two `join prep` tests 62 s and 60 s (`deploy-core.test.ts:6269,6386`), 346 tests in 3 files |
| hooks:selftest | 163 | 149 files `--isolate`, 60 spawn subprocesses; killed with 143 in log 4 |
| test:audit-satellite-network | 135 | sequential `captureSite(root, null)` per site (`run-fixtures.ts:1570,1862`) |
| next 15 scripts | 10-50 each | variant-parity 50 (Chrome), e2e:emdash-kit 45, offer-tracking 37 (Chrome), lens-connector 34 |
| remaining ~115 | <10 each | |

Concurrency blockers audited:
- Ports: every server in test code binds 0: `mpa-navigation/run.js:190`, `lead-trigger/run.js:173`, `emdash-kit/e2e.spec.ts:69-81`, `review-variants.mjs` `serveStatic`. Chrome: `page-measure.mjs:292-293` `--remote-debugging-port=0` with a `mkdtemp` profile; `site-nav-e2e-run.ts:615-640` Playwright chromium launch, no port. The 4321 hits are Astro dev-server config in fixtures that only run `astro build`/`astro check`. 4377 is a string assertion (`local-dev.test.ts:4,23`).
- Temp paths: e2e roots are `mkdtempSync(tmpdir())` (`site-nav-e2e-run.ts:52`, `chrome-copy-e2e.test.ts:28`, `operator-photos-e2e.test.ts:113`, `photo-gate.test.ts:51`). `.temp/` users write script-specific folders (`.temp/homepage-variant-process/rendered-variant-review` for variant-review, `.temp/homepage-variant-process/variant-code-carry/` for variant-parity, `.temp/renderer-old-pin` and `-removed-module` for renderer-expectations, `.temp/test-audit-satellite-network` and `-integration`). No two core scripts write the same `.temp` folder.
- Tracked-file writes: `record-expectations.ts:444-476` mutates `templates/styles.ts` and the token generator, but under `runRoot/.claude/...`, a sandbox copy, not the repo.
- `.spec`: tests write `.spec/...` only under their own `repoRoot` fixtures (`admin-emdash-fleet/test/fleet.test.ts:77-80`, `register.test.ts:169-172`, `admin-factory-update/test/fixture-harness.ts:374`). The root-state guard (`run-with-root-state-guard.ts:55-63`) compares `.spec/orchestrator/state.md` bytes before and after the whole child; parallel children do not change that.
- `process.chdir`: 8 files, all inside their own process; each verify script is its own process, so no cross-script effect.
- One real ordering dependency: `test:emdash-kit` runs `bun install --frozen-lockfile --cwd .../emdash-kit/site` and `test:e2e:emdash-kit` needs that install. They must stay in one lane in that order.
- Alias consumers: `reachableScriptNames` (`contracts-verify.ts:767-789`) follows `bun run` tokens and skips `--` flags; `isCompositionAlias` (`run-test-changed.ts:34-42`) accepts `--parallel`. Both survive lane aliases unchanged.
- Merge duplication: the live merge's driver (visible in `ps`) runs `parity`, `contracts`, `test`, `test_changed`, `selftest`, then `framework:verify`, each to its own `mkstemp` log.
- Queue: 14 leaf `state.yaml` under `issues/open` are at `merge` or `merged`; 6 carry `solo: true`; the live one records "Only generated checksums conflicted, on four commits" (lens-review-hub-publish `review-B.md`, appended today). Four review-B files mention checksum conflicts.
- Growth: `package.json` had 21 commits since 2026-10-01; 2026-10-03 alone wired the retained suites and `test:variant-review` (adee52091, 5b291f6e5, 218b00ad4).

## 4. Pitfalls over the work's lifetime

- P1. Lane drift: a new script lands in core but in no lane, or in two. Removed by an alias-test assertion that the union of lanes equals the core leaf set exactly (same harness as `verify-aliases.test.ts`).
- P2. Load spikes: four lanes each starting a Chrome-heavy suite at second 0, while 3-5 agents also run suites. Removed by binning: at most one of the four heavy suites per lane, and lane count fixed (6-8), not CPU-derived.
- P3. Interleaved output hides which script failed. Already removed by Bun's per-line prefix plus `Exited with code N` per script; keep `--no-exit-on-error` at both levels.
- P4. A suite that passes alone but fails beside another (shared `.temp`, env var). Removed by the audit above and by `bun test --randomize` on folder suites if one appears; any such failure is a real defect in that suite, fixed there, never by re-serialising.
- P5. `bun test --parallel` on a folder changes which files share a process. It implies `--isolate`, so no regression against today's authoritative mode; `--no-isolate` must not be added for speed.
- P6. The nested selftest stall (other chart) now happens inside a parallel lane and the whole run waits on one zombie. Removed when that chart lands; until then the stall is as visible as today (the lane's last `Done in` never prints).
- P7. Someone reads 6 min as room and adds another 500 s suite. Removed by the timing ranking printed at the end (F5) and a note in the merge review template to paste the top five.
- P8. Batches keep dissolving on `checksums.json`, so the queue never amortises. Not removed by this chart; named for its own.

## 5. Proposed leaves

- L1 (framework) · verify lanes. `framework:verify:core` becomes `bun run --parallel --no-exit-on-error` over 6-8 lane aliases, each `--sequential --no-exit-on-error`, binned by log-4 time with the emdash-kit install and e2e in one lane in order. Alias test asserts lane union equals the core leaf set. `framework:verify` and the guard unchanged. Checkable outcome: one full run through the guard, wall time under the longest lane plus fast, every script's `Done in` present, exit code non-zero when any step fails.
- L2 (framework) · suite-internal concurrency. `test:render-satellite` as `bun test --parallel`; `review-variants.mjs --self-test` runs its cases concurrently; profile the two 60 s `join prep` tests and remove the wait that dominates them if it is a timeout, not work. Checkable outcome: each of the three scripts under half its log-4 time with the same case counts passing.
- L3 (framework) · timing report. Core prints a ranked `Done in` table at the end (or `--timings` files per folder suite) and the merge-review template pastes the top five. Checkable outcome: the table appears in review-B of the next merge.
- L4 (akrogon, optional, needs Q3) · merge runs `merge_checks` without first running `checks` when the repo's `checks` are all reachable from the merge alias. Not recommended now.

Dependencies: none between L1, L2 and L3. L2's gain is only visible through L1. L1 and L2 can land in one batch if batching works, otherwise L1 first because it gives 3x alone. Nothing here depends on bun-spawnsync-stall, but P6 applies until it lands.

Expected wall time: today about 36 min. After L1 about 9 min (516 s render-satellite plus 180 s fast). After L1 and L2 about 7 min, floor set by hooks:selftest (163 s, left alone) and site-nav (368 s).

## 6. Questions for the operator

- Q1. Lane count: fixed 6-8 lanes binned by time (my pick), or one lane per script with no cap? The cap matters because 3-12 agents share the machine.
- Q2. Does the 7-leaf queue justify a chart for F4 (batch dissolution on `checksums.json`) ahead of or beside this one? Working batches would cut the queue's verify count more than any change inside verify.
- Q3. F3: accept the duplicated selftest and checks at merge (about 3 min) for now, or open the akrogon rule?
- Q4. May L2 raise the site-nav harness timeout budget assumption (`site-nav-e2e.test.ts:33`, 780 s) or must the inner timeouts stay as they are?
- Q5. F5: ranking only (my pick), or a hard budget that fails verify above N seconds?
