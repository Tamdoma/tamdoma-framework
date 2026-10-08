# Verify shape

## Question

Round 3 (after the operator's elegance question, 2026-10-08):

Q1. Keep one full verify as the proof and share it across a batch, with no dependency map?
- 1a (recommended) Yes. No selector at merge. One full run covers every leaf in the batch.
- 1b Keep the map route: a separate measured chart for affected-test selection.

Q2. Fix batching in this handoff?
- 2a (recommended) Framework leaf: first reproduce a timestamp-only conflict and list why recent batches broke, then make the manifest deterministic (drop `_generated`), then record leaves per verify.
- 2b Chart separately later.

Q3. Run the full verify in five parallel lanes: the 4 heavy suites one each, and "rest" = today's core list minus those 4, kept sequential?
- 3a (recommended) Yes. `framework:verify:core` itself becomes the parallel alias. Done needs a recorded full run with host load and an overlap check of shared paths.
- 3b No lanes; batching only.

Q4. Shrink the pile without new bookkeeping?
- 4a (recommended) Remove the 4 double-run files; one alias-test assertion that no test file sits in two core scripts; review rule that a moved check names its cheaper retained proof; the otf-asset case as the first move. No size/time manifest, no deletion by pass history.
- 4b Also a one-time audit leaf over the 4 browser suites.

Held for the next round: hot-suite concurrency inside render-satellite and variant-review, merge duplicate checks, timing ranking, done time.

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
