# Design: verify-scoped-collapse

Supersedes `verify-area-collapse` (unstarted, superseded 2026-12-06 by scoped-verify Taken Q3). Where the scoped-verify and technical-seo-cap entries below differ from earlier entries (lane-shape Q1 (a) heavy chain, merge-gate Taken Q2 full verify, regrowth 2a "counts, never gated", fixtures 3a for the four link CSVs, and the "no new permanent test file except" line), they win.

## Binding decisions, verbatim

### Wiring correction (issues/chart/lean-tests/forks/wiring.md `## Taken`, 2026-12-05)

- Correction 2026-12-05 (lane-shape Q1 (a), A under semi-autopilot after the operator chose V3, forks/lane-shape.md): 1a's "a few folder roots, one serial group, the custom-runner list" and 3a's roots read as area lanes: one light root per area over `./` folder prefixes; one heavy chain, the single `--sequential` member of `framework:verify:core`, whose direct children are one serial script per area holding that area's surviving tests that start a browser, a server or a build (chosen by script), one test at a time; each custom runner a direct member of core named for its area; `hooks:selftest` one member. Cuts still remove their own script lines, including a deleted file named in a serial script. Reason: V3 keys each direct child of core and of the one `--sequential` member inside it.

### Lane shape (issues/chart/lean-tests/forks/lane-shape.md)

#### Taken

- Taken 2026-12-05 by A (semi-autopilot; operator chose V3: "ok, yeah, let's go with v3"), after notes, merge and rebuttals (slots/lane-shape-B.md, -C.md, -D.md, -merged.md, -rebuttal-B.md, -C.md, -D.md) and the akrogon door's answers (t57w 2026-12-05: "V3 keys each direct child of the parallel core stage, and each direct child of the one '--sequential' member inside core (one nested level)"; "At about 1% pure-hook share, a hooks split is not worth it").
  - Q1 (a): supersede both. `verify-area-lanes` replaces `verify-lane-split`; `verify-area-collapse` replaces `verify-collapse` and is blocked by `verify-area-lanes`. Heavy tests (browser, server, build) sit in one named script per area, one test at a time inside it (flaky 1a), the area scripts chained in one `--sequential` member inside the parallel `framework:verify:core`, beside the light area roots (B R3, C: a top-level stage would add its time to core's and never run when core is red). Light tests sit in `./` folder-prefix area roots; no computed file lists (`rerun-named-failures.ts` `covers`). Custom runners join their area's lane. Wall time: before and after recorded end to end under the V1 quota, the 6-minute target named, no "lower" gate (B R1, C, D). The akrogon-review 2a shadow selector trial is gone. Reason: one serial group or one runner list is one V3 key that re-runs on 38% of lands before shared inputs (B), so V3 could not skip heavy areas on their own; both leaves are unstarted, so superseding costs no work.
  - Q2: nobody splits `hooks:selftest`; it stays one never-skipping member with its checkout guard and exclusions (B, C and D after rebuttal; t57w). Reason: the pure-hook subset is 27 to 40 files, about 5 s of 377 s recorded file time.
  - Dissent: D wanted the lane-split leaf to own a hooks classification (withdrawn in rebuttal); C asked for the heavy stage at top level (posed as an open question, settled by B R3).

### Merge gate (issues/chart/lean-tests/forks/merge-gate.md)

#### Taken

- Taken 2026-12-05 (operator, after "go" to 1d and the final check in slots/merge-gate-final-shape.md): "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent." Q1 O2: releases keep publishing on every push to main (wiring 3a stands). Q2: 1d is dropped; the full `framework:verify` stays at every merge, made cheaper by the akrogon door's charts verify-fixture-builds (V2, one build per test site per run) and verify-input-cache (V3, skip a lane whose declared inputs are unchanged since a green run; merge-run-shape answer (b)). Q3: the CPU cap is the akrogon door's V1 machine setting (`CPUQuota=1600%` on akrogon-land.slice); no framework process-cap leaf from this fork (a lane cap adds about 200 s unless the longest lane starts first, t57w). No leaves from this fork. akrogon-review 2a and the destination line "Full verify at merge stays" hold. Cleanup 2026-12-05 (operator: "scrap your plan and clean it up"): the akrogon-review 2a shadow selector trial pending step is removed; V3's shadow trial (log what it would skip, skip nothing) replaces it.

### Signposts (issues/chart/lean-tests/forks/signposts.md, verbatim copy of issues/chart/framework-lean/forks/signposts.md)

#### Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

Signposts locks carried by every fork (chart text): 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests, deterministic tests only for objective things, kept to a minimum); 8a: akrogon changes are seeds only. Split 3a: renderer versions out of verify, renderers and pins stay. Twelfth message: digital twins "only when needed so tokens aren't wasted for non-important things".

N5 correction (forks/signposts.md, 2026-12-04, operator "3a"): deleted tests and fixtures may go out with the normal automatic release as each lean-tests leaf merges.

### Heavy and flaky tests, renderers and emdash (issues/chart/lean-tests/forks/flaky.md)

#### Taken

- 2026-12-04, operator: "1a | 2 - check them as well, we need a detailed test and removal of all the crap that's redundant | 3a |"
  - 1a: each rescued test once: deleted under the cut rule when a kept end-to-end test already proves its outcome, else one cause fix; surviving browser, server and build tests run in one group one at a time; the rerun stays during the cuts; success is the rescued share falling. Reason: retries hide failures (GitLab 623095, Rocky Warren), and quarantine lets them pile up. Foreclosed: 1b (quarantine lane), 1c (serial only).
  - 2: A's reading: emdash tests are not parked out of verify; they get the same detailed check as 1a, test by test: redundant ones removed, flaky ones fixed at the cause, the rest stay in verify. N1 can still remove emdash as a whole later. Foreclosed: 2a (out of default verify pending N1), 2b (one smoke only).
  - 3a: a small `verify-aliases` unlock first, then merge verify runs the frozen renderer version sweep only when `renderers/` or the Bun version changes, never skipping when it cannot tell what changed; the newest version stays in the satellite end-to-end test. Foreclosed: 3b (manual only).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (D1): the frozen renderer sweep runs when the diff from the merge base touches `renderers/`, the expectation files or anything in the import closure of `record-expectations.ts` (computed by the trigger, no hand list, B6), when the running Bun is missing from a version's `runtimes.json`, or when the base is unset or the diff fails. Reason: commit 1aceeb0dc7 (2026-11-04) restored 1.12.x coverage touching only `record-expectations.ts` and two expectation files; the earlier rule would have skipped it.
  - Correction to 1a (T1): success is read from first-run red, final red and red rescued by rerun over the same merge population and windows as `issues/chart/lean-scoreboard/baseline/fix-loop.md`, as a door step after the epic lands, reported unmeasured until a comparable window exists. Reason: a rescue turning into a steady failure lowers the rescued share without fixing anything.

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

Excluded as not this leaf's: kept-set (which spines are kept and built is the kept-spines leaves' work; this issue only reads the named kept list).

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

This leaf proves mechanical behaviour, so each criterion is shown by the smallest run at the real boundary: a scratch copy of the tree with a planted change, the script exit and the printed line, recorded in the implementation report. No new permanent test file is added except the short wiring check and the two `cheap` brakes the binding decisions name (signposts 3a, regrowth 2a). A scripted check here decides only one-right-answer facts (a file is in exactly one list, a file size exceeds 512 KB, a runner is named as its capture command by a kept recording's stamp or imported by a kept test). A bug fix (#1015) shows its case red before and green after; new behaviour shows one deliberate break turning red.

### Re-handoff (issues/chart/lean-tests/forks/cut-rule.md `## Taken`, 2026-12-05 entries)

The 2026-12-05 keep rule, the supersede of the stopped audits and the 4a lane split bind this leaf: it consumes the `test-trim` leaves and `verify-area-lanes` in place of the retired audits, and N1 is closed (framework-lean semi-signposts Q2), so the size-check exception list waits on lean-walk-control only.


### Scoped verify (issues/chart/lean-tests/forks/scoped-verify.md)

#### Question

Operator, 2026-12-06, via watch t1xw, verbatim: "Lol, we shouldn't be even doing this ever unless we're changing something about the emdash, and the test should DEFINITELY not be a full rebuild of anything. This is just stupid." Then: "but this is across the board for all blueprintes. Make the c-framework check all these types of tests, we shouldn't have them at all! In fact, we shouldn't be testing the entire framework at all, but individual blueprints and maybe the entire workspace at the most. This is just crazy."

Then, in the door: "The tests should be small and nimble, testing key parts and components, not these slogs that slow the entire system down and eat tokens like crazy. This is NOT WHAT I WNAT!"

Then, in the door: "find the best possible solution to permamently getting rid of the testing slop that's been going on for too long. The consultants must find the permanent solution and make sure the tests no longer build up to this. No full rebuilds. The e2e tests happen only when we're doing something for the first time, and then the smaller tests keep the most crucial deterministic components safe."

This reopens merge-gate Taken Q2 (2026-12-05, "the full `framework:verify` stays at every merge") and the Destination line "Full verify at merge stays". The operator now says the opposite.

1. Which tests go?
   - (a) A's reading: repo-wide, every test case and runner that builds a site (`astro build`, an emdash conversion, a release or satellite render of a whole site), boots a dev or preview server, wrangler or workerd, or drives a browser. Kept spines are included: the kept-set and slow-tests spine exceptions end for a spine that does any of these. Script logic is tested on small inputs. An only-catcher of a P1-P11 row or a risk area (login and access, money and spend, data loss, outside service contract) gets a fast replacement in the same diff, shown red under a plant. An in-process mock HTTP server on port 0 that answers in well under a second is a test double, not a booted server, and may stay.
   - (b) Only tests over a time bound (the slow-tests rule as it stands).
2. What runs at merge?
   - (a) A's reading: framework-side, now. `framework:verify` keeps cheap (types, lint, schemas, protection checks) on every merge, then runs only the test lanes whose scope the change touches. A scope is one blueprint, skill or workspace folder. A lane runs when the diff from `AKROGON_BASE` touches a file in its folder or in its tests' import closure (the merged `renderer-sweep-gate.ts` pattern, no hand list). Shared roots (`.claude/hooks/`, `_shared/`, `.claude/workflow/`) run the lanes whose import closure holds a changed file. `package.json`, the lockfile, an unset base or a failed diff run every lane. akrogon is unchanged (it still runs the repo's merge checks). V3 (verify-input-cache) is no longer needed for the framework.
   - (b) The same scoping, built by the akrogon door as V3.
   - (c) Per workspace only, coarser.
3. Which leaves carry it?
   - (a) A's reading: the three unstarted `slow-case-cut-*` leaves are retired and re-cut by area under Q1's rule plus the 5 s rule. A new leaf builds the scope gate (Q2). `verify-area-lanes` and `verify-area-collapse` are re-read: with no heavy tests left, the heavy chain is empty and the area lanes become the scope units.

4. How does it stay gone for good (the operator's "permanently" and "no longer build up")?
   - (a) A's reading, to be beaten: four locks together. L1: an end-to-end run (build, boot, browser) is a one-time proof when something is built for the first time. The leaf runs it once through `akrogon run-check`, keeps the log in its report, and adds no test file for it. L2: what stays in the suite are small deterministic tests of the crucial components, on small inputs. L3: a cheap check fails any tracked test that builds a site, boots a server, wrangler or workerd, or launches a browser, by static scan of its imports and calls, so such a test cannot land again. L4: the same rule in akrogon's planning and implement skills (plan-issue, implement-issue, check-issue), so plans stop asking for them; filed to the akrogon door.
   - Find the best permanent shape. Say what each lock costs, what it misses, and how a person would get around it.

##### Challenge the operator (operator, in the door, 2026-12-06: "Make the consultants challenge me about this, but this is just crazy, why would the test rebuild everything from scratch every time, what's the point of that whole thing?")

- Argue the strongest case against Q1 (a) and Q2 (a), with evidence only: real defects that a full build, boot or browser test caught and a small-input test would have missed (failing titles in `issues/verify-runs.jsonl`, fix commits, lessons in `learnings/`), and real defects that reached main because a test of another blueprint did not run. Say how often each happened in the last 30 days, and what each defect would have cost if it shipped.
- Then say whether that case changes the pick, and if so the smallest shape that keeps the catch (for example one build run on a schedule or before a release, not on every merge).

##### Asked of B, C, D besides the picks

- An audit: per blueprint, skill and workspace, the count of test files and cases that build, boot or drive a browser, and their seconds in the latest green land log (`issues/verify-runs.jsonl` and its `check-verify-*.log`), plus the total CPU and wall time they cost a land.
- Which kept spines and which P1-P11 or risk-area only-catchers Q1 removes, and what fast replacement each needs.
- Whether Q2 can be built framework-side only, and what it does to V2 (verify-fixture-builds), V3 (verify-input-cache), `verify-area-lanes` and `verify-area-collapse`.

##### Carries

- forks/merge-gate.md Taken and corrections. forks/slow-tests.md Taken and correction. forks/kept-set.md. forks/lane-shape.md. forks/seat-full-verify.md. CHART.md Destination.
- `.claude/hooks/scripts/renderer-sweep-gate.ts` (merged leaf issues/open/lean-tests/test-wiring/renderer-sweep-trigger).
- issues/open/lean-tests/test-trim/: slow-case-cut-landed, -emdash, -satellite (unstarted), verify-area-lanes (check.fix), verify-area-collapse (plan.synthesis), the trim-area leaves.
- issues/chart/verify-fixture-builds/CHART.md (V2), issues/chart/verify-input-cache/CHART.md (V3).
- Locks: contracts not edited after handoff.

#### Taken

- Taken 2026-12-06 by A (semi-autopilot), carrying the operator's words above, after B, C, D (slots/scoped-verify-B.md, -C.md, -D.md). This corrects merge-gate Taken Q2 (2026-12-05) and the Destination line "Full verify at merge stays": every merge runs cheap plus the small tests that remain, never a site build, boot or browser run.
  - Q1: (a) plus the 5 s rule as a second net (B, D). No recurring test or runner, in cheap, core or on-demand suites, builds a site, boots a dev or preview server, wrangler or workerd, or drives a browser. Kept spines are included: the emdash spine, `thin-build.test.ts`, `run-fixture-network.ts` and the renderer sweep go whole, and the schema, composition, CSP and media-intake spines lose their build stages and keep fast stages on tiny recorded input (C, D F1). Any spine or runner of 5 s or more is cut to fast stages too (B), including factory-update's repeated release construction (D: tiny Git fixtures stay). In-process port-0 mock doubles that answer in well under a second stay. Each only-catcher of a P1-P11 row or risk area gets a fast replacement in the same diff, shown red under a plant (C and D list them). No nightly or pre-release rebuild (D): C's smoke is replaced by L1 below.
  - Q2: framework-side, cut first, then a scope gate in log-only mode (B, C guardrails, D). The gate in `run-verify-stages.ts` prints which area lanes it would skip, from `AKROGON_BASE`, following imports and spawned-script and file-path edges (C Guardrail 2, D). It runs everything on an empty, unset or failed diff and on akrogon's base-compare pass (C Guardrail 1), and on any change to `.claude/hooks/`, `_shared/`, `.claude/workflow/`, `package.json` or the lockfile (B). A lane starts skipping only after 50 lands with no wrong skip in the log (B). Rejected: switching the gate on now (B's replay: 40 of 60 failing tests skipped); V3 for the framework (C, D).
  - Q3: retire `slow-case-cut-landed` (stop its planning seat), `slow-case-cut-emdash` and `slow-case-cut-satellite`, and `rejects-swap-rest` (the landed run kept zero swaps, LESSONS.md:3). Hand off four area cut leaves under Q1 (C): emdash; astro and deploy; satellite (render, seo/satellite-network, satellite-network audit, satellite plan); hooks and shared (`.claude/hooks`, `_shared`, test-verify, design-impeccable, factory-update, lens connector). `verify-area-lanes` lands as it is (B, D: its area roots become the scope units; its heavy scripts empty out in the cuts). `verify-area-collapse` is superseded by `verify-scoped-collapse`, which wires flat area lanes with no heavy chain, the K1-K3 locks, the log-only gate and the #1015 rerun fix (C, D). V2 `emdash-shared-setup` and V3 `verify-lane-ledger` are retired by their owner, the akrogon door (B, C, D).
  - Q4, permanent: L1, an end-to-end run is a one-time proof, run once through `akrogon run-check` when a capability is first built, and again only when a leaf changes a tool that builds, boots or drives a browser, or bumps that toolchain (B). Its log stays in the leaf report, and no test file is added. L2, the suite keeps small deterministic tests of the crucial parts: the P rows and the four risk areas (B). Each new case names the wrong outcome it catches and the smallest input that shows it (D). K1, `run-verify-stages.ts` sets one flag under which the shared launchers (browser-owner, `startLocalEmDash`, the astro build wrapper) refuse to start, with stub `astro`, `wrangler`, `workerd` and `playwright` first on PATH (B, D). K2, one per-case timeout of 10 s in every lane, and cheap fails a higher `--timeout=`; custom runners run under `timeout` (B). K3, cheap fails when an area's test file or line count rises unless the same diff raises that area's committed number with a reason (B); this reverses regrowth's "counts, never gated", by the operator's "make sure the tests no longer build up". L4, akrogon's plan, implement and review skills carry L1 and L2, as an extension of Tamdoma/akrogon#187-#189 (B, D). Rejected: a static source scan as the lock (B, D: easy to get around).
- Correction 2026-12-06 by A after C's revised note (slots/scoped-verify-C.md Q4, L3b): K1 lives in the existing Bun test preload (`bunfig.toml` preload `spec-sandbox-preload.ts`), not only in `run-verify-stages.ts`, so it holds in every `bun test` run, seats included. Under it the stub `astro`, `wrangler`, `workerd`, `playwright`, `chromium`, `vite` and `lighthouse` commands come first on PATH and exit 1. K2 stays at 10 s (B: machine noise), not C's 5 s. L4 also replaces the live wording akrogon#187 left in the skills ("kept end-to-end test", the browser boundary, "tests guarding real past regressions stay"), per C; t126 filed it as Tamdoma/akrogon#194 (related #187-#189).

### Technical-SEO size cap (issues/chart/lean-tests/forks/technical-seo-cap.md)

#### Taken
- Taken 2026-12-06 by A (semi-autopilot; operator via watch t1xw: "technical seo spine failed, consult with c-framework and keep it moving"), after notes and merge (slots/technical-seo-cap-B.md, -C.md, -D.md, -merged.md).
  - Q1 (a): the watch runs the slot-less operator recovery `akrogon phase technical-seo-spine merge`. Exception, dated 2026-12-06 and temporary: `technical-seo-spine` criterion 3 is unmet for the four named link CSVs only, which are byte-identical to main. Every other owned file meets it. The exception ends when `technical-seo-fixture-gzip` lands. That new leaf is blocked by `technical-seo-spine` and `shared-workflow-trim-area` (M3: it edits the same readers after their cases are judged) and joins `verify-area-collapse` `blocked-by`. Reason: the reviewed trims (about 5.7 MB) land now, the repo grows by nothing, and no reviewed work is redone.
  - Q2 (i): `gzip -n -9` per file, unpacked only when tests or capture scripts stage a bundle. Product scripts, `manifest.json`, expected outputs and recording stamps stay unchanged. This saves about 6.9 MB in the checkout and release, not in git history. There is no history rewrite and no paid recapture.
  - Rejected: (b) redoes reviewed work; (c) breaks fixtures 3a; (ii) changes findings and orphans the paid recording's input.
- Correction 2026-12-06 (operator, relayed by the akrogon door t57w: "d3 - tell it what to do there", the door chose for the operator): Q1 now reads (c), a permanent exception. The four link CSVs (`.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` and `all_outlinks.csv`, and `.claude/hooks/tests/fixtures/technical-seo-crawl/mdconsultingny-com/crawls/2026.08.11.04.53.58/raw/all_inlinks.csv` and `all_outlinks.csv`) stay at their main bytes, over 512 KB, with no compact fixture and no reader change. Reason (t57w): they are byte-identical to main, so the repo does not grow, and they carry output rows that ingest emits; a compact form is new scope and risk to save about 7 MB. Q2 is void. `technical-seo-fixture-gzip` is retired (retired/technical-seo-fixture-gzip) and leaves `verify-area-collapse` `blocked-by`. `verify-area-collapse` criterion 5's exception list carries these four files, each with its readers (Carries list above), with no end date. This corrects fixtures 3a for these four files only.

## Leaf architecture

Owned:
- the `scripts` block of `package.json`;
- `.claude/hooks/tests/verify-aliases.test.ts`: its wiring cases are replaced by the wiring check, and it stays as the one test file holding the staged-runner cases (`:1049-1120` on main), where `verify-scope-gate` adds its cases (slots/scoped-leaf-review-B.md D11);
- the new wiring, size, proof-runner, K2 and K3 checks (paths under `.claude/`, open for the plan);
- the K3 reason files, one per leaf, in one folder under `.claude/` (open for the plan);
- the named kept-spine list (one file under `.claude/`), listing only spines that survive Q1, with their fast stages (slots/scoped-leaf-review-C.md item 7);
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` and the K1 stub commands it puts on PATH;
- the K1 launcher files and their refusal lines: `.claude/skills/_shared/libraries/browser-owner/index.mjs`, `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash`, `startProductionEmDash` at `:293`), the kit copy under `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` if it survives, and the astro build wrapper (`.claude/skills/dev-build-astro/scripts/build-entry.ts` by this chart's read; the plan confirms it from callers);
- `.claude/hooks/scripts/run-verify-stages.ts`, for the K1 PATH and flag and the `timeout` wrap of custom runners only;
- `.claude/hooks/scripts/rerun-named-failures.ts` (`scriptsForTitle`);
- `.claude/skills/admin-factory-update/scripts/release-build.ts`, only if the cheap string changes shape;
- docs naming removed scripts;
- surviving test cases that read removed script names (for example `rerun-named-failures.test.ts`, `skills-typecheck-switch.test.ts`, `hooks-verify-chain.test.ts`, `release-drop.test.ts`, `merge-wiring.test.ts`, `prereq-fails.test.ts`, `playback-lane.test.ts`);
- the `learnings/` line and history append for #1015.

Consumers that rely on changed state (carried): `release-build.ts` `dropScoreboardRefs` splits `framework:verify:cheap` on spaces and drops `test:stop-census` (keep that token direct in `:cheap`). `rerun-named-failures.ts` finds owning scripts by `bun test ` inside script strings and prefix-matches folder roots (proof `rerun`). `issues/config.yaml` keys (`checks.cheap`, `merge_checks.verify`, `rerun.verify`) stay unchanged. akrogon's merge run sets `AKROGON_BASE` (proof `base`), which `verify-scope-gate` reads next.

Precondition (carried): the `learnings/LESSONS.md` line and `learnings/history/2026-12-04-rerun-unnamed-setup.md` are committed on main as 9e0b7d8aa7 (forks/split.md `## Leaf review` 4a). CHART.md Pending steps checks it reaches `origin/main` before dispatch.

Lane shape (scoped-verify Taken Q3, correcting lane-shape Q1 (a)): flat area lanes, one per area, each a direct member of `framework:verify:core`. No heavy chain and no `--sequential` member: the cut leaves leave no build, boot or browser test to chain. An area is a skill or workspace folder, or a named group of them. The `verify-area-lanes` roots stay as lanes, and the plan maps every other surviving test to an area. `hooks:selftest` stays one member (lane-shape Q2). The renderer sweep gate is gone (`cut-heavy-satellite`, door decision W5).

Locks (scoped-verify Taken Q4 and its correction; slots/scoped-verify-B.md:50-52; slots/scoped-verify-C.md:8,12):
- K1 holds in every `bun test` run through the preload, seats included. It misses a test that calls a tool by full path or loads a build API in process (B:50). K2 catches those by time. Criterion 10 plants each call spelling the cut leaves recorded and names any not refused, with K2 as its net (slots/scoped-leaf-review-B.md D2). Launchers refuse before side effects, proven with a spawn spy (slots/scoped-leaf-review-D.md F10).
- K2 is 10 s, not C's 5 s, for machine noise. Today scripts raise the timeout to 240 s, 45 s, 120 s and 30 s (B:51). Custom runners get no Bun timeout, so they run under `timeout`. Cheap also fails a per-case timeout number above 10000 in a tracked test file. K2 has no exception list, walk-control files included (door decision W2).
- K3 reverses regrowth 2a's "counts, never gated" by the operator's "make sure the tests no longer build up". It compares each area's counts at `HEAD` with the merge base, not with a shared committed number (door decision W4). A rise needs the leaf's own reason file in the same diff, so parallel leaves never conflict and an older reason file does not cover a new rise (slots/scoped-leaf-review-D.md F12). A fall needs nothing. Way around: a leaf writes a reason file, which the diff shows (B:52). The census is over the source tree, and the stripped release's consumer cheap must still pass (slots/scoped-leaf-review-D.md F13).
- Each lock is shown red on a planted violation and green on the tree (criteria 10-12), in scratch copies or scratch tests that are removed after the run.

Not this leaf's: the scope gate (`verify-scope-gate`, blocked by this leaf); test deletion beyond criteria 8, 11 and 13; akrogon skill wording (L4, Tamdoma/akrogon#194).

Open for the plan: the area list and script names, the K3 reason-file folder and format, each custom runner's `timeout` value, and where the stub commands live (a tracked folder or a temp folder made by the preload).

Exclusions: no `issues/` edit. Production `*.spec.ts` modules imported by runtime scripts (`dev-build-emdash/scripts/freeze-check.spec.ts`) are listed as non-tests, not wired. The merge-verify wall time before and after and the post-cut merge red-rate comparison are door steps after landing, recorded with no threshold (regrowth 2a, flaky T1 correction).
