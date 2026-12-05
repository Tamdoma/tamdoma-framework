# Map B: lean-tests

Slot B, 2026-12-03, commit 7277b65be1. Written blind: no other slot's map for this chart was read. Codes: F facts, D forks, O options, R pitfalls, PQ practitioner questions, S new sources, L leaves, G fog. Paths are relative to the framework repo unless they start with `AK/` (`/home/ivan/Work/infra/akrogon`).

Method: my own scripts over `issues/verify-runs.jsonl`, `issues/timings.jsonl`, `package.json` and the tracked test files, three Haiku read-only passes and one web research pass. Haiku claims I rely on were spot-checked on the cited lines unless marked otherwise.

## 1. The short version

- The suite is 935 test files and 12,364 cases. On 2026-08-01 it was 49 files. In the last 30 days 205 test files were added and 11 deleted (F1).
- 82% of test files (768 of 935) did not fail once in 1,942 recorded runs since 2026-11-12 (F6).
- Merge verify was red on first run 114 times in 235 runs. 46% of those reds passed on rerun (flaky). At least 20% were repaired by editing only a test or a fixture (stale pin). About 28% involved a source change (real or mixed) (F3, F4).
- The flaky reds sit in tests that start real servers, browsers or process trees. 42 of 52 rerun rescues touch those families (F5).
- The existing spine replays already are headless end-to-end tests. They run in seconds and cost no tokens. No test walks one whole blueprint through the real hooks (F8, F9).
- Regrowth has one cause: akrogon's rules write a test per done-criterion, adding a test needs no reason, and changing or deleting one needs a cited source. Five earlier charts cut time and kept every test (F11, F12).
- Tests and 257 MB of fixtures ship to every consumer repo. The release build drops only `issues` and two other paths (F14).

Recommended order: stop the flaky share (L1, L2), cut by class with a ledger (L3), assemble the kept end-to-end set (L4), shrink fixtures (L5), collapse the wiring last (L6). Seed the regrowth fixes into akrogon at the start (L7).

## 2. Facts

- F1 · Size and growth. `git ls-files '*.test.ts' | wc -l` gives 935: 433 under `.claude/skills`, 412 under `.claude/hooks/tests`, 40 workspaces, 25 integrations, 23 workflow. 395,221 lines of test code. Tracked `*.test.ts` files by date (Haiku, I re-ran 10-01 and now): 49 on 08-01, 51 on 09-01, 289 on 10-01, 730 on 11-01, 935 now. `test*` scripts: 41, 45, 78, 170, 188. Since 2026-11-03: 205 added, 11 deleted.
- F2 · Verify time. Merge verify wall time, 235 merge runs since 2026-11-23: median 447 s, p90 723 s (`issues/verify-runs.jsonl`, start to end). Over 30 days `issues/timings.jsonl` has 1,006 merge `verify` runs, median 573 s, 143.8 hours in total, 494 nonzero. Leaf `cheap` has a 22 to 23 s median.
- F3 · First-run reds split. Same window and method as `issues/chart/lean-scoreboard/baseline/fix-loop.py`: n=235, first-run red 114, rescued by rerun 52, final red 62. Rescued runs name 1 to 3 failing tests each (36 runs name one). Final-red runs: 29 name one test, 12 name 2-3, 13 name 4-10, 8 name more than 10.
- F4 · What repaired a final red. For each final-red run I took the same leaf's next merge run with a new tree and ran `git diff --name-only` between the two commits, ignoring `issues/`. 55 of 62 had such a run. 23 changed only test or fixture files. 30 changed both. 2 changed only source. The "both" group includes rebases (one diff has 338 files), so 23 is a floor for "the test was stale, the product was fine". Examples of the 23: `scratch-root-inventory.test.ts` (twice), `page-data-build-entry-docs.test.ts` ("offer lane byte-freeze ... blueprint is unchanged"), `test:renderer-expectations` on frozen versions 1.0.0 to 1.1.0, `hooks:verify-libraries` repaired by editing `context-loading-coverage.md`, "plumbing fixture outputs stay byte-identical to the recorded baseline".
- F5 · Where the flakes are. Rescued runs by failing file (name matched to file by test title): `dev-cf-workers-deploy/test/deploy-core.test.ts` 10 runs, `.claude/hooks/tests/unit-verdict-blocks.test.ts` 8, `dev-build-emdash` and `emdash-kit` tests 18, satellite-network chain tests 13, `dev-cf-pages-deploy` 8. 42 of 52 rescued runs touch the emdash, Cloudflare deploy or satellite families. These tests start local servers, Chromium or child process trees. The slowest tests are the same families: `chain-capture-private-browser.test.ts` 109 s, `network-plan.test.ts` 67 s, `emdash-kit/local-dev-deadline.test.ts` 66 s (median of the 20 slowest names over 60 green runs).
- F5b · Flakes are not caused by other runs on the machine. 220 of 235 merge verifies overlapped no other merge verify, and 28% of their non-final runs were still rescued by rerun. The cause sits inside one verify run: parallel lanes plus `bun test --parallel=8` over tests with real waits.
- F6 · Tests that ever failed. All failure names since 2026-11-12 (1,942 runs, 823 distinct names) map to 167 test files and 46 script-level names. 83 names did not match a file, so the true count is somewhat higher. Still, about 4 of 5 test files never went red.
- F7 · Classes, counted by script over tracked test files (heuristics, upper bounds):
  - 110 files read a framework `.md` file and assert on its text at least once per test. 36 of them run no code at all. The shared map gives 45 to 104.
  - 177 files hold cases named after a leaf's done-criterion ("criterion 3d: ...").
  - 250 files hash or byte-compare something. This mixes real contracts with byte-freeze pins.
  - 81 files start a server. 27 files launch a real browser, plus 21 Playwright specs (Haiku).
  - 37 `--self-test` flags in `package.json`, 22 `verify-*-fixtures*` files, 12 `run-*-proof.ts` runners (Haiku).
  - `.claude/hooks/tests/verify-aliases.test.ts` is 1,260 lines that test the wiring of the test scripts.
- F8 · Spine replays that exist (Haiku inventory, timings from `.claude/hooks/selftest-timings.json` dated Nov 25):
  - `phase-advance-replays.test.ts`: spawns the real hook entry points with JSON on stdin and the real `advance-phase`, `approve-checkpoint`, `enter-blueprint` CLIs. Payloads are built in the test, no recorded transcript. 13.6 s.
  - `client-voice-spine.test.ts`: recorded `claude -p` runs for research, website, pitch, satellite and review lanes replayed through real scripts. "Pure replay: no network and no claude spawn". 8.8 s. Fixture 51 MB.
  - `ia-spine.test.ts`: skill scripts and real DataForSEO commands over recorded API answers. Fixture 69 MB.
  - `composition-spine.test.ts` 1.3 s, `schema-spine.test.ts` 2.0 s, `backlink-audit-spine.test.ts` 1.7 s, `media-intake-spine.test.ts` 3.3 s, `csp-spine.test.ts` 3.9 s.
  - `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: "executes the satellite-network leaf end to end inside a synthesized project root", model steps copy recorded bytes. Runs in the cheap lane.
  - `dev-build-astro/test/thin-build.test.ts`: real build plus Chromium assertions.
  - `_shared/scripts/recording-replay.test.ts`: wrangler recordings replayed.
  - No test spawns a model CLI. No test in any lane needs live network or live credentials (Haiku, F6 of its report, not fully spot-checked).
- F9 · What has no end-to-end proof today. No hook-test spine claims a whole blueprint walk. Most own a subset of stages with stand-ins or `test.todo` (`composition-spine.test.ts:6-10`, `client-voice-spine.test.ts:4-6`, Haiku). `technical-seo-fix`, the second most used blueprint (shared map, 11 to 15 consumers), has recordings under `test-audit-technical-seo/kit/fixtures/recordings` but no spine. The host layer (Skill lane, the ten `!` page lines, forks) is proven only by paid runs.
- F10 · Fixtures. 257 MB under `.claude/hooks/tests/fixtures`. `unit-outcome` 77 MB (PNG 45 MB in 940 files), `ia-spine` 69 MB (five `keyword-ideas-*.json` answers total 37 MB), `client-voice-spine` 51 MB (transcripts 43 MB in 69 files), `backlink-audit-spine` 12 MB, `composition-spine` 8 MB. Recorded transcripts add up to about 89 MB. A re-record is slow: leaf checks named `wf-rec-buffalo` have a 1,507 s median (n=6) and single captures ran 2,536 to 3,863 s (`issues/timings.jsonl`).
- F11 · Why tests regrow (spot-checked):
  - `AK/skills/plan-issue/SKILL.md:55`: "A writes a test for each done-criterion no existing test or `checks` command already proves".
  - `AK/skills/check-issue/SKILL.md:53`: a done-criterion with no test blocks. Haiku quotes the same line: "A new test needs no cited source, and a change or deletion without a real cited source is a defect".
  - `AK/src/phase.ts:646-661`: the citation gate covers modified, deleted and type-changed test files, not added ones.
  - `verify-aliases.test.ts:708`: a new test file run by no verify step fails, so every new file joins merge verify.
- F12 · Earlier charts (Haiku read of `issues/chart/verify-speed`, `test-cost`, `suite-reshape`, `verify-revisit`, `suite-regrowth`). All five kept the lock "every check still runs" and rejected ceilings, budgets and cost tables. Green merge median went 4.1 min (10-30), 13.4 (11-20), 6.5 (11-24), 10 to 12 (12-01 to 12-03). Rules they left: `.claude/guides/testing.md` and the reached-once asserts in `verify-aliases.test.ts`. They stop duplicates and unwired files. Nothing limits count or time. Operator, 2026-10-13, on browser cost: "don't put any caps, it must not be the solution" (`issues/chart/test-cost/forks/browser-cost.md`).
- F13 · Renderer versions. `.claude/skills/dev-render-satellite/renderers` holds 52 version folders (1.0.0 to 1.19.0), 51 MB. The session says 26. Two loops touch every version: `test/record-expectations.ts:1101-1124` (script `test:renderer-expectations`, lane rest-d) and `test/site-address-binding.test.ts:441-449` (script `test:render-satellite`, core-lane-a).
- F14 · Tests ship. `.claude/skills/admin-factory-update/scripts/release-build.ts:15` drops only `issues`, one workflow file and `admin-factory-update/test/framework-history`. Every other test and fixture goes to consumers.
- F15 · What akrogon needs from the wiring. A check is a name mapped to one shell string, and the exit code is the verdict (`AK/src/verify.ts:853-869`). `rerun` is one command that reads `AKROGON_RERUN_NAMES`, at most 3 names, merge scope only (`AK/src/verify.ts:729-764`, `.claude/hooks/scripts/rerun-named-failures.ts:3-7`). Failure names are parsed from Bun's output. Nothing in akrogon needs 188 scripts or lanes.
- F16 · Outside services (Haiku). Every service is already offline in tests through an injected or patched `fetch`. A stateful Cloudflare fake exists: `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (wrangler stub, `state.json`, `controls.json`, `calls.jsonl`; header read by me). 6 test files use it and about 13 others patch `fetch` by hand. Miniflare runs in 3 tests. `issues/config.yaml` passes `GOOGLE_OAUTH_*` into checks, and no test uses them live.

## 3. Forks

### D1 · What "headless end-to-end" means here, and the kept set (brief Q1)

Three kinds of run exist:
- Kind 1, hook walk: real hook entry points and CLIs fed JSON, no model. Example `phase-advance-replays.test.ts`.
- Kind 2, lane replay: real skill scripts over one fixture client, with recorded model outputs copied in. Examples: the spines in F8.
- Kind 3, live thin run: real model, paid. The lean-scoreboard bench is this (3 jobs, 5 runs a side, once per chart that changes what a model reads).

Options:
- O1a · Kept set = today's spines, deduplicated. One per live blueprint family plus the walk-control replay. No new test.
- O1b (rec) · O1a plus one new Kind 1+2 test: a scripted worker walks one whole blueprint (the local-business website on one seed client) through the real pretool and posttool hooks and `advance-phase`, copying recorded outputs at each phase. It fills the gap in F9.
- O1c · Real `claude -p` pointed at a scripted fake model server, so the real host, Skill lane and hooks run with zero tokens (S7, S8 did this for their own harnesses).

Recommendation: O1b. Proposed kept set, each with its cost at verify:

| Code | Outcome proven | Test today | Time | Tokens |
|---|---|---|---|---|
| E1 | Walk control admits, records, advances | `phase-advance-replays`, `walk-gates-carry-phase` | 14 s | 0 |
| E2 | Website lane: research, IA, copy, composition, schema | `ia-spine`, `client-voice-spine`, `composition-spine`, `schema-spine`, one case each | about 15 s, `ia-spine` not timed | 0 |
| E3 | A built site renders in a browser | `thin-build` | not recorded alone | 0 |
| E4 | Technical SEO fix lane | none | gap | |
| E5 | Backlink audit analysis | `backlink-audit-spine` | 2 s | 0 |
| E6 | Satellite network lane | `run-fixture-network.ts` | inside the 23 s cheap lane | 0 |
| E7 | Deploy sequence against Cloudflare state | `network-deploy.test.ts` on `offline-cloudflare`, `recording-replay` | not recorded alone | 0 |
| E8 | Update reaches a consumer with local edits | `test:factory-update` | not recorded alone | 0 |
| E9 | Whole blueprint walk with phase advance | none | new, target under 60 s | 0 |

Cost of O1b: one leaf for E9, one for E4. A re-record costs 25 to 64 minutes of wall time per case (F10); tokens per recording are not recorded anywhere I found (G3). Kind 3 stays a record under 3a, never a verify member.

O1c is a spike, not a leaf yet (G1). It would prove the host layer at every merge for no tokens. It can break on each Claude Code release, so it would run pinned, like the bench.

What O1b could break later: with nine kept tests, a regression in a cold lane (pitch, journey audit, data-led PR) reaches a consumer first. That is acceptable only for blueprints marked freeze or delete under N1. Re-read the kept set when the N1 marks arrive.

### D2 · Recorded transcripts and big fixtures (brief Q2, shared map X5)

- O2a · Keep recordings, dedupe by script, trim, replace recorded service answers with seeded fakes (my earlier position).
- O2b · Trim to under 15 MB, one full replay per spine (C).
- O2c · Replace recordings with outcome-and-invariant goldens (A).
- O2d (rec) · One recorded case per spine, kept as a seed, with invariant assertions. In detail:
  1. One case per spine (C's shape). `ia-spine` keeps the buffalo case and drops the national and ecommerce phrase answers (38 MB under `phrases/`).
  2. Store what the next stage reads: the model's output files and the handoff. Drop a full `transcript*.jsonl` unless the test reads it. Today replay helpers read transcripts for the child tier check (`fixtures/client-voice-spine/replay.ts:10`), so each spine needs one look before its transcripts go.
  3. Assert facts with one right answer (file exists, parses against its schema, counts, ids match), not bytes (A's shape). The byte pins are what break on legitimate change: "leaves the committed fixture identical", "stay byte-identical to the recorded baseline" (F4).
  4. Trim service answers to the rows the test reads, by script. No DataForSEO twin (D6).
  5. Walk-control replays are untouched until lean-walk-control lands. `phase-advance-replays` builds its payloads in code, so it carries almost no bytes.

Keeping a recording honest when models change. A recording cannot be reproduced on a new model, and it should not try. It is a frozen input that proves our scripts between model calls (S2, S9, Block). So:
- Each recording keeps its stamp: model, effort, date, framework commit. `meta.json` already carries the model pin (`fixtures/ia-spine/seo-planning/*/meta.json`, Haiku).
- Verify never re-records. A re-record happens in the leaf that changes what the stage reads or writes (S4's rule), and the lean-scoreboard bench already runs the same capture scripts, so bench output can become the new recording at no extra paid run.
- A replay that no longer matches the code must fail loudly, not pass on stale data (S3: five cassettes passed after the request changed). Two skips exist today for stale recordings (`check-shape-inline-trace.test.ts:234`, `gate-receipts-live-replay.test.ts:101`, Haiku, not spot-checked). A skip on stale data is a green that proves nothing.
- Whether the model still produces usable output is proven by the Kind 3 run per chart (3a), not by verify.

Cost: one leaf per large fixture family (three: `unit-outcome`, `ia-spine`, `client-voice-spine`). Target under 30 MB total. The constraint files stay where they are: `session-trace.ts` has 91 importers, `capture-seo-planning.ts` is called only as a CLI string from `ia-spine/README.md`, `stages.json` and three `meta.json` files, `capture-website.ts` has 6 importers (Haiku). A fixture cut that deletes `ia-spine/seo-planning/` must keep the capture script and its `stages.json` row, or the bench job breaks.

### D3 · Classes cut by rule, and what stays (brief Q3)

Classes I would put to the operator for one approval each:

- C1 · Wording pins: a test whose assertions are on the text of a file a model reads. 36 clear files, up to 110 (F7).
- C2 · Source-shape pins: a regex over `.ts` source instead of running it (`learnings/LESSONS.md:173`).
- C3 · Byte-freeze pins on files that changes are allowed to change (blueprints, fixtures, docs). Not hashes that are a real contract.
- C4 · Tests of test wiring: `verify-aliases.test.ts`, `scratch-root-inventory.test.ts`, `context-loading-coverage.md` via `hooks:verify-libraries`. They go with the wiring (D4).
- C5 · Criterion proofs: cases named after one leaf's done-criterion (177 files). Under 3a these are records. Keep one only if it is the single proof of an outcome in the kept set.
- C6 · Self-tests and fixture verifiers that repeat a `bun test` on the same code (37 `--self-test` flags, 22 `verify-*-fixtures*` files).
- C7 · Proof runners and their checkers (12 `run-*-proof.ts`, `check-*-proof.test.ts`). These call paid sessions and are records.
- C8 · Tests of parts lean-removals deletes. They go in that chart, with the part.
- C9 · Frozen renderer versions (D5).

Stay, as objective checks: the three `tsc` projects, `lint`, `skills:scan`, `sections:scan`, schema conformance, `contracts:verify`, `integrations:verify`, the secret-env validators, and tests of the protection checks in N3 (identity, target, approval, secrets, write guards). Also stay: tests of faults that cannot be caused from outside a run. S11 names these as the reason a third of its deleted tests came back: crash and kill recovery, races, old data, security boundaries. Local examples: "a rerun after a killed writer at each write boundary recovers the same recorded plan", `test:version-migration`, `test:factory-update` history cases.

How a cut names what still catches the failure. One ledger file in the chart, one row per class, with a script-made file list:

`class | files | the failure it could catch | what still catches it | accepted gap`

"What still catches it" is a kept test name, `tsc`, a schema, or a 3a record. "Accepted gap" is allowed and must be written out. For C1 the honest entry is: nothing deterministic catches a wording change, and the paired model run of the chart that edits the text does (3a level three).

Two guards against over-cutting, both from practitioners:
- Before each class lands, sample 10 files and ask the S11 question per file: which bug does this catch, and does a kept test fail for that bug? If more than 2 of 10 answer "none fails", the class rule is too wide and gets narrowed.
- Once the kept set stands, plant real defects: revert a sample of the 32 source-changing repairs from F4 and show the kept set goes red. This is a record, not a new test (P4 Tornhill, S9).

Options: O3a per-file review of all 935 (slow). O3b (rec) class rules with the ledger and the two guards. O3c delete everything outside the kept set and restore on pain (S11: a third comes back).

### D4 · Wiring (brief Q4)

- O4a · Keep named scripts and lanes, delete entries as tests go.
- O4b (rec) · Three roots found by folder or suffix, three commands: `verify:static` (types, lint, scans, schemas), `verify:tests` (one `bun test --isolate` over the kept deterministic tests), `verify:e2e` (the kept set, with server and browser tests in one serial group). `framework:verify` runs the three. `issues/config.yaml` keeps one `merge_checks` entry and one `rerun`.
- O4c · O4b now, before the cuts.

Recommendation: O4b, as the last leaf. Before the cuts it would mean rewiring 935 files twice. After the cuts, `verify-aliases.test.ts` (1,260 lines) and its rules have nothing to guard, because one glob cannot run a file twice or miss a new file. akrogon needs nothing more (F15). `rerun-named-failures.ts` becomes a few lines: it no longer has to find which script owns a title.

Things O4b must respect: `bun test <path>` without `./` is a name filter that runs zero tests and exits green (`learnings/LESSONS.md:48`), so each command must fail on zero tests. File-scoped runs share one process unless isolated (`LESSONS.md:81`, `:169`), so `--isolate` stays. `bunfig.toml` preloads `spec-sandbox-preload.ts` for every test.

A second step O4b makes possible: once the suite runs in a few minutes, the leaf can run the same command as the merge. Today the leaf runs only `cheap`, so every real break first shows at merge (about 28% of first-run reds). 4a keeps full verify at merge. Running it at the leaf too is an addition.

### D5 · Frozen renderer versions (split 3a)

Taken already: out of verify, renderers and pins stay. Open detail: what replaces the two loops in F13.

- O5a · Delete both loops and the 52 expectation files.
- O5b (rec) · Keep one on-demand script that runs both loops. Take it out of `framework:verify`. Run it only in a leaf that changes a file under `renderers/` or the pinned Bun version, as a named check in that leaf's plan. Verify keeps the tests of the newest version.
- O5c · A path-triggered check in akrogon config.

O5b costs one small leaf. The frozen files cannot change without a diff under `renderers/`, and the only other trigger is a runtime change. The count is 52, not 26 (F13). C's fog "pinned versions per consumer" is still open, so no version folder is deleted.

Wider fork: the same rule for any part marked "freeze" under N1 (for example emdash, shared map E5). Its tests leave verify and run only when its folder changes. Earlier charts foreclosed selection "by failure history or agent guess" (`issues/chart/test-cost/forks/always-floor.md:21`). A declared freeze mark is neither.

### D6 · Digital twins (brief Q6)

Starting fact: tests are already offline (F16). So a twin here does not remove live-service flakiness. It would only replace hand-patched `fetch` calls with one stateful fake. That pays where state across calls decides an important outcome.

| Service | Today | Position |
|---|---|---|
| Cloudflare | Stateful fake exists (`offline-cloudflare`), used by 6 files, about 13 others patch `fetch` | Make it the one Cloudflare fake (8a: one implementation per job). No new build. |
| DataForSEO | Injected `fetch`, 15 MB + 37 MB recorded answers | No twin. Stateless. Trim answers. |
| Google (GTM, GA4, PageSpeed) | Injected `fetch`, 1.3 MB fixtures | No twin. Live readback stays the outcome check under N6. |
| Formspark | Base URL injectable, 4 tests patch `fetch` | No twin now. Build one only if the E9 walk reaches form provisioning. |
| Portal | 3 tests patch `fetch`, no skill calls the bridge | After N8, with the new API. |
| Ahrefs | Global `fetch` patched, 7.1 MB recordings | No twin. |
| Browser | Real Chromium in 27 test files | Real browser stays for client-side proof (Albert's own reply says the same). Cut to the kept set, run serially. |
| Model | Recordings | The scripted worker of E9 is the model's stand-in. A fake model server is G1. |

Options: O6a no twins. O6b (rec) one existing fake promoted, nothing new until a kept walk needs it. O6c build twins for five services (shared map W3, my own earlier list).

I moved from O6c to O6b on the evidence: nothing in the lanes is live, and the twelfth message asks for twins only when needed. Drift is the standing risk of any fake (P6; S6). For Cloudflare the drift check exists in part: the wrangler recordings and `recording-capture.test.ts`. A re-capture against the real service is a live effect and needs the N6 grant.

Side finding: `issues/config.yaml` passes three Google OAuth secrets into every check and no test uses them (F16, G5).

### D7 · Stopping regrowth (brief Q7)

The earlier charts treated the symptom (minutes). The source is in akrogon's skills and gates (F11). Options:

- O7a · A hard cap in the repo (file count or seconds). Objective, so it fits the 4a rule. The operator rejected caps once (F12), about browser processes.
- O7b (rec) · Change what a leaf's proof is, in akrogon, and make the kept set a short named list here.
- O7c · Rely on the merge-cost duty in `testing.md`. It exists and the suite still doubled.

O7b in parts. Framework side (leaves here):
- The kept end-to-end tests live in one folder with a short list file. A new end-to-end test is a chart decision, not a leaf decision. This is a list, not a number.
- `.claude/guides/testing.md` states the proof rule in three lines: prove by a record first, extend a kept test second, add a file only for an objective check with one right answer.

akrogon side (seeds, per 8a):
- K1 · `plan-issue` and `check-issue`: a done-criterion is proven by a recorded run in the leaf's report by default. A permanent test is written only when the criterion is an objective check no kept test covers. This is 3a ("proofs are records, not new permanent tests") applied to the tool that writes the tests.
- K2 · Make the citation gate symmetric: an added test file needs a one-line reason naming the gap in the kept set, and a deletion listed in a chart's cut ledger needs no further source.
- K3 · Record per-script wall time and the test-file count in `verify-runs.jsonl`, and show both trends in `akrogon timing`. Today only the 20 slowest tests are kept (`AK/src/verify.ts:695-709`), so no one can say which lane is the long one.
- K4 · A rerun rescue files a seed for the named test. Today a rescue is silent unless someone runs `akrogon flaky`.
- K5 · Keep the reproduction-test rule for proven bugs, with one change: the reproduction joins an existing kept test file when one covers the area.

The fix-loop baseline already measures the result: first-run red, final red, rescued share.

What O7b could invite later: an agent may claim a record it did not produce. K1 should require the command and its output in the report, as this session's baseline files do.

## 4. Why merge verify is red half the time (brief Q5)

Of 114 first-run reds in the window (F3, F4):

| Share | Count | Kind | Evidence |
|---|---|---|---|
| 46% | 52 | Flaky: red, then green on rerun of the named tests | `rerun` field in `verify-runs.jsonl` |
| 20% or more | 23 | Stale test or fixture: repaired without touching source | diff to the next run |
| 28% | 32 | Real or mixed: repair touched source | diff to the next run |
| 6% | 7 | Unknown: no later run | |

Which leaf removes the most: the one that takes server, browser and process-tree tests out of the 8-way parallel pool and cuts them to the kept set (L2). 42 of 52 rescues touch those families (F5). The font-gate, capture and `test:variant-parity` entries in `akrogon flaky` belong to the same group: the font gate runs under `test:satellite-network`, capture is `.claude/workflow/scripts/capture-chain-evidence.ts:205` (`page.goto` with a 120 s timeout and no `waitUntil`, Haiku), and `test:variant-parity` launches Chromium and an HTTP server in a `--self-test` (`package.json:194`).

Second: the class cuts (L3) remove the stale-pin share. Third: running the full suite at the leaf (D4) moves real breaks out of the merge.

One flaky file does not fit the pattern: `unit-verdict-blocks.test.ts` is a hook test with 8 rescues on one case ("criterion 2 gateExcused arm"). I did not find the cause (G4).

The rerun hides the flaky share: 22% of merges pass only through it. Keep it during the cuts, record each rescue (K4), and judge the chart by the rescued share falling.

## 5. Questions a practitioner would ask

- PQ1 · Which tests ever made someone fix a real bug? (Broadbent, P2.) Here: 167 of 935 files failed at all in three weeks, and 23 of 55 final reds were fixed by editing the test (F4, F6). The list of files behind the 32 source-changing repairs is the "earned its place" list. It should be produced by script in L3.
- PQ2 · What can an end-to-end test not reach? (S11.) Faults injected from inside, old data, security boundaries, and checks an end-to-end test is too loose to notice. Those stay as deterministic tests (D3).
- PQ3 · Has the kept set been seen red? (Tornhill P4, S9.) Not yet. The planted-defect record in D3 answers it.
- PQ4 · Who may edit the kept tests? (Vaccari P1.) akrogon already locks tests after planning and demands a `Test-Change` trailer (`AK/skills/implement-issue/SKILL.md:63`). Keep that lock.
- PQ5 · What is the budget and who enforces it? (Schmalbach P3.) None exists and five charts refused one (F12). D7 proposes a named list instead of a number. If the operator wants a number, use seconds for full verify.
- PQ6 · What does a green replay prove after the model changes? Only our scripts between model calls (S2, S9). See D2.
- PQ7 · How do you know a fake still matches the real service? (P6, S5, S6.) By a capture against the real service on demand. See D6.

## 6. Pitfalls over the work's lifetime

- R1 · Over-deletion by class rule. S11 restored 1,395 of 2,769 deleted tests. Guard: the 10-file sample per class and the planted-defect record (D3).
- R2 · Stale recordings that pass. A replay stays green while the live walk has moved. Guard: fail on mismatch, re-record in the changing leaf, bench per chart (D2).
- R3 · Agents weaken the few tests that remain. With nine kept tests, one loosened assertion removes a large share of the proof. Guard: the existing test lock in akrogon, and expectations that state outcomes, not bytes.
- R4 · Walk-control replays cut too early. lean-walk-control (6a) rebuilds against "existing replays". `phase-advance-replays`, `walk-gates-carry-phase`, `lost-receipt-replay`, `pruned-child-replay` and `session-lease-replay` must be listed as untouchable in this chart's leaves until that chart closes.
- R5 · Bench breakage. A fixture cut under `ia-spine` or `client-voice-spine` removes a path the step-bench reads (D2). Each fixture leaf runs the bench's capture commands in dry mode, or names where they moved.
- R6 · New flakes from the wiring change. One process pool changes file order and timing (`LESSONS.md:81`). Earlier lane moves were kept "only if the merge verify is green and shorter" (`issues/chart/suite-reshape/forks/lanes.md:37`). Apply the same test to O4b.
- R7 · Zero-test green. A wrong glob runs nothing and passes (`LESSONS.md:48`). Each root command asserts a minimum count of tests run. That is a yes/no fact.
- R8 · Cold lanes lose cover. After the cut, a change to emdash or pitch has no test. Acceptable only with an N1 mark. Without marks, keep one replay per unmarked blueprint.
- R9 · Shipping. Tests and fixtures ship (F14), so consumers receive these deletions on `framework:update` (N5). 41 consumers carry no release marker (shared map). The test deletions should ride one release, not many small ones.
- R10 · Regrowth returns if K1 and K2 are seeded and never land. The kept-set list (D7) holds even then, and a new deterministic test still has no brake. Put the test-file count on the fix-loop scoreboard.
- R11 · Open work. Three walk-exits leaves sit in plan.synthesis (framework-lean intake). A class cut that deletes a test file they extend makes their plans stale. L3 checks open leaves' plans before each class lands.
- R12 · `.temp` holds 3,181 ignored `*.test.ts` copies (Haiku). A root glob names folders, never the repo root.

## 7. Practitioner research

Already in the session files: P1 to P8 (`practitioners-B.md`), sources 9 to 13 (`practitioners-C.md`), the twin fit list (`practitioners-C-2.md`). New for this chart, 2026-08-01 to 2026-12-03. A sub-agent opened each page through a fetch tool, so quotes are as the tool returned them. I re-opened S11 and the S2 abstract myself.

- S1 · Sachin Malhotra, Anthropic, "Agentic coding is straining CI", claude.com blog, 2026-09-14. CI volume rose 25x in six months and tests 10x. They kept the tests and built per-change selection. Flips: selection pays only when the suite is too big to run whole. Bears on D4, D7. He disagrees with the delete camp.
- S2 · Tisha Chawla, Susheem Koul (Microsoft), "Chronicle: Cut-Point Replay for Regression Testing of LLM Agents", arXiv 2609.20625, 2026-09-17. Abstract, checked: a run is recorded "at its non-deterministic boundaries as immutable envelopes"; "full replay issues zero model calls and is bit-stable across 20 repetitions". The sub-agent's claim about call-count mismatch flagging a re-record is not in the abstract. Bears on D2.
- S3 · pydantic-ai maintainers, issue #7178, 2026-08-05. Five cassettes kept passing after the request changed because matching ignored the body. Flips: strict matching makes every prompt edit a re-record. Bears on D2, R2.
- S4 · theycallmeswift/skills PR #52, 2026-10-11 (identity not verified). A cassette is re-recorded in the same PR that changes its skill, and a fake CLI is drift-checked against the real one. One small repo. Bears on D2, D6.
- S5 · Matthew Goldberg, AWS, "How we built the agents that built AWS Emulator", 2026-11-11: an agent-built emulator held to fidelity tests recorded against the real service. S6 · Ran Isenberg, 2026-11-12, used it: 6,908 open gap reports, "Keep your end-to-end tests as the final proof." Bear on D6, PQ7.
- S7 · cloudflare/agents PR #2505, 2026-10-06: a scripted Anthropic Messages fake. S8 · superdurable/dex PR #1647, 2026-11-11: a mock model API driving every CLI command, "Not part of default CI." Bear on O1c.
- S9 · Resham Joshi, "Anatomy of an Agent Harness", arXiv 2611.19960, 2026-11-15. Scripted provider for the bulk, planted one-line mistakes, "One small real run per family proves the real service and the model's habits." 1,126 test files in 242 to 261 s. Single author. Bears on D1, D2, PQ3.
- S10 · Xiong, Ge, Chen, Lou, arXiv 2610.04921, 2026-10-04, abstract only: model-dependent harness code is the least tested part of agent systems. Bears on F9.
- S11 · tuios maintainer, "Deleting two thirds of the unit tests, then putting a third back", tuios.dev, undated, events from 2026-09-25. Checked by me: 4,239 test functions cut to 1,470, then 1,395 restored. Rule kept: "A unit test is kept only when it catches a real bug the E2E suite misses." Restored because "Some faults cannot be caused from outside" and "Old data never reaches the E2E suite." Bears on D3, R1. The strongest caution against a pure class cut.
- S12 · togrue PR #99, 2026-11-22: mutation testing found 97 of 1,704 tests redundant. S13 · Thoughtworks Radar Vol. 35: mutation testing at Adopt, on changed code only. Together: a weak pruning tool, a fair quality guard. Bear on D3.
- S14 · PrimeIntellect prime-agent PR #3433, 2026-10-09: removed a golden system-prompt snapshot test, "exact wording coverage is intentionally relinquished." Bears on C1.

Agreement: recordings prove your code, not the model (S2, S9). Fakes drift and need a check against the real thing (S4, S5, S6, P6). Disagreement: keep and select (S1) versus delete (S11, P3). The flip is run time: under a few minutes nobody selects. On unit tests: Albert and Callaway dropped them, S11 put a third back, P2 found the level did not matter. The measured sources side with a thin kept layer chosen by what it catches.

Found nothing: an in-window source with a measured first-run red rate or flake share at agent volume (six searches: flaky tests with merge queue, quarantine, auto-retry, and named engineering blogs at Shopify, Uber, Datadog, Stripe, Airbnb, Sentry, PostHog, Vercel, Graphite). No source enforcing a time or count budget. No follow-up to the Sazabi deletion. No cost figure for building a twin. Out of window but on point: Clipboard, 2026-04-21, halved its end-to-end tests (174 to 87) and PRs hitting a flaky test fell "from 100% to under 15% in six weeks".

## 8. Leaves and order

- L1 · Frozen renderer loops out of verify (D5, O5b). Small, no judgment.
- L2 · Server, browser and process-tree tests: cut to the kept set and run serially. The largest red share (section 4).
- L3 · Class cuts C1 to C7 with the ledger, one class per leaf, each with the 10-file sample. C4 waits for L6.
- L4 · Kept set: E9 whole-blueprint walk and E4 technical SEO spine. Then the planted-defect record.
- L5 · Fixtures: `ia-spine` answers, `client-voice-spine` transcripts, `unit-outcome` images (D2). Bench commands checked in each.
- L6 · Wiring collapse to three roots, `verify-aliases.test.ts` deleted, leaf runs the merge command (D4).
- L7 · akrogon seeds K1 to K5, filed first.

Measure for the chart, from the fix-loop baseline: first-run red 48.5% (±6.4) and rescued share 22.1% (±5.3). A claim needs to fall outside the two-sample range, so first-run red below about 36% at similar n.

## 9. Fog

- G1 · Whether real `claude -p` can run a walk against a scripted fake model server (O1c). Unchecked. A half-day spike would settle it.
- G2 · Exact size of each class. My counts are regex heuristics. L3's script makes the real lists.
- G3 · Token cost of one re-record. `issues/token-ledger.yaml` records issue steps, not recordings.
- G4 · Cause of the `unit-verdict-blocks.test.ts` flake.
- G5 · Whether any leaf-level check needs the Google OAuth env in `issues/config.yaml`.
- G6 · Which `test:*` scripts consumers call. One test title reads "a consumer repo with no framework objects > test:satellite-content exits 0", so at least one script is meant to run there.
- G7 · Time of `ia-spine`, `thin-build`, `test:factory-update` and the deploy walk alone. No per-script timing is recorded (K3).
- G8 · The 83 failure names I could not map to a file, and the 7 final reds with no later run.

Not done: I ran no test, no verify lane and no paid model call. I did not read the other slots' maps for this chart. One Haiku pass ran a repo-wide grep that may have scanned `issues/chart/lean-tests/slots/`; it reports that it opened no output from it and re-ran with `issues` excluded.
