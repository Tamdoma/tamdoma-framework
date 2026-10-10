# Verify shape

## Question

Round 4 (held items from round 1, 2026-10-08). Round 3 text is recorded under Taken.

Q1. Speed up the two slowest suites inside themselves (variant-review cases run concurrently; render-satellite files via `bun test --parallel`), and in this handoff or later?
Q2. What done time does the lanes leaf prove: a recorded number only, or a pass/fail ceiling?
Q3. Merge runs `hooks:selftest` (about 100 s) and parity/contracts in `checks`, then again inside `framework:verify`. Remove the repeat, and where (akrogon or config)?
Q4. Print a per-script timing ranking on every run, or rely on the leaf's recorded run?

Operator 2026-10-08 constraint carried: hand off the round 3 work immediately to unblock the queue.

### Carries
- verify-gate gate-composition 2c (full verify every merge), 3b (package.json aliases, no executable inventory), reporting-main-run 1a reason (every failure shown, non-zero exit) and 2a (no nightly). Reopened only: the `--sequential` mechanism of reporting-main-run 1a.
- bun-spawnsync-stall Taken 1a 2a (operator 2026-10-08): Bun pin via devDependency; no whole-run deadline on `hooks:selftest`. `hooks:selftest` is not changed here.
- LESSONS.md:85 `--isolate` authoritative.
- Operator 2026-10-08: "We need to do these two first and then we need to hand them off immediately so we can unblock everything that's stuck."

## Findings
Merged map: slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

Research:
- better-than-training · `/tmp/dsc-framework-verify-4.log` (2026-10-08) · render-satellite 516 s, variant-review 502 s, cf-workers-deploy 330 s, audit-satellite-network 135 s, about 76% of core (A,B,C).
- better-than-training · Bun 1.4.2 `bun run --help`, `bun test --help`, bun.com/docs/cli/run and /cli/test read 2026-10-08 · `--parallel` has no cap flag; `bun test --parallel=N` implies `--isolate` (A,B,C).
- practitioner · Martin Fowler, "Continuous Integration" (2024), martinfowler.com/articles/continuousIntegration.html, read 2026-10-08 · ten-minute build as a reasonable target; parallel runs give fast builds when tests are independent (C).
- practitioner · Christian Bruckmayer (Shopify), "Keeping Developers Happy with a Fast CI", shopify.engineering/faster-shopify-ci, 2021 · measure the slow tail first; their test selection does not apply under gate-composition 2c (B).
- practitioner · Paul Hammant, "The Rise of Test Impact Analysis", 2017 · selection gains vanish when shared code changes often; supports keeping selection foreclosed (C).
- better-than-training · Playwright parallelism docs, read 2026-10-08 · each worker starts its own browser; use unique resources (B,C).

Concurrency audit: servers and Chrome bind port 0 with mkdtemp profiles; port 4377 is a string assertion (B,C). Only ordering need: emdash-kit install → unit → e2e (B,C). The mojibake scanner skips `node_modules` and reads markdown only (`scan-mojibake.ts:36,44-46`, C rebuttal), so no scanner rule. variant-review cases already have unique `outDir` (`review-variants.mjs:303`); `self-test.log` is written once after all cases (C rebuttal). Deploy tests swap globals per file: no `--concurrent` cases (B).

Probe P1 · nested lanes (A, 2026-10-08)
- Command: scratch package.json, `core = bun run --parallel --no-exit-on-error lane-a lane-b`, lanes `bun run --sequential --no-exit-on-error`, a2 exits 3, b2 exits 5; `bun run core`.
- Identity: operator's local shell, no secrets. Version: Bun `1.4.2+744846f84`.
- Result: both lanes ran at the same time, a3 ran after a2 failed, every line labelled `lane | script |`, outer exit 3.
- Cleanup: scratch dir in session scratchpad only. Limits: not run on the real suite or under load; not run on the pinned canary Bun from bun-spawnsync-stall.

Probe P2 · `bun test --parallel=2` (A, 2026-10-08)
- Command: two scratch test files each sleeping 1 s, one sets a global, the other asserts it is unset and has one failing test; `bun test --parallel=2 ./t`.
- Result: 3 tests over 2 files in 1020 ms (files ran at once), no global leak, exit 1 with the failure listed.
- Cleanup: scratch only. Limits: not run on render-satellite's files.

Probe P3 · manifest rebase (A, 2026-10-08, requested by B)
- Command: throwaway repo, a 12-entry JSON manifest; branches a and b change entries 1 and 12; `git rebase a` from b, once with a per-branch `_generated` line and once without; then both branches change entry 5 differently.
- Identity: operator's local shell, no secrets. Version: git 2.56.0.
- Result: with the timestamp line, conflict on the manifest; without it, clean rebase; same entry changed two ways, conflict kept.
- Cleanup: scratch repo removed, checked absent. Limits: entries were 11 lines apart; adjacent entries can still conflict in one hunk (B); not run on the real manifest.

Rebuttal points kept: time estimates (about 9 min with lanes, about 7 with both hot suites) are projections, not measurements (B). Concurrent variant cases add browser load; the leaf must compare timing on a full run (B). 330 s < 370 s is from separate runs, so leaving out cf-workers-deploy is a scope choice (B). Its 60 s wait may sit in the test's own fetch fixture (`deploy-core.test.ts:6276`), not production code (C). A one-lane-per-script check does not prove each test file runs once (B).

Systemic exchange: slots/systemic-B.md, systemic-C.md, merged slots/systemic-merged.md, rebuttals slots/systemic-rebuttal-B.md, systemic-rebuttal-C.md.
- better-than-training · `run-test-changed.ts:112-117` (A,B) · one unowned path selects all. Replay (A, 80 commits): 77/80 select all 136; with bookkeeping, package.json and *.md ignored the median is 14, an optimistic upper bound because package.json and SKILL.md are runtime inputs (B,C rebuttals).
- better-than-training · cross-skill imports (C) · `dev-cf-workers-deploy` imported 137 times from other skills, 30 of 97 skills import `_shared/libraries`, 46 skill files import hooks. A folder map is not a dependency graph (B,C).
- better-than-training · `generate-checksums.ts:53-55` (A,B) · every regeneration writes a new `_generated` timestamp, so any two regenerating leaves conflict; 6 of 14 merge-phase leaves went solo (C).
- better-than-training · `site-nav-e2e-run.ts:157-166,481` (C) · the 368 s is render plus capture of 10 sites, which is the fact under test. Pruning assertions saves little; minutes move by concurrency.
- practitioner · Meadows, "Leverage Points", donellameadows.org, read 2026-10-08 (B,C) · parameters (lanes) are the weakest lever; flow structure (batching) and rules (admission) are stronger.
- practitioner · Rust rollups, forge.rust-lang.org/release/rollups.html, read 2026-10-08 (B,C) · ~3.5 h CI accepted because small PRs batch; failed rollups split. Supports Q2.
- practitioner · Uber SubmitQueue (EuroSys 2019, uber.com blog, read 2026-10-08) and Google TAP (abseil.io SWE book ch23, read 2026-10-08) (B,C) · selection works only over a real target graph; Google also accepts post-submit red with a rollback owner, which this repo lacks.
- practitioner · Ham Vocke, "The Practical Test Pyramid", martinfowler.com, read 2026-10-08 (B) · few broad tests, each proving what narrower tests cannot. Supports Q3 content rule.

Elegance exchange: slots/elegance-B.md, elegance-C.md, merged slots/elegance-merged.md, rebuttals slots/elegance-rebuttal-B.md, elegance-rebuttal-C.md.
- better-than-training · `test-changed-ownership.json` and `run-test-changed.ts:112-117` (C,B) · the repo already keeps one folder map and it selects everything 59/60. A second map at merge repeats it with false-green risk on missing cross-area edges (B rebuttal, C).
- better-than-training · `bun test --changed`, Bun 1.4.2, scratch probe by C 2026-10-08 · follows imports only; a changed runtime-read SKILL.md or package.json selects nothing; covers only the 29 `bun test` scripts of 129. Not a merge selector.
- better-than-training · log 4 sums (C rebuttal) · 4 heavy suites 1483 s, the other 125 scripts about 472 s, under render-satellite's 516 s. A single "rest" lane sits below the critical path. `contracts-verify.ts:767-789` and `run-test-changed.ts:34-42` keep working if `framework:verify:core` itself is the parallel alias (C).
- better-than-training · `site-nav-e2e-run.ts:550-563` (B) · render already launches one browser per site; lanes add contention, so the speedup is unmeasured until a recorded run.
- better-than-training · akrogon `merge-issue/SKILL.md:63` (B) · a red batch dissolves to solo; that can add one failed run before the solo runs.
- better-than-training · `generate-checksums.ts:53-67` (A,B) · current-time `_generated` on every regeneration. A plausible batch breaker, not yet shown to be the cause (B).

Round 4 exchange (A seat moved to wA:pMT; C re-spawned in wA:pPW on Fable 5.1, forked from the former C session, 2026-10-08): slots/round4-A.md, round4-B.md, round4-C.md, merged slots/round4-merged.md, rebuttals slots/round4-rebuttal-B.md, round4-rebuttal-C.md.
- better-than-training · point-fixes and family-membership-resolver `merge-verify.log` (2026-10-07, read 2026-10-08) (A,B,C) · fast 109 s (selftest 101 s), core about 1770 s, about 31 min serial. variant-review 469 s, render-satellite 409 s (site-nav 368-371 s, one test), cf-workers-deploy 336 s, audit-satellite-network 126 s; the other 125 scripts sum to 431 s (C).
- Projection, not measurement (A,B,C; B rebuttal F2 "idealized"): five lanes ≈ 109 s + 469 s ≈ 9.6 min. Concurrent variant cases would move the critical path to rest 431 s (38 s gain); render `--parallel` saves at most 38 s (B,C).
- better-than-training · `review-variants.mjs:379-386` (B rebuttal F1) · cases run as serial children; not every case launches Chrome (`:188-198`). The 13-case count is from the 2026-10-07 revision.
- better-than-training · akrogon `merge-issue/SKILL.md:41,47,51`, `src/config.ts:47,234-240` (B,C) · merge runs every `checks` then `merge_checks` on stack and solo paths; repeat ≈ 106 s per merge run, mostly selftest. Config cannot remove it (gate-composition 1a), framework cannot (reporting-main-run 1a). `merge_checks` defaults to `{}`.
- practitioner · Christian Bruckmayer (Shopify), "Keeping Developers Happy with a Fast CI", 2021-02-24, re-read 2026-10-08 (B) · find repeated expensive work from command durations and profile before optimizing.
- practitioner · Fowler, "Continuous Integration" (2024), read 2026-10-08 (C) · ten-minute build is a target, not a gate.
- Rebuttal points kept: a green recorded run proves protection, not speed; a run near 31 min is reported as speed not met (B F3). Merge log retention is not an akrogon contract; the lanes leaf keeps its raw log and summary (B F5). A leaf that raises a heavy suite's time sorts its run log's `Done in` lines into its plan under the 4a review rule (C 1). The akrogon issue lists which registered repos define `merge_checks` (C 2).

Pitfalls over the work's lifetime:
- A new script lands in no lane or two → a check that the lanes' union equals the core set with each script once.
- A suite passes alone and fails beside another → any such failure is fixed in that suite, never by putting lanes back in sequence.
- Load spikes with up to 12 agents → fixed lane count, heavy suites in separate lanes.
- One failure hidden by others → `--no-exit-on-error` at both levels (P1).
- Projections read as results → done criterion is a recorded full run.

## Taken

Operator question 2026-10-08 (asks for explanation; settles nothing), verbatim:
"1 - Can we actually split that so it doesn't exist at all as a one bundle of tests? I want to take it from the systems thinking point. ight now we have the stock and flow. The flow is the incoming testing and the stock is this huge pile of tests that are done in one order. But think about it as a systems thinker. Do we actually even need to have as many tests? And can we actually split them inside of the framework? Is there a more elegant, more systemic solution to this?"

Operator clarification 2026-10-08, verbatim:
"My point is that the stock is the state of the system, right? And right now the problem is that we even have that many tests in the first place, which some of them are probably even pointless, and the second thing is that they are all bundled into one huge big test. o that is an issue in itself."

Operator question on round 2 Q1, 2026-10-08 (asks for explanation; settles nothing), verbatim:
"is there a more elegant solution to this? This adds another maintenance point, which doesn't make too much sense, I think. Feel free to challenge me and consult with both consultants as well."

Taken round 3, operator 2026-10-08: "1a | 2a | 3a | 4a |"
- 1a: no dependency map or selector at merge. Every merge runs the full verify; one run covers the batch. Reason (operator): a map is another maintenance point; (B,C) a missing edge fails silent.
- 2a: framework leaf. Binding order: reproduce a timestamp-only `checksums.json` rebase conflict on synthetic revisions, list causes of recent solo merges from `issues/` evidence, make the manifest deterministic (drop `_generated`), keep real hash differences and genuine conflicts (no auto-resolve), record leaves per verify after. Find the manifest's consumers before changing entries.
- 3a: `framework:verify:core` itself becomes `bun run --parallel --no-exit-on-error` over five lanes: render-satellite, variant-review, cf-workers-deploy, audit-satellite-network one each, and "rest" = today's core list minus those 4, `--sequential --no-exit-on-error`, same order (emdash-kit install → unit → e2e kept). Alias test asserts the lanes' union equals the core set, each script once. Done: one recorded full `framework:verify` with per-script times and host load, plus an overlap check of shared write paths. A suite failing only beside another is fixed in that suite.
- 4a: remove the 4 double-run files from gate invocations (keep standalone commands); one alias-test assertion that no test file sits in two core scripts; review rule that a moved check names its cheaper retained proof and a planted defect shows it fails; first move is variant-review `otf-asset` to a filesystem-level test. No size/time manifest. No deletion by pass history.

Taken round 4, operator 2026-10-08, verbatim: "1b | 2a | 3 - fix it now immediately | 4a"
- 1b: hot-suite leaf (framework) in this handoff, blocked-by the lanes leaf. variant-review self-test cases run as bounded concurrent async children (cap 4), each with its own plan, output dir and env; per-case deadlines kept (120 s, missing-browser 60 s, `review-variants.mjs:384-386,413-418`) and the leaf states the per-case timeout it keeps under concurrency and records the slowest case; termination awaited before `finally` cleanup and a failed or timed-out child leaves no owned server or browser; every failure listed, non-zero exit kept (A,B,C). render-satellite runs `bun test --parallel=<N>` with explicit N, relying on its implied `--isolate` for `process.chdir` and `process.env` writes (`photo-gate.test.ts:59`, `render-frozen-tight-list.test.ts:183`, `chrome-copy-e2e-run.ts:103-107`); file-level fixed `.temp` roots checked distinct (C). "rest" splits into two lanes by measured halves only when the run after those two changes shows rest longest; emdash-kit install → unit → e2e stays in one lane in order, shared writes re-audited across both rest lanes, and the final recorded run covers the split (B). Done: one recorded full run in the 2a format, lane by lane against the lanes leaf's run.
- 2a: the lanes leaf records wall time, lane times, per-script times, host load, revision, Bun version and exit status beside the 31 min serial baseline; no pass/fail ceiling; a run near the baseline is reported as speed not met.
- 3: akrogon leaf in this handoff (destination akrogon) plus one operator config step on framework main. New optional repo key `merge_covers: [<checks names>]`: at merge B runs every `checks` command not named there, then every `merge_checks`; a zod refine in `src/config.ts` refuses a name not in `checks` and refuses a non-empty `merge_covers` with empty `merge_checks`; prose change in `merge-issue/SKILL.md:41,51` (stack, solo, red, `rerun`), `check-issue` and implement passes unchanged (C). Coverage is declared, never inferred from command strings (B; C accepted). Done covers default (empty) behavior, invalid names, empty `merge_checks`, mixed covered and uncovered checks, and red and rerun on stack and solo (B). Operator step after it lands: `merge_covers: [parity, contracts, test, test_changed, selftest]` in framework `issues/config.yaml`; each runs inside `framework:verify:fast` (`package.json:154`); `test_changed`'s `AKROGON_BASE` assertion is no longer evaluated at merge, harmless because merge refreshes the base (`merge-issue/SKILL.md:41`) (C). Saves about 106 s per merge run. Rejected: "merge_checks replaces checks whenever defined" (silent meaning change for future repos).
- Final-shape check: slots/round4-final-shape.md, slots/round4-final-check-B.md, slots/round4-final-check-C.md.
- 4a: nothing new printed; the lanes leaf stores its raw log and a sorted ranking; a leaf that raises a heavy suite's time pastes the sorted `Done in` lines into its plan under the 4a review rule.

