# Test-cost scope C (blind)

Challenge to the operator first: the problem is not the count of scripts. In one solo 731 s test_changed (check-test_changed-1791860641057-4048385.log, pull-rebuild-scripts implementation/), 80 lanes cost <2 s each and 16 lanes cost 657 s (90%), parsed from per-lane `Done in` lines summing to exactly 731 s. Cutting 80 cheap lanes saves under a minute and loses cheap broad signal; cutting or speeding the expensive 16 is the whole game.

## 1. Why 97 are "always" (grouped)

- Mechanism: `always` in test-changed-ownership.json short-circuits folder ownership (run-test-changed.ts:94) and every accounted change adds all always owners (:284). There were 27 always entries before the breadth leaf and 97 at its merge (git show cc0fcaf4a~1 vs d09a6f323 of test-changed-ownership.json). Two different causes:
- G1 Pre-existing 27 (301 s of the 731 s run): manually always before any resolver existed. Composition: 7 validators:*, skills:scan, sections:scan, 2 hooks:*, 2 typecheck-shaped, rest test:* system suites (computed from ownership at cc0fcaf4a~1 × package.json). Cause: genuinely repo-facing work — validators/scans read repo-wide by design, hooks have no single skill folder, and wide system suites (test:cf-workers-deploy, test:satellite-network) were never folder-owned.
- G2 Resolver-added 70 (all test:*, 430 s of 731 s): added during the breadth leaf, whose plan D1 says "implement adds always for leaves the resolver proves repo-wide" (closed test-changed-shared-files/plan.md:9) and D7 records the mechanism: reads passing through arguments that resolve nowhere in the script's own files fall back to repoAll → always. The resolver is a regex scanner; unresolvable computed/walk/glob reads widen to repoAll (test-changed-reads.ts:5-16), and later fixes widened fallbacks further (framework git log 92d1e1b9e "preserve repository-wide computed read roots", 1d46f3440 "widen unresolved point reads"). The reference check then enforces the marking (test-changed-reads.ts:984-988).
- G2 is not "these scripts scan the repo": 75 of the 97 always lanes have exactly one skill folder segment in their command (computed from package.json commands), which scriptOwnership (run-test-changed.ts:93-105) could auto-detect as a folder if `always` did not override it. Their reads escape through shared helpers/subprocesses beyond the command line, and the scanner gives up safely. Browser-heavy lanes sit mostly in G2 (test:render-satellite, test:motion-probe, test:variant-review, test:playback-probe, test:e2e:emdash-kit is the one playwright-shaped command).
- Consequence in numbers: in the 731 s solo run, non-always selected lanes cost ~0 s of 731 s; selection among non-always lanes is already irrelevant. The always floor is not a floor under the cost, it is the cost.

## 2. Where the time goes (median per lane over 9-11 kept solo-ish runs, same `Done in` parse)

| lane | median | runs | command shape |
|---|---|---|---|
| test:cf-workers-deploy | 218 s | 10 (217-229) | bun test, 357 tests/3 files, sequential (package.json scripts) |
| test:render-satellite | 83 s | 9 | bun test --parallel=4, 145 tests/15 files |
| test:variant-parity | 50 s | 11 | bun file --self-test |
| test:motion-probe | 44 s | 10 | bun file, browser |
| test:variant-review | 43 s | 10 | 3 chained self-tests |
| test:e2e:emdash-kit | 38 s | 11 | playwright --trace=on |
| test:playback-probe | 32 s | 10 | bun test --isolate, real browser timing |
| test:satellite-content | 25 s | 10 | bun test --isolate |
| test:satellite-network | 25 s | 10 | bun test |
| test:audit-satellite-network | 23 s | 10 | fixtures + bun test |

- test:cf-workers-deploy alone is ~30% of every leaf's check, at an almost constant 218 s run after run (solo range 217-218 s). Inside it, dozens of tests take 5-15 s each ("gate wiring"/"join prep" cases in the same log), the shape of per-test server/build setup, not test logic. It runs bun test without --parallel while test:render-satellite already uses --parallel=4 (package.json scripts).

## 3. Options

Fewer per leaf:
- F1 De-always lane by lane via resolvable entry roots. Plan D7 already names the mechanism: "Leaves can de-always themselves by giving their entry script a resolvable repo root" (closed plan.md D7). Work the top of §2 downward: make each expensive lane's entry take literal root/dir args the resolver can bind, regenerate the map, ownership becomes folder/read-based. Gain: for an unrelated leaf, up to ~430 s (G2) minus what its diff truly selects. Hides: nothing if the resolver is honest — the reference check (test-changed-reads.ts:984-988) refuses a non-always lane that still resolves repoAll. No reopen of the breadth lock; this is the lock's own machinery finally being fed.
- F2 Extend the resolver (new recurring patterns: subprocess chains, cross-file param binding, glob roots). Gain: many G2 lanes at once. Hides: this is the risk the breadth lock was written against — an unsound pattern silently narrows selection ("cannot silently hide a test", leaf-speed test-changed-breadth Taken). Each pattern needs fixtures that go red when wrong, and the widening fix history (G2) shows the bias has repeatedly needed to go the other way. Inside the lock only while precision stays provably sound; relaxing a fallback is a reopen in substance.
- F3 Two-tier gate: expensive always lanes stop running at the leaf and run only at merge (full verify already includes them; leafScriptNames is verify-minus-fast, run-test-changed.ts:66-70). Gain is immediate and large: leaf test_changed drops to ~74 s plus the lanes its diff selects. Hides: breaks that only these lanes catch surface at merge, after review, as ejections and fix cycles — cheaper per leaf, more expensive per miss, and the miss rate is unknown until lane yield is mined from logs. Reopens the breadth lock: its Taken keeps pre-review coverage with the reference check and accepts merge verify as backstop, not as the first run of the expensive set. This is an operator decision, not an implementation detail.
- F4 Selection by predicted failure (history-based, Meta-style predictive selection, engineering.fb.com 2018): largest theoretical cut, but outcomes are not recorded per lane (timings hold per-check totals only; lane detail exists only as log text I parsed above), so there is no data to train or audit it, and a statistical selector cannot meet the lock's "cannot silently hide" wording. Not now; F1's lane instrumentation is its prerequisite either way.

Shorter slow ones:
- S1 Bounded parallel pool in run-test-changed (subset-speed fork), longest-first. Lanes today run sequentially via spawnSync (run-test-changed.ts:430-440 per fork carries); verify:core's parallel groups finish a similar lane mass in 239-265 s (host-test-load measurement 2/T4). Gain: up to ~3× leaf wall time at width 3-4. Cost honesty: CPU-seconds unchanged, memory multiplies by width × concurrent leaves under no-line, and lanes written assuming sequential exclusivity (checkout guards, ports, .temp roots, checksums rules in run-test-changed.ts) can flake against each other. Leaf gets faster; the system may not.
- S2 Lane-internal fixes on §2's top lanes: bun test --parallel where isolation holds (test:render-satellite is the working precedent, --parallel=4), and hoist per-test server/build setup to per-file in test:cf-workers-deploy. Gain on lane 1 alone is up to ~160 s of every run if 4-way parallel is safe, and it pays under every selection outcome including merge verify. Hides: parallel bun test sharing ports/fixture dirs turns real failures into flakes; needs repeat-run proof per lane, and hoisted fixtures must key on inputs or stale dist hides build breakage.
- S3 Cut real-time waits in browser lanes (test:playback-probe tests run 6-13 s each on real playback timing, same log). Gain tens of seconds. Hides: some of these proofs are deliberately about real recorded media behavior; faking the clock changes what is proven. Lane-by-lane judgment, smallest lever here.

Fold-in: fold framework-test-scope's leaf-gate and test-selection forks into this chart — F3 is its leaf-gate question and F1/F2 are its test-selection question, and two charts answering them will contradict. Keep its release-gate fork out: moving the full suite from merge to a pre-release run changes who owns red on main and is not needed for any option above; this chart should not wait on it.

## 4. Pick and order

1. Instrument first (framework, small): have run-test-changed record per-lane seconds and exit into the kept log header or timings-shaped output, so §2 never needs log archaeology again and lane yield (failures per lane) accumulates. This unblocks ranking for every later step and is the cost/yield measurement the always-floor fork already demands.
2. S2 on test:cf-workers-deploy and F1 on the top G2 lanes, in parallel: the #1 lane pays 218 s into every leaf regardless of selection until one of these lands, and both are inside existing locks.
3. S1 bounded pool (width 3-4, longest-first, only lanes classified isolated) after 2, with width treated as a load decision shared with akrogon's load-guard fork, not a framework-only constant.
4. F3 only if 1-3 leave honest repo-wide lanes dominating: bring the operator the measured price of the remaining floor and the merge-ejection cost of moving it, as an explicit breadth-lock reopen (framework-test-scope leaf-gate), instead of letting "always" quietly decide it. My expectation is 1-3 get test_changed to roughly 2-4 min for a typical leaf without F3; if that holds, F3's risk buys little and should stay closed.
