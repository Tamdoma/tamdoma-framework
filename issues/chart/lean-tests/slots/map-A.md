# Map A: lean-tests

Written blind before B and C. Facts checked by A are marked "checked"; others come from Haiku reads with method stated (scratchpad notes at /tmp/claude-1000/s/943582070348/scratchpad/lean-tests-A-notes.md).

## Today

- Merge verify since 2026-11-23 (`issues/verify-runs.jsonl`, scope merge, checked): 235 runs, 114 red first, 62 red final, 52 green after rerun. 346 different test names failed at least once. 84 of the 114 first reds include a test whose name mentions browser, Chrome, capture, replay, render, deploy, emdash, sitemap or port (keyword match, low). Median 7.5 min, p90 12.1 min.
- Most frequent first-run failures: served-route sitemap offer (10 runs, 6 rescued by rerun), gateExcused arm (9, 8 rescued), capture plan live collection (8), chrome-only recording (6), recorded replay chain passes (6), `startLocalEmDash` deadline (6), capture settle bound (6, all rescued), `(script) test:factory-update` (5, none rescued).
- Slowest single tests (verify-runs `durations`): thin rendering static dist 143 s, route-buckets conversion 138 s, always-slash static build 117 s, ia spine four stages 115 s, documented convert routes 114 s. All build real sites or start real servers.
- Wiring: 188 `test*` scripts; `issues/config.yaml:10-16` runs `cheap` at leaf, `verify` at merge, `merge_covers: [cheap]`, `rerun: framework:rerun`. Lanes `cheap` and `core` run in parallel; `rest-a..d` and `core-lane-a..c` run their members one after another (package.json:195-203, 240). `verify-aliases.test.ts:550-576` pins lane membership; about 35 hook tests read `package.json`.
- 962 test files, 398k lines; 38 run by no script (`_shared` 14, `workflow/scripts` 21). Some tests run twice per verify (`test:wiring-checks`, `test:image-prop-wiring`, `test:sb-offer-forms`, `test:sb-offer-privacy` in `cheap` and again in a later lane).
- Renderers (checked): 52 frozen versions 1.0.0..1.19.0, 51 MB, every one re-run by `test:renderer-expectations` in `rest-d`. The split said 26; it has doubled.
- Fixtures (checked): 257 MB; 197 `.jsonl` transcripts are 113 MiB; the five largest files are DataForSEO keyword answers in `ia-spine/phrases/*/answers/` (12.4, 9.0, 6.3, 4.9, 4.2 MB).
- Headless end-to-end tests already exist: the spines replay recorded model sessions with fake services and no live call. ia-spine 193 cases (69 MB), client-voice-spine 129 (51 MB), composition-spine 106, unit-outcome-spine 19 (77 MB), backlink-audit-spine 50 (12 MB, kept out of `hooks:selftest`), schema-spine 32; walk control: phase-advance-replays 64, phase-advance-decisions 138, lost-receipt-replay 37, fork-terminal-stop 30. Recordings are made by hand with `claude -p` capture scripts; no test runs a live model.
- Fakes present: DataForSEO runtime injector, fetch trap and shim, Cloudflare stub worker, wrangler kill shim, Chrome and Lighthouse shims, `session-trace` module mock.
- Pure text pins are small: about 35 files, 5.4k lines (14 markdown-only, 4 source-only, 13 both, 4 with absence checks, led by `removal-pins.test.ts`, 311 lines, whose header says behavior is proven elsewhere; checked). 541 files mix text asserts with real behavior (314k lines); the text share inside them is unknown. 13 `run-*-proof.ts` one-off runners, 11 run by nothing.
- Earlier charts `verify-speed`, `test-cost`, `suite-reshape`, `suite-regrowth` all kept every check and only made verify faster. None removed tests. This chart is the first that removes.

## Forks

### T1 · What counts as the kept end-to-end set?

- (a, rec) The existing spines are the set. Each spine keeps the cases that prove one important outcome of its walk (a finished phase's saved files and the stop or go decision), and cases that only re-check a detail another case covers go. No new spine except where an important outcome has none (named in the chart, operator confirms the list). Cost: a per-spine read of ~600 cases.
- (b) Write a new small headless test per blueprint family and retire the spines. Cost: new recordings, rework of walk-control replays that lean-walk-control needs.
- (c) Keep spines whole, cut only around them.
Evidence: practitioners-B P1 (Vaccari: customer tests primary, "not always end-to-end"), P2 (Broadbent: keep tests that check a decided rule, drop snapshots of earlier output).

### T2 · Who decides which of the 541 mixed files and ~600 spine cases go?

- (a, rec) A model reads each area against one rule (keep a test that checks a decided rule or an outcome a user would notice; drop snapshots of earlier output, wording, and repeats of another test), with history as evidence: how often the test was edited versus how often its failure led to a real fix (`git log`, `verify-runs` failure names). The reason per removed test is recorded in the leaf. Classes approved once by the operator (5a style): pure text pins, removal pins, one-off proof runners, tests no script runs, double runs.
- (b) Script rule only (regex classes). Too coarse: the classifier mislabels Ajv contract tests as pins.
- (c) Operator approves every file. Too many.

### T3 · Big fixtures and recordings (map X5)

- (a, rec) Trim by script to the fields tests read (the DataForSEO answers first: 37 MB in five files), store identical files once, keep every walk-control replay until lean-walk-control lands, keep the capture scripts (bench needs `capture-website.ts`; `capture-seo-planning.ts` has no importer but is the re-record path). A recording is never re-recorded as a side effect.
- (b) Replace recordings with outcome goldens. Loses the replay that walk control needs.
- (c) Move recordings out of git. Adds a fetch step to every verify.

### T4 · Merge verify reds

- (a, rec) Target the browser, local-server and site-build tests that dominate first reds and the slowest list: each either proves an outcome no spine proves (kept, made stable at its cause) or goes. Rescued-by-rerun names (52 of 114) are flaky: each gets one cause fix or removal. Renderer versions leave verify (split 3a).
- (b) Only the class and fixture cuts; reds fall as a side effect.

### T5 · Wiring

- (a, rec) Tests found by folder under a few roots, one `bun test` per root plus the few non-bun runners; remove double runs; `verify-aliases` and package-reading tests shrink to what akrogon reads (`checks`, `merge_checks`, `rerun`).
- (b) Keep named scripts, drop dead ones.

### T6 · Digital twins

- (a, rec) None new in this chart. Existing fakes cover the services tests reach. A twin is added only when a kept end-to-end test needs a stateful service it cannot fake now (later candidates: Formspark, portal after N8, per practitioners-C-2).
- (b) Build twins for Cloudflare and Google now. Large API surface, drift risk (P6 MockBench).

### T7 · Regrowth

- (a, rec) A merge-verify time budget measured on this host (practitioners-B P3: whole suite under a fixed time) recorded as the target, plus a rule that a new test names the outcome it proves. The rule lives in akrogon's standing design and plan/check skills: a seed there (8a). No new blocking check here.
- (b) A blocking count or time gate in verify. Contradicts 4a (stops work on a number).

## Pitfalls

- A cut test was the only guard of a behavior. Removed by: each removed class names what still catches the failure; a sample of removed tests gets a deliberate break run against the remaining suite.
- Walk-control replays cut before the rebuild. Removed by: T3a keeps them.
- Bench breaks (`session-trace.ts`, capture scripts). Removed by: keep or move with bench.
- Trimmed fixture changes a replay result silently. Removed by: trim script runs the spine before and after and compares outcomes.
- Agents delete or weaken tests to go green later (P4, Vaccari). Removed by: the reason record per removed test, reviewed at check.

## Questions the forks do not ask

- How many leaves: one per area (hooks, skills, workflow, satellite) running side by side, or one per fork?
- Does `framework:rerun` hide real reds? 52 rescues suggest it mostly hides flakes.
