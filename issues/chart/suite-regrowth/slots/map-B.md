# Map B: suite-regrowth

Slot B, 2026-11-21. All times are seconds unless marked. "Green log" means `issues/open/extraction-finding-owners/producer-defect-stop/implementation/check-verify-1795239441520-1468325.log` (merge run 11-21 05:24Z, 12.9 min). The same lane order holds in all 7 verify logs that still exist. "10-24" means the in-core medians of 6 merge logs in `medians.txt` (git `4a872ae695`, deleted by `aac40283de`).

## Short answer

One file sets the suite's length. `test:factory-update` takes 516-550 s in every surviving log, and one fixture inside it, `project-wrangler.fixtures.ts`, is nearly all of that. It sits in the serial list `rest-b`, so `rest-b` (751 s) is the whole core stage. The next lane ends at 479 s. The cause is a history walk that gets longer with every commit on main (F3). Fixing it takes the suite from about 13 min to about 9.3 min. Getting to 5 min needs six more members cut below about 230 s, and half of that is work to remove, not lanes to reshuffle.

## Findings

- F1 Critical path. Green log `Done in` lines: core 751 = rest-b 751. Then rest-a 479, rest-c 444, rest-d 396, `test:audit-satellite-network` 387, `test:satellite-network` 333, `test:cf-workers-deploy` 290, `hooks:selftest` 185, `test:version-migration` 143, `test:render-satellite` 123, `test:motion-probe` 115, `test:meta-content-coverage` 105, `test:form-delivery` 90. Run total 827 = cheap 22 + core 751 + about 54 outside the stages (not measured, low confidence on what it is).
- F2 The pole is one fixture. Solo run of `run-fixtures.ts` (my command, 11-21 18:55 local, TMPDIR in scratch): 60 files, 553 total. `project-wrangler.fixtures.ts` 488. The other 59 files 64 together (next: `bun-pin-drop` 15, `wrangler-removed` 13). Solo time equals in-core time, so this is serial work, not load.
- F3 That fixture grows by itself. `project-wrangler.fixtures.ts:33` pins `OLD_BASE = 5234db46` (2026-09-19) and passes it to the updater as the genesis. `readShippedTuples` (`run-factory-update.ts:573`) then walks first parents from the live head back to that commit and runs one full `git ls-tree -r -z` plus one `git cat-file -p` per commit (sampled live with `ps --ppid`: only `git ls-tree -r -z <sha>` children). The walk is 8,519 commits today (`git rev-list --count --first-parent 5234db46..HEAD`), about 56 ms each. Main added 1,869 commits since 11-12, so the walk alone adds about 12 s per day at the current merge rate. A real consumer walks release commits, which are few. Only the fixture walks the development history.
- F3b The same fixture runs full `bun install` passes over a 1.6 GB `node_modules` (seed, updater reinstall, scratch root with `--backend=copyfile`), then `skills:scan` and `lint` in the clone. In the solo run these cost about 13 of the 488. The updater call (`run-with-genesis.ts --genesis`) ran about 475.
- F4 The PC is not more loaded per minute. `issues/merge-attempts.jsonl` `pressure`, share of attempt time, merged attempts: cpu 3.2% on 11-05 and 2.9% on 11-21, io 8.4% and 6.7%. 17 lanes start together, and after 480 s one lane runs alone for 270 s. The suite got longer, not heavier.
- F5 Work did grow too. Sum of core members' lane time: about 2,070 on 10-24, 3,929 in the green log (+90%). At 17 lanes, perfect packing of 3,929 gives 231. So lane moves alone cannot reach a 230 s core.
- F6 Time is concentrated. 11,343 timed tests sum to 3,746 s. 46 tests of 10 s or more sum to 1,744 s. Most are real waits: deadlines, settle bounds, real browsers, real builds.
- F7 Timeline (green merge runs, `issues/verify-runs.jsonl`): 4.7 min 11-06, 5.2-6.0 on 11-08, 5.5 on 11-11, then 6.1 at 11-12 11:51Z to 9.4 at 13:08Z, 10.5 from 11-13 22:00Z, 11.6 from 11-18 23:45Z, 12.4-13.5 from 11-20. Leaf logs are gitignored and deleted on close, so no per-script numbers exist for 11-02 to 11-20. Per-step blame after 11-12 is inference from commit dates (low confidence).
- F8 The slow alarm fired and closed itself. Ledger `slow` rows: episode first run `991adc23`, leaf `project-wrangler`, 11-12 12:57Z, normal 5.8 min, run 9.9 min, notice `shown`, closed `recovered` three rows later at 8.7 min because 8.7 is under 1.5 x 5.8 (`akrogon/src/verify.ts` `decideSlow`). After that the 20-run median absorbed each step. Four episodes in total, all `recovered`.
- F9 Red runs cost a full suite. 11-17 to 11-21: green 181 runs, 2,177 min. Red 134 runs, 1,475 min (40%). Red median equals green median because every script runs to the end (settled, merge-speed `forks/red-stop.md`).

## Causes

| Code | Member | 10-24 | Now | What grew, commit, date |
|---|---|---|---|---|
| C1 | `test:factory-update` (rest-b) | 67 | 538 | `project-wrangler.fixtures.ts`, added `9646c4ba88` 11-12 (pinned-toolchain), rewritten `44545779b6` 11-18 (pages-wrangler-home). Grows about 12 s per day with main (F3). |
| C2 | `test:emdash-kit` (rest-a) | 95 | 318 | `local-dev-deadline.test.ts` 162 for 2 tests (`c89c9c2dc5` 11-19), `local-dev-replace.test.ts` 33 (`bfb5c2adcb` 11-19), `local-dev.test.ts` 86 |
| C3 | `test:emdash-routes` (rest-a) | new | 89 | `add-offer-sitemap.test.ts` 40 (`281a6bd458` 11-14) |
| C4 | `test:satellite-network` | 58 | 333 | `chain-capture-private-browser.test.ts` 133 for 6 tests (`7399767985` 11-11), chain-recorded-audit 48, font-gate 42, chain-timeout 32 |
| C5 | `test:audit-satellite-network` | 129 | 387 | its `run-fixtures.ts` about 168 (385 to 445 KB, 14 commits since 11-06), `page-measure.test.ts` 158 (86 to 122 KB) |
| C6 | `test:cf-workers-deploy` | 193 | 290 | `deploy-core.test.ts`, one file, 462 tests, 250. One test is 128. |
| C7 | rest-c | 236 | 444 | variant-parity 53 to 103, homepage-design 4 to 76 (`design-prep.test.ts`), consent-ad-signals new 49, satellite-update-discard 21 to 53, cf-pages-deploy 15 to 41 |
| C8 | rest-d | 344 | 396 | sb-hero-first-paint 45 to 132 (`run.js` 14 to 33 KB, 8 commits), satellite-content 9 to 30, remote-image 4 to 24 |
| C9 | other core | | | `test:form-delivery` new 90 (`93258b26a4` 11-12), version-migration 77 to 143, motion-probe 58 to 115, selftest 147 to 185 (332 to 373 files, five tests of 82-145 each) |

The 10-24 numbers are in-core medians under that day's load, and the lists were rebalanced after. Treat each delta as plus or minus 30%.

Suite total if members are cut to 230 or less in this order (assumes no slowdown from added overlap, low confidence): C1 alone 9.3 min, plus rest-a 8.7, plus rest-c 7.9, plus rest-d 7.7, plus C5 6.8, plus C4 6.1, plus C6 about 5.1.

## Forks

- K1 Cut work or spread work.
  - O1 Cut repeated real work inside the slow tests (C1's far-away base and three installs, C2's real 30 s deadlines, C6's 128 s test). Lowers PC load and flake exposure. Risk: a test proves less than before.
  - O2 Spread only: own core lanes for the long scripts, more rest lists, `--parallel=N` on scripts whose time is spread over files. No test content changes. Raises overlap. Cannot shorten a script below its slowest file (C1, C2, C6 are single-file poles).
  - O3 Bounded pool, longest first. Declined 10-20 and 10-28 with the reopen condition "if the lists drift again" (merge-speed `forks/lanes.md`, merge-verify-time `CHART.md`). They drifted: 751, 479, 444, 396. `TAMDOMA_VERIFY_JOBS` already caps top-level lanes in `run-verify-stages.ts`, but merge runs do not set it and it does not flatten the nested lists.
  - My read: O1 for C1, C2, C6 and the private-browser tests. O2 for rest-c, rest-d and C5. O3 only if the operator wants the lists to stop needing hand edits.
- K2 What "every check still runs" permits inside a test. `verify-aliases.test.ts` proves each script and test file is still reached once. It does not prove a test still shows the same thing. The chart needs a rule for C1 and C2: may the fixture use a near base and one install, may a deadline test take a short injected deadline.
- K3 Done measure. Suite total moves little per leaf after C1 (F1 staircase). Per-lane `Done in` criteria let each leaf show its own result.
- K4 Who stops the next regrowth. Framework can print times. Only akrogon sees every merge. F8 shows the current alarm cannot hold a level. That fix belongs to merge-lanes. This chart should hand it a need, not build a second guard.
- K5 A check whose cost rises with repo history (F3). Three places to fix it.
  - O1 Fixture only: give `project-wrangler.fixtures.ts` a near genesis or a short synthetic release history. Test change only. The next fixture pinned to an old commit repeats it (`transition-five`, `transition-single`, `bun-pin-drop`, `wrangler-removed` use the same `requirePinned` helpers).
  - O2 Updater: make `readShippedTuples` read only the wanted paths, or walk with one git process. Removes the cost for fixtures and for real consumers with long release histories. It is shipped product code, and an installed updater cannot apply its own fix (comment near `run-factory-update.ts:711`).
  - O3 Both. My read: O2 removes the class, O1 is the smaller diff. The door should ask which the operator wants.

## Candidate changes

| Code | Change | Expected saving | Risk |
|---|---|---|---|
| A1 | C1: stop the per-commit full-tree walk (K5 O1 or O2). Installs can stay. | `test:factory-update` 538 to about 75, rest-b 751 to about 290, core to 479 (rest-a), suite about -4.5 min. Ends the daily creep. | O1 weakens the "old real consumer adopts" proof if the base moves. O2 changes shipped updater code. |
| A2 | C2: deadline and restart tests take the deadline as input | emdash-kit 318 to about 120 | These tests came from the load-flake chart (11-19). The real slow start is no longer exercised. |
| A3 | Rest lists: split rest-c and rest-d, move `test:emdash-routes` and `test:factory-update` to fit | each rest lane 230 or less | Third hand rebalance since 10-19. `package.json` conflicts with leaves in the line. New-overlap flakes. |
| A4 | C5: fixtures and bun tests as two core members | 387 to about 220 | Shared scratch or ports between the halves (not checked). |
| A5 | C4: `--parallel` across its 39 files, or shorten the private-browser waits | 333 to about 150 | full-suite-load-flakes notes dangling children under `--timeout` on this script. Browser overlap. |
| A6 | C6: shorten the 128 s and 30 s waits in `deploy-core.test.ts` | 290 to about 150 | File split was declined 10-26 (verify-core-waves I3). |
| A7 | `verify-aliases.test.ts` in cheap | no green time. 11 red merge runs in 5 days would fail at leaf scope instead. | An earlier seed exists (verify-load-flakes `CHART.md`), status not checked. |

## Leaves and what done could observe

- L1 (A1) `test:factory-update | Done in` at or under about 90 in 5 green merge logs, and still there 2 weeks later. The fixture still prints its three ok lines (`consumer-updated-ok`, `tool-preflight-recovery-ok`, `pages-wrangler-home-ok`).
- L2 (A2) `test:emdash-kit | Done in` at or under bound. Each changed test names its criterion (repo `Test-Change` lines).
- L3 (A3, A4) Every `framework:verify:rest-*` and `test:audit-satellite-network` lane at or under 230 in 5 green merge logs. `verify-aliases` green. Depends on L1 and L2 for the list contents.
- L4 (A5) and L5 (A6) Same per-lane bound for their script.
- L6 (A7) A leaf-scope `cheap` run goes red on a planted alias conflict.
- L1, L2, L4, L5 touch test files only and can run side by side. L3 and L6 edit `package.json` script lists and should be one at a time.
- Chart-level check after all land: green merge median over 20 runs, and failures per run not above today's.

## Red runs: whose problem

11-17 to 11-21, 134 red merge runs, from `failures` in `issues/verify-runs.jsonl`. Shares overlap and are approximate.

- R1 This chart. Every red costs a full suite (F9), so 13 to 5 min cuts red time about 60% with no policy change.
- R2 This chart. The top flaky names are the slow real-wait tests of F6 (`akrogon flaky`: "satellite record keeps the prior fixture" 104 s, "private browser boundary" 64 s, "startLocalEmDash resolves after listen" 55 s, "a consumer repo with no framework objects" 145 s). A1, A2, A5 cut time and flake exposure together. 44 red runs (534 min) had a later green on the same tree. 193 of 230 failing names were seen once.
- R3 This chart, small. `verify-aliases` closure test: 11 runs, 11 leaves (A7).
- R4 merge-lanes. One test red on main (`skills-typecheck-switch`, 11-17) failed 34 runs in this window. Retest off the line (5a), seats (6a), two suites (2a).
- R5 Neither. Leaf defects found at merge, the remainder.

## Questions

- Q1 Is the target the green median or first entry to landed? The signposts rank the second.
- Q2 Does C1's proof need the real 2026-09-19 commit as genesis, or only an installed tree without wrangler? (Reason not read.)
- Q3 Does a 30 s real deadline need to run on every merge, or only its logic?
- Q4 Should per-lane seconds go into the ledger so the next regrowth can be blamed without logs? (akrogon side)
- Q5 What are the 54 s outside the two stages?

## Pitfalls

- P1 Judging leaves by suite total hides L2 to L5 (staircase).
- P2 More overlap brings load flakes. verify-core-waves measured members 2x slower in core than alone. Settled rule (suite-reshape `forks/lanes.md`): a red seen only under new parallelism is fixed at source or the move is dropped, never retried.
- P3 Hand lists were rebalanced on 10-19, 10-20 and 10-28 and drifted each time.
- P4 Lane times move about 40% with outside load (verify-core-waves). Criteria need medians over several merges.
- P5 Foreclosed 2026-10-10 and since: retries, capacity limits, a global timeout raise. Declined: fail-fast, `--isolate` removal.
- P6 The two-suite probe (N2) runs after this chart. A spread-only fix leaves it less room than a cut-work fix.
- P7 Each merge spawns about 17,000 git processes for the walk (F3). That is PC load the operator did not ask for.
- P8 Any future fixture that hands the updater an old development commit as genesis brings F3 back. Nothing checks for it today.

## Surprises and low confidence

- X1 A flake-repair leaf (emdash-start-deadline, 11-19) added 162 s in two tests.
- X2 The alarm named the right leaf on 11-12 and nothing followed (F8).
- X3 bun changed twice in the window: pin `1.4.2-canary` dropped `55d7bcd955` 11-12, `/usr/bin/bun` replaced 11-19 16:36 local (now 1.4.5). Effect on time not measured.
- X4 No active line in `learnings/LESSONS.md` governs test duration (keyword search only).
- Low confidence: every 10-24 delta, the per-step timeline after 11-12, all expected savings except A1 (the others are not measured), the 54 s overhead, A7's seed status.
