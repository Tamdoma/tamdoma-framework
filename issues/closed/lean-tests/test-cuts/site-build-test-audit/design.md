# Design: site-build-test-audit

## Binding decisions, verbatim

### Signposts (issues/chart/lean-tests/forks/signposts.md, verbatim copy of issues/chart/framework-lean/forks/signposts.md)

#### Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

Signposts locks carried by every fork (chart text): 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests, deterministic tests only for objective things, kept to a minimum); 8a: akrogon changes are seeds only. Split 3a: renderer versions out of verify, renderers and pins stay. Twelfth message: digital twins "only when needed so tokens aren't wasted for non-important things".

N5 correction (forks/signposts.md, 2026-12-04, operator "3a"): deleted tests and fixtures may go out with the normal automatic release as each lean-tests leaf merges.

### How tests are cut (issues/chart/lean-tests/forks/cut-rule.md)

#### Taken

- 2026-12-04, operator, round 4: "1 - check with consultants on how to get that done. Always check with consultants when we're charting today | 2 - check with consultants |"
  - Not yet taken: both questions go to B and C for how to get them done (slots/cut-brief.md), then return to the operator.
- 2026-12-04, operator, round 4b: "1a | 2a | 3a - focus on removing garbage."
  - 1a: two steps. Step 1, one leaf alone: delete the script-decided classes (wording and source-shape pins with no source import and no spawn, `run-*-proof.ts`, tests no script runs, tests of deleted parts, self-tests rerunning a verified `bun test`, double runs), with risk-flagged files moved to step 2, a seeded 10-file label sample per class, and one operator approval of predicates, counts and samples at handoff. Step 2: every mixed file audited area by area in parallel leaves under the script sort (catchers, spines, walk-control replays, step-bench files and the renderer sweep protected; rescued tests first; often-changed never-red next), verdict per test case with a reason code, a second agent against each delete, a planted defect proving a named catcher for every redundancy claim and for every risk-area delete, a yield report after wave 1. Foreclosed: 1b (classes only).
  - 2a: walk-control hook unit tests wait for lean-walk-control, and tests of N1-pending blueprints wait for the N1 marks. Foreclosed: 2b.
  - 3a: whole test cases are judged; a test whose asserts are all text checks goes; a text assert inside a behavior test stays. The operator's emphasis: "focus on removing garbage". Foreclosed: 3b (strip single text asserts).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 1a (D2): the "no source import, no spawn" predicate nominates wording and source-shape pins; a file that checks a real file exists, parses JSON or YAML, imports a `.json` file or computes a hash leaves the class for the case audit. Reason: `design-satellite-homepage/test/vendored-skill.test.ts` matched the predicate and its license case fails when only `LICENSE.txt` is removed. Effect (B rerun): step 1 deletes about 37 files.
  - Correction to 1a (D4): a `run-*-proof.ts` runner that a kept recording's stamp names as its capture command, or that a kept test imports, stays outside verify until that recording retires; the `cheap` no-proof check passes exactly those and fails any other. Reason: `fixtures/outcome-spine/stage-7/meta.json` names `run-excluded-worker-proof.ts` as its capture command.
  - Recorded with the correction (B2, B3): runner double runs are audit verdicts in the leaf owning the hooks hygiene test that holds the second run, with that hygiene case protected; the class leaf deletes whole files with their own script lines only.

### Heavy and flaky tests, renderers and emdash (issues/chart/lean-tests/forks/flaky.md)

#### Taken

- 2026-12-04, operator: "1a | 2 - check them as well, we need a detailed test and removal of all the crap that's redundant | 3a |"
  - 1a: each rescued test once: deleted under the cut rule when a kept end-to-end test already proves its outcome, else one cause fix; surviving browser, server and build tests run in one group one at a time; the rerun stays during the cuts; success is the rescued share falling. Reason: retries hide failures (GitLab 623095, Rocky Warren), and quarantine lets them pile up. Foreclosed: 1b (quarantine lane), 1c (serial only).
  - 2: A's reading: emdash tests are not parked out of verify; they get the same detailed check as 1a, test by test: redundant ones removed, flaky ones fixed at the cause, the rest stay in verify. N1 can still remove emdash as a whole later. Foreclosed: 2a (out of default verify pending N1), 2b (one smoke only).
  - 3a: a small `verify-aliases` unlock first, then merge verify runs the frozen renderer version sweep only when `renderers/` or the Bun version changes, never skipping when it cannot tell what changed; the newest version stays in the satellite end-to-end test. Foreclosed: 3b (manual only).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (D1): the frozen renderer sweep runs when the diff from the merge base touches `renderers/`, the expectation files or anything in the import closure of `record-expectations.ts` (computed by the trigger, no hand list, B6), when the running Bun is missing from a version's `runtimes.json`, or when the base is unset or the diff fails. Reason: commit 1aceeb0dc7 (2026-11-04) restored 1.12.x coverage touching only `record-expectations.ts` and two expectation files; the earlier rule would have skipped it.
  - Correction to 1a (T1): success is read from first-run red, final red and red rescued by rerun over the same merge population and windows as `issues/chart/lean-scoreboard/baseline/fix-loop.md`, as a door step after the epic lands, reported unmeasured until a comparable window exists. Reason: a rescue turning into a steady failure lowers the rescued share without fixing anything.

### Fixtures and recordings (issues/chart/lean-tests/forks/fixtures.md)

#### Taken

- 2026-12-04, operator: "1a | 2a | 3 - This is only for testing files, but not for the assets that we build and deploy with. Am I correct? So, this doesn't count videos, images, etc." A answered: yes, only test-data folders count; built and deployed assets (`renderers/`, site images, video) do not; the two big images inside test folders (9.9 MB social-limit image, 20 MB emdash image) are made at run time. Operator then: "3a".
  - 1a: deep trim: unread PNGs, identical copies, transcripts no kept test reads and the 20 MB emdash image go; kept transcripts are stripped to compact tool-event files; service answers and crawl CSVs keep only the rows tests read; walk-control replays and step-bench seeds stay. About 312 MB to 15-25 MB. Each trim proves safe: same passing tests and `expect` counts, the spine's planted defect still caught, consuming scripts write the same output. Recording rules as agreed in Findings. Reason: "focus on removing garbage" (cut-rule reply), Chronicle (compact envelopes caught 100% of mutants, full replays 0%). Foreclosed: 1b (moderate trim).
  - 2a: each trim runs in the leaf that owns the folder: spine trims in the kept-set spine leaves, orphans with their deleted tests in the cut-rule leaves, service answers in the integrations area leaf. Reason: each folder handled once, no leaf clashes. Foreclosed: 2b (one fixtures leaf).
  - 3a: `cheap` fails any tracked test-data file (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`) over 512 KB; the 5 `unit-outcome` walk-control transcripts are listed until lean-walk-control; the check lands in the collapse leaf after the trims; no total cap. Reason: largest kept file after the trims is about 449 KB. Foreclosed: 3b (4 MB then 1 MB).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 1a (D3): the 470 PNGs named by the four `unit-outcome/rendered-review/*/recording/seeded-files.json` manifests stay until lean-walk-control; the other 470 byte copies go after a deletion run shows no test reads them. The spine criterion reads "no file that no manifest names and no test reads" for that folder (B7, D R2). Reason: the replay hashes each named PNG by path; hiding one `404-1440.png` turns the nav-wrap case red. Effect: `unit-outcome` keeps at least 32.1 MB until lean-walk-control, so the total is reported as measured, not held to 15-25 MB.
  - Recorded with the correction (B5): each kept recording carries model, date, commit and capture command in whichever stamp file it already has (`meta.json`, `evidence.json` or `PROVENANCE.md`); no single schema and no hand-patching; the prep validator over committed inputs at spine start stays.

- 2026-12-04, operator correction at the leaf review (forks/split.md "#### Leaf review", reply "1a | 2a | 3a | 4a"), 3a: the 512 KB check counts tracked test-data files only, not test source code and not `issues/`; the exception list holds the walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader, until those charts.

### Test wiring (issues/chart/lean-tests/forks/wiring.md)

#### Taken

- 2026-12-04, operator: "1a | 2a | 3a"
  - 1a: a small `verify-aliases` unlock first (so the renderer sweep can leave default verify), the cut leaves next, each removing its own script lines, one collapse leaf last that rewires what survives into a few folder roots, one serial group, the custom-runner list and the path-triggered renderer sweep. Reason: collapsing first would rewire about 200 scripts the cuts then delete. Foreclosed: 1b (collapse first), 1c (no collapse).
  - 2a: custom runners (126 of 208 verify commands) are judged in their area leaves with the cut-rule reason codes; survivors are not rewritten and run as one list. Reason: closes B's gap without rewriting working scripts. Foreclosed: 2b (convert to `bun test`).
  - 3a: the collapse leaf replaces `verify-aliases.test.ts` with a short wiring check in `cheap` (every tracked test file in exactly one root, serial list or on-demand list; each root ran more than zero tests); staged-runner behavior cases stay. Reason: the old file is mostly wording pins (4a). Foreclosed: 3b (keep and trim).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (T2): the `cheap` wiring check checks static ownership only (every tracked test file in exactly one root, serial list or on-demand list); "each root ran more than zero tests" comes from Bun's own exit on zero matches during the merge run, with no `--pass-with-no-tests` anywhere. Reason: a leaf running only `cheap` cannot attest that merge roots ran, and running roots twice adds time.
  - 3a (M1): test and fixture deletions ship with the normal automatic release as each leaf merges (N5 correction in forks/signposts.md).

- 2026-12-04, operator correction at the leaf review (forks/split.md "#### Leaf review", reply "1a | 2a | 3a | 4a"), 2a: correction to T2: Bun fails a root matching no file but passes a matching file holding no test; the guarantee is narrowed to that, and `verify-root-collapse` records once from a full run that every root executed a non-skipped case.

### Kept end-to-end set and twins (issues/chart/lean-tests/forks/kept-set.md)

#### Taken

- 2026-12-04, operator: "1a | 2a"
  - 1a: the kept set is the existing spines trimmed to their important outcomes, plus one new technical-SEO spine built in this chart. The whole-blueprint walk is not built here: it becomes the first leaf of lean-walk-control, the acceptance test that rebuild runs against. Each new test is shown to fail on a deliberately broken copy before it counts. Reason: SEO fix (11 to 15 clients) has no end-to-end check today, and a walk test built before the walk-control rebuild would be reworked by it (B and C, R8). Foreclosed: 1b (build the walk here), 1c (no new tests).
  - 2a: no new digital twin. The unwired Formspark proof runner and its five check-formspark tests go under the cut rule. A portal fake waits for N8 in lean-deliverable-record. Reason: every service the tests reach is already faked or recorded, and agent-built fakes drift (MockBench). Foreclosed: 2b (Formspark fake now).

- 2026-12-04, operator correction at the leaf review (forks/split.md "#### Leaf review", reply "1a | 2a | 3a | 4a"), 1a: the new technical-SEO spine covers the audit side only (crawl ingest, findings, remediation plan over committed recordings); the website fix path has no recorded approved and applied case (slots/tseo-probe-D.md) and goes to lean-website-blueprint.

### Stopping regrowth (issues/chart/lean-tests/forks/regrowth.md)

#### Taken

- 2026-12-04, operator: "1a - We need to do everything possible so that Akrogon does not build and stack test upon test upon test. So do even more research on this, more recent research on how to eliminate the amount of tests. I like this research from this guy where he cut the tests from 6000 to 63. Explore these options and we need to make it the core part of Akrogon. | 2a |"
  - 1a: file K1 to K4 into akrogon now, and make "no test stacking" a core akrogon rule, not a side rule. The operator asked for more recent research on cutting test counts, starting from Schmalbach (P3); the seed text waits on that research (research pending, see below).
  - 2a: framework side keeps a short named list of kept end-to-end tests (a new one is a chart decision), two objective checks in `cheap` (no `run-*-proof.ts`, no single fixture file over a size set in the fixtures fork), and a recorded merge-verify time target with no gate. Foreclosed: 2b (time gate), 2c (list only).
- 2026-12-04, operator (added during the research): "In fact, we also need to seed into Acrobat the fact that we want to do E2E tests like we are implementing them here. Small focused E2E tests always beat unit tests, especially for non-deterministic stuff when doing agentic engineering."
  - "Acrobat" is read as akrogon (voice transcription). Adds K5: akrogon's default proof for a leaf is a small focused headless end-to-end test like this chart's kept set (recorded model answers, fake services, seconds to run), not unit tests; unit tests only for objective checks. Folded into the seed text with K1 to K4 after the research.
- 2026-12-04, operator, round 2b: "1a | 2b - we need to make sure this is tested e2e small scale, so we stop the agents from creating tests uncontrollably | 3a"
  - 1a: a fixed bug gets no new test file by default. The red-before, green-after run is kept as the record; a lasting check joins a kept end-to-end test as a step; a new file only with a run showing the kept tests stay green under that bug. Foreclosed: 1b (one small test per bug).
  - 2b: akrogon's planner keeps the keep-or-not decision, under the new proof order (record, kept end-to-end test that already catches it, a step added to a kept end-to-end test, a new file only for an objective check with its gap shown by a run). A's reading of the added words: the rule itself is proven by a small end-to-end test in akrogon: a scripted leaf runs through the lifecycle and shows the gate and the proof order stop a needless new test file, and let one through for an objective gap. The objective part (the `Test-Change` gate on an added file) runs as a deterministic end-to-end case; the planner's choice is a model choice, proven by a recorded run read by the reviewing seat (standing-design model-choice line). Foreclosed: 2a (the chart decides each permanent test).
  - 3a: three seeds: SD1 the core proof rule (K1, K2, K5, the gate change, and its small end-to-end proof), SD2 counts on verify rows (files, cases, test lines, recorded never gated), SD3 one seed per rerun-rescued test and `akrogon flaky --since`. Each seed's Operator decision section holds only the operator's words; the research goes in a background section marked proposed, not decided. Foreclosed: 3b (two seeds).
- 2026-12-04, operator, reading of the 2b words: "1a |"
  - The Done when line means the brake itself is tested: akrogon gets one small end-to-end test that runs a sample leaf and shows the planner reusing an existing test (a record or a kept-test step) instead of adding a needless new file; the deterministic part checks the added-file `Test-Change` demand. Foreclosed: 1b (no test of the rule), 1c (both).
- Filed 2026-12-04 by seed-issue (routed to Tamdoma/akrogon by the owner test): SD1 Tamdoma/akrogon#187 (core proof rule, K1 K2 K5, Done when 1a), SD2 Tamdoma/akrogon#188 (counts on verify rows), SD3 Tamdoma/akrogon#189 (rescue seeds, `flaky --since`). Bodies: slots/seeds-draft.md.

### Leaf split (issues/chart/lean-tests/forks/split.md)

#### Taken

- 2026-12-04, operator: "1a | 2a | 3a"
  - 1a: B's 22 leaves, with the merged corrections (split-merged.md "After rebuttals"). Reason: each spine trim is an independent outcome, an audit leaf waits only on the spine it cites, and each audit stays reviewable. Foreclosed: 1b.
  - 2a: the 3 data-led-pr-campaign tests wait for N1 with `test-audit-live-site` and `test-audit-journey-strategy`. Foreclosed: 2b.
  - 3a: the operator approves the step-1 class package: P1 17 files (967 lines), P2 4 files (1,816 lines), P3 14 files, predicates and samples as recorded in split-rebuttal-B.md part 2; the leaf reruns the script on its head and deletes only approved members. Foreclosed: 3b.

#### Handoff review

- 2026-12-04, operator: "1a | 2a | 3b | 4a"
  - 1a: hand off the 22 leaves; A drafts every contract, B, C and D review, then the write.
  - 2a: no `slots:` block; repo default seats.
  - 3b: Tamdoma/tamdoma-framework#1015 (framework:rerun exits on a `suite > (unnamed)` setup failure) is fixed in `verify-root-collapse`, which also edits `rerun-named-failures.ts`; completion owner is issue `test-wiring`, every leaf under it carries the identity in `sources`; the seed's lesson `learnings/history/2026-12-04-rerun-unnamed-setup.md` is retired by `verify-root-collapse`.
  - 4a: retry consultant C for the leaf review.

#### Leaf review

- Reviews: slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md; probe slots/tseo-probe-D.md (log direct/check-tseo-probe-1796389757966-470536.log). All agreed fixes applied to the drafts.
- 2026-12-04, operator: "1a | 2a | 3a | 4a"
  - 1a: correction to kept-set 1a: the new technical-SEO spine covers the audit side only (crawl ingest, findings, remediation plan over committed recordings); the website fix path (approval, apply, remediation check) has no recorded case and goes to lean-website-blueprint as intake. Foreclosed: 1b (paid fix recording and driver now), 1c (no new spine).
  - 2a: correction to wiring T2: Bun fails a root matching no file but passes a matching file with no test (D); the guarantee is narrowed to that, and `verify-root-collapse` records once from a full run that every root executed a non-skipped case. Foreclosed: 2b (permanent per-file test check).
  - 3a: correction to fixtures 3a scope: the 512 KB check counts tracked test-data files only, not test source code and not `issues/`; the exception list holds the walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader, until those charts. Foreclosed: 3b (count test code).
  - 4a: A committed the #1015 lesson line and `learnings/history/2026-12-04-rerun-unnamed-setup.md` on local main as 9e0b7d8aa7 (no other change staged; the other uncommitted lesson left alone).

Excluded as not this leaf's: none.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Deletion follows standing design: a false or outdated expectation goes with its reason; a duplicate goes only after naming the test that still catches the same bug, shown by a planted defect in a scratch worktree; a batch of deletions is judged as a batch; a test guarding a real past regression stays. Verdicts on whether a test is redundant are the model's choice: the worker decides on the file, its history and the plant output, records verdict, reason code and evidence in the implementation report, and the reviewing seat reads them. No new test is written to prove an absence; every proof is a record (signposts 3a, akrogon #187 unlanded).

## Leaf architecture

Owned: the files listed below, the fixtures they alone read, the shared fixture folders assigned in this leaf's brief, and the `package.json` lines that run only them or the custom runners whose script path lies in these folders, minus the exclusions. A file outside the list is not edited, except the test helper or product source lines a recorded A5 cause fix changes, the lane token of a deleted script line, and a `run-*-proof.ts` runner whose last reading test this leaf deletes (when no stamp names it).

Shared fixture rule (B A-3, C): a test-data folder read by tests of several leaves is trimmed only by the leaf it is assigned to here or in another audit design; that leaf's deletion run covers every reader, wait-bucket tests included, and every reader keeps the same output. A file over 512 KB that cannot be trimmed with every reader passing, and whose remaining reader waits for lean-walk-control or N1, is reported to `verify-root-collapse` for its exception list with that reader named.

Before a script line goes, grep tracked tests for its name; a reader in another leaf's list means the line stays for `verify-root-collapse` (B A-5).

Order: files flagged R, then files changed five or more times in 30 days and never red, then the rest. History sets order and protection, never the reason for a delete.

Open for the plan: worker batch size (8 to 25 files per worker) and wave split.

Exclusions: walk-control hook tests (wait for lean-walk-control), tests of N1-pending blueprints (`test-audit-live-site`, `test-audit-journey-strategy`, `workspaces/seo/data-led-pr-campaign`), the class-leaf files, the kept spines (their own leaves), script collapse and the serial group (`verify-root-collapse` decides serial members by script: a surviving test that starts a browser, a server or a build), production modules named `*.spec.ts` (`dev-build-emdash/scripts/freeze-check.spec.ts`). Excluded double-run line (owned by `hook-lane-test-audit`): `test:script-execution-gate`.

### Owned test files (main a68771f027, 90 files, 16143 lines)

Flags: R<n> rescued by rerun n times since 2026-11-12 (first), C caught a real defect (protected), U run by no script.

- `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` (1208 lines, 67 cases)
- `.claude/skills/arch-create-analytics-config/test/click-selector.test.ts` (336 lines, 9 cases)
- `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` (395 lines, 4 cases)
- `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` (206 lines, 8 cases)
- `.claude/skills/design-bootstrap-image-slots/test/compositions.test.js` (46 lines, 1 cases)
- `.claude/skills/design-bootstrap-image-slots/test/golden-fixtures.test.js` (27 lines, 1 cases)
- `.claude/skills/design-bootstrap-image-slots/test/manifest-validator.test.js` (62 lines, 3 cases)
- `.claude/skills/design-bootstrap-image-slots/test/missing-version-json.test.js` (21 lines, 1 cases)
- `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` (457 lines, 20 cases)
- `.claude/skills/design-bootstrap-image-slots/test/primitives.test.js` (28 lines, 3 cases)
- `.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js` (51 lines, 4 cases)
- `.claude/skills/design-bootstrap-image-slots/test/slot-plan-parity.test.js` (254 lines, 1 cases)
- `.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts` (110 lines, 4 cases)
- `.claude/skills/design-create-components/test/section-root-band.test.ts` (75 lines, 4 cases)
- `.claude/skills/design-create-compositions/test/action-function-regressions.test.ts` (45 lines, 1 cases)
- `.claude/skills/design-create-compositions/test/aggregation.test.ts` (87 lines, 2 cases)
- `.claude/skills/design-create-compositions/test/office-phone-set.test.ts` (76 lines, 2 cases)
- `.claude/skills/design-create-compositions/test/path-like-copy.test.ts` (56 lines, 2 cases)
- `.claude/skills/design-create-compositions/test/props-forms.test.ts` (56 lines, 2 cases)
- `.claude/skills/design-create-compositions/test/variant-component-lookup.test.ts` (66 lines, 5 cases)
- `.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts` (50 lines, 2 cases)
- `.claude/skills/design-create-mockup/test/refine-freshness.test.ts` (70 lines, 3 cases)
- `.claude/skills/design-create-mockup/test/variant-plan-runner.test.ts` (45 lines, 2 cases)
- `.claude/skills/dev-build-astro/kit/pattern-markdown-guard.test.ts` (33 lines, 3 cases)
- `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` (86 lines, 16 cases)
- `.claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts` (108 lines, 7 cases) U
- `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` (743 lines, 17 cases)
- `.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts` (438 lines, 3 cases)
- `.claude/skills/dev-build-astro/test/committed-site-env-migration.test.mjs` (116 lines, 4 cases)
- `.claude/skills/dev-build-astro/test/committed-site-env.test.mjs` (178 lines, 5 cases)
- `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (1253 lines, 29 cases)
- `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` (218 lines, 7 cases)
- `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` (83 lines, 3 cases)
- `.claude/skills/dev-build-astro/test/declared-surfaces/e2e.spec.ts` (242 lines, 5 cases) U
- `.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` (128 lines, 5 cases)
- `.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` (85 lines, 5 cases)
- `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (480 lines, 17 cases)
- `.claude/skills/dev-build-astro/test/ga4-click-binding/e2e/binding.spec.ts` (95 lines, 10 cases) U
- `.claude/skills/dev-build-astro/test/hero-small-h1/e2e/hero.spec.ts` (68 lines, 4 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/distinct-ga4.spec.ts` (64 lines, 2 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts` (128 lines, 4 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/formspark-wired.spec.ts` (140 lines, 3 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/owned-none.spec.ts` (56 lines, 2 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/shared-gtm-deferred.spec.ts` (34 lines, 1 cases) U
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/shared-gtm.spec.ts` (78 lines, 2 cases) U
- `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` (803 lines, 25 cases) C
- `.claude/skills/dev-build-astro/test/link-style-rule.test.ts` (82 lines, 5 cases)
- `.claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs` (58 lines, 0 cases)
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts` (211 lines, 9 cases) U
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mobile-nav.spec.ts` (176 lines, 7 cases) U
- `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/mpa.spec.ts` (273 lines, 1 cases) U
- `.claude/skills/dev-build-astro/test/mpa-navigation/run-meta.test.mjs` (64 lines, 0 cases) U
- `.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts` (24 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts` (54 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/offer-forms/reporting.test.ts` (46 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/offer-privacy/reporting.test.ts` (48 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/offer-reservation/reporting.test.ts` (47 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/offer-scoping/reporting.test.ts` (52 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts` (94 lines, 5 cases)
- `.claude/skills/dev-build-astro/test/scan-helpers-check2.test.js` (145 lines, 11 cases)
- `.claude/skills/dev-build-astro/test/scan-helpers-check5.test.js` (96 lines, 6 cases)
- `.claude/skills/dev-build-astro/test/scan-helpers-frontmatter.test.js` (47 lines, 6 cases)
- `.claude/skills/dev-build-astro/test/section-reader.test.ts` (229 lines, 12 cases) C
- `.claude/skills/dev-build-astro/test/site-url-env.test.mjs` (34 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/social-card.test.ts` (93 lines, 3 cases)
- `.claude/skills/dev-build-astro/test/social-image-base.test.ts` (28 lines, 1 cases)
- `.claude/skills/dev-build-astro/test/version-migration/helper-loading.test.mjs` (41 lines, 1 cases) U
- `.claude/skills/dev-build-astro/test/version-migration/lifecycle-events.test.mjs` (101 lines, 0 cases)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts` (102 lines, 3 cases)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` (179 lines, 3 cases)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (285 lines, 4 cases)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts` (73 lines, 1 cases)
- `.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts` (56 lines, 3 cases)
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts` (344 lines, 12 cases)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures-aggregation.test.ts` (44 lines, 2 cases)
- `.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts` (117 lines, 1 cases)
- `.claude/skills/test-verify/test/file-format-capture.test.ts` (31 lines, 2 cases)
- `.claude/skills/test-verify/test/file-url-lint.test.ts` (135 lines, 4 cases)
- `.claude/skills/test-verify/test/link-style-findings.test.ts` (99 lines, 1 cases)
- `.claude/skills/test-verify/test/meta-content-coverage.test.ts` (250 lines, 9 cases)
- `.claude/skills/test-verify/test/meta-discovery-runner.test.ts` (23 lines, 1 cases)
- `.claude/skills/test-verify/test/operator-dispositions.test.ts` (73 lines, 1 cases)
- `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` (812 lines, 12 cases)
- `.claude/skills/test-verify/test/site-capture-reuse.test.ts` (583 lines, 9 cases) C
- `.claude/skills/test-verify/test/site-capture.test.ts` (337 lines, 15 cases)
- `.claude/skills/test-verify/test/spaced-checkout.test.ts` (78 lines, 2 cases)
- `.claude/skills/test-verify/test/spec-contracts.test.ts` (164 lines, 23 cases)
- `.claude/skills/test-verify/test/storefront-capture-repairs.test.ts` (122 lines, 4 cases)
- `.claude/skills/test-verify/test/storefront-evidence.test.ts` (387 lines, 9 cases)
- `.claude/skills/test-verify/test/text-contrast-reuse.test.ts` (322 lines, 6 cases)
