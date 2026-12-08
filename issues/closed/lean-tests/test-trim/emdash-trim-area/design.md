# Design: emdash-trim-area

## Binding decisions, verbatim

### Signposts (issues/chart/lean-tests/forks/signposts.md)

#### Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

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

- 2026-12-05, operator, re-opened round (slots/reopen-cut-merged.md): "1a | 2 - In fact, stop everything until I merge something in Akrogon that I'm charting right now, which has to do with removing the subagents from and separating leaves into even smaller sections. Don't do it yourself; tell the watcher to do it. | 3a - let's go through them as well. I want to trim as much as possible, and keep only the important deterministic stuff inside. I also hope we are building a rule set on how the tests have to be done in this agentic era. Remember, we only need deterministic code where it's really, really important, not for small details because and not for something that the agents can  think about and decide. | 4a - but we still need to be thorough and delete all of the redundancies."
  - Final shape checked by B, C, D (slots/final-shape-reopen-*.md). Supersedes the Q2 audit rule of round 4b (keep by default, reason code per delete, second agent per delete, planted defect per redundancy claim) and N2 "No speed goal".
  - 1a: a test stays only with a named keep reason: lint, types, schemas, `contracts:verify`; protection negatives (untouched until N3); money and spend, data loss, outside service contracts, crash and recovery, races, migrations; kept end-to-end spines; the three step-bench dependencies; walk-control replays; the renderer sweep; the exact case that caught a regression, found from failing case titles in `issues/verify-runs.jsonl` matched to files (script failures from their logs) and from leaf records that pair a named defect with a failing probe (render `implementation/report.md` check.fix A); unmatched titles are listed for the reviewer and their files are not treated as having no catch (B, C, D). Any other case stays only if its wrong result is silent and reaches a deliverable or an outside system. A small detail, or a subjective quality verdict an agent can judge, is not a keep reason even when silent; an objective check stays an objective check (D). Whole files with no keep reason go; kept files are trimmed per case with no dossier. Every redundant case also goes (4a "thorough"), shown by the reviewer's read. No planted defect and no second agent outside risk areas; one reviewer reads each area's delete list; risk-area deletes keep one plant; risk-flagged files wait for N3. The positive default of signposts 4a stands: important outcomes are proven by a few fast headless end-to-end journeys. Foreclosed: 1b, 1c.
  - 2: every framework leaf is held, done by the watch (t1xw, 2026-12-05 about 07:40 UTC): `akrogon pause` on framework and `akrogon stop --all`, stopping satellite-content-test-audit, deploy-test-audit, site-build-test-audit, hook-guard-test-audit, hook-cli-test-audit, hook-lane-test-audit; worktrees and branch commits kept, uncommitted work stays in the worktrees. The hold lasts until the operator says the akrogon change (subagents removed, leaves split smaller) has merged. No re-brief command exists and emitted contracts are not edited (shapes.md; B D7, C, D F4): after that merge, the stopped and planned audits are superseded by new leaves under new slugs in the new smaller leaf shape, handed off from this chart in a new handoff review; landed work and committed cause fixes are salvaged first, the old leaves retired or narrowed, and dependants (`verify-root-collapse` blocked-by) redirected.
  - 3a: the merged areas are gone through again under 1a: satellite plan, chain and render, and emdash's 96 files too (the earlier "emdash waits for N1" had no lock behind it: flaky.md Taken item 2 gives emdash the same check, B D3, C). Risk-flagged files among them wait for N3. New leaves from this chart.
  - 4a: 60-minute cap per leaf. At the cap the leaf commits finished verdicts and lists every unjudged file and untrimmed kept file as required scope for a named follow-up leaf in the same handoff; those tests keep running unchanged until judged, neither kept by reason nor deleted; an area is done when its list is empty (B D5, C, D F3). One new leaf splits `test:emdash-conversion` and `test:satellite-network`, benchmarked toward 6 minutes on the same host before and after, coordinating script ownership with `verify-root-collapse`. No file-count target; counts are reported. Replaces N2. Foreclosed: 4b.
  - Rule set: the 1a keep rule and the deterministic-only words go to Tamdoma/akrogon#187 (SD1, core proof rule, open) as a dated operator decision; a comment is evidence for the seed, not a shipped rule (D F2).
  - Posted 2026-12-05 with the operator's OK ("ok to post"): https://github.com/Tamdoma/akrogon/issues/187#issuecomment-7434417699 (body: slots/akrogon-187-comment-draft.md).
- 2026-12-05, operator, akrogon-review round (slots/akrogon-review-merged.md with After rebuttals): "1 - yes, but only when that merges | 2a |"
  - 1a: framework `issues/config.yaml` flips to `implement: inline` only after the operator says the akrogon change (solo-leaf-implement) has merged, and lands on main before the first replacement leaf of the re-handoff is dispatched; the replacement contracts drop the old audits' second-agent requirement (D). Foreclosed: 1b.
  - 2a: full verify at merge stays (Destination unchanged). After the 4a lane-split leaf lands, if an emdash script is still the longest lane, one shadow selector trial logs what it would skip beside the full run, which still decides every merge; its record comes back to the operator before any change to the merge proof. Foreclosed: 2b, 2c.
- 2026-12-05, re-handoff. Operator's merge word relayed by the watch t1xw ("yes, do it"; akrogon origin/main merged b-only-review, test-step and implement-seat-restart, installed release 517a3622), then in the door: "do this first, and tell the w-framework when you're done, then continue with what you were doing now, ok?". The door ran the pending re-handoff. Leaf writing (A, after B, C, D review, slots/rehandoff-review-brief.md and -B/-C/-D.md):
  - Salvage: `satellite-content-test-audit` (merge, reviewed) and `site-build-test-audit` (check.repair) finish under their own contracts; their area parts wait on them. `deploy-test-audit`'s three cause-fix commits land through `deploy-cause-fixes` (tag `retired/deploy-test-audit`, tip c690412e7d).
  - Retired to `issues/chart/lean-tests/retired/`: `deploy-test-audit`, `hook-lane-test-audit`, `hook-cli-test-audit`, `shared-workflow-test-audit`, and `verify-root-collapse` (superseded by `verify-collapse`, whose brief names the consumed leaves). Their seven clean worktrees and three branches were removed and their `~/.akrogon/stopped.yaml` keys cleared. `hook-guard-test-audit` stays stopped for lean-check-classes.
  - New issue `test-trim`: 76 area parts packed at most 15 files or 4,000 lines (B F3, C 3, D F3; one file over the limit sits alone and hands on from its first unjudged case), 11 `*-trim-rest` leaves that take the parts' leftovers and own each area's shared fixture, runner and script-line sweep so parallel parts never edit a shared file (C 3), the area clauses of each retired brief carried into every part (B F4, C 5, D F4), P1-P11 and the N1 and N3 lines inlined (B F7, C 5), the 60-minute clock counted from the implement `visit_start` row (B F2), a hand-on state added to criterion 1 (B F2, D F3), no cut-ledger waiver (D F5, C 5), `verify-lane-split` owning `framework:core-lane-b`, `rerun-named-failures.ts` and the verify wiring cases with `framework:verify:core` measured before and after (B F5, C 2, D F1), and the N1-released tests (12 files) as their own area.
  - Held disagreement (not a decision, the decision stands): C would emit `*-trim-rest` leaves only where a part leaves scope; A writes them now because cut-rule 4a names the follow-up leaf in the same handoff and the rest leaf owns the area sweep. An empty rest leaf cannot pass akrogon `src/phase.ts` `requireNonEmpty`; the door retires it then (pending step).
  - `issues/config.yaml` `implement: inline` (akrogon-review 1a).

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

- 2026-12-04, operator correction at the leaf review (forks/split.md "## Leaf review", reply "1a | 2a | 3a | 4a"), 3a: the 512 KB check counts tracked test-data files only, not test source code and not `issues/`; the exception list holds the walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader, until those charts.

### Test wiring (issues/chart/lean-tests/forks/wiring.md)

#### Taken

- 2026-12-04, operator: "1a | 2a | 3a"
  - 1a: a small `verify-aliases` unlock first (so the renderer sweep can leave default verify), the cut leaves next, each removing its own script lines, one collapse leaf last that rewires what survives into a few folder roots, one serial group, the custom-runner list and the path-triggered renderer sweep. Reason: collapsing first would rewire about 200 scripts the cuts then delete. Foreclosed: 1b (collapse first), 1c (no collapse).
  - 2a: custom runners (126 of 208 verify commands) are judged in their area leaves with the cut-rule reason codes; survivors are not rewritten and run as one list. Reason: closes B's gap without rewriting working scripts. Foreclosed: 2b (convert to `bun test`).
  - 3a: the collapse leaf replaces `verify-aliases.test.ts` with a short wiring check in `cheap` (every tracked test file in exactly one root, serial list or on-demand list; each root ran more than zero tests); staged-runner behavior cases stay. Reason: the old file is mostly wording pins (4a). Foreclosed: 3b (keep and trim).

- 2026-12-04, operator correction after consultant D's review (slots/review-D.md, rebuttals slots/split-rebuttal-B.md, slots/split-rebuttal-D.md): "1a | 2a | 3a"
  - Correction to 3a (T2): the `cheap` wiring check checks static ownership only (every tracked test file in exactly one root, serial list or on-demand list); "each root ran more than zero tests" comes from Bun's own exit on zero matches during the merge run, with no `--pass-with-no-tests` anywhere. Reason: a leaf running only `cheap` cannot attest that merge roots ran, and running roots twice adds time.
  - 3a (M1): test and fixture deletions ship with the normal automatic release as each leaf merges (N5 correction in forks/signposts.md).

- 2026-12-04, operator correction at the leaf review (forks/split.md "## Leaf review", reply "1a | 2a | 3a | 4a"), 2a: correction to T2: Bun fails a root matching no file but passes a matching file holding no test; the guarantee is narrowed to that, and `verify-root-collapse` records once from a full run that every root executed a non-skipped case.

### Kept end-to-end set and twins (issues/chart/lean-tests/forks/kept-set.md)

#### Taken

- 2026-12-04, operator: "1a | 2a"
  - 1a: the kept set is the existing spines trimmed to their important outcomes, plus one new technical-SEO spine built in this chart. The whole-blueprint walk is not built here: it becomes the first leaf of lean-walk-control, the acceptance test that rebuild runs against. Each new test is shown to fail on a deliberately broken copy before it counts. Reason: SEO fix (11 to 15 clients) has no end-to-end check today, and a walk test built before the walk-control rebuild would be reworked by it (B and C, R8). Foreclosed: 1b (build the walk here), 1c (no new tests).
  - 2a: no new digital twin. The unwired Formspark proof runner and its five check-formspark tests go under the cut rule. A portal fake waits for N8 in lean-deliverable-record. Reason: every service the tests reach is already faked or recorded, and agent-built fakes drift (MockBench). Foreclosed: 2b (Formspark fake now).

- 2026-12-04, operator correction at the leaf review (forks/split.md "## Leaf review", reply "1a | 2a | 3a | 4a"), 1a: the new technical-SEO spine covers the audit side only (crawl ingest, findings, remediation plan over committed recordings); the website fix path has no recorded approved and applied case (slots/tseo-probe-D.md) and goes to lean-website-blueprint.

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

## Charting proofs

All free, no budget, identity: operator's local checkout and akrogon dbd2bc02, main a68771f027, 2026-12-04, no cleanup needed (read-only or scratch folders removed).

- AKROGON_BASE in checks (renderer-sweep-trigger): `akrogon run-check --holder <chart>/direct --name base-probe -- sh -c 'echo $AKROGON_BASE; git merge-base HEAD origin/main'` printed a68771f027 twice, exit 0, log direct/check-base-probe-1796388069845-401018.log. Code read: akrogon `src/verify.ts` `verify()` sets `akrogonBase = base(repo, at)` (`git merge-base HEAD <tracking ref>`) and passes it to every `checkedRun`, which sets `env.AKROGON_BASE` (`src/run-check.ts`). Limits: the merge-scope value was read in code, not observed in a land run.
- Bun 1.4.5 zero matches (verify-root-collapse): `bun test <empty dir>` exit 1 (B K1, C probe 1); `--pass-with-no-tests` exists, so the criterion bans it. Limits: browser tests not tried.
- Bun `./` before dot folders and `*.spec.*` loading (verify-root-collapse): bare `.claude/...` path exit 1, `./.claude/...` exit 0; a throwing `b.spec.ts` loads unless `--path-ignore-patterns='**/*.spec.*'` (C probes 2-3). Limits: scratch files.
- Serial flag (verify-root-collapse): `bun test --parallel=1 ./has` exit 0 (B K2).
- Release build strips `test:stop-census` (verify-root-collapse): `release-build.ts` `dropScoreboardRefs` read (B K7, C). Limits: not run end to end.
- Rerun reads script strings and folder roots (verify-root-collapse): `rerun-named-failures.ts` prefix-matches roots and honours `--path-ignore-patterns` (B K8, C). Limits: not run.
- Typecheck covers hooks and workflow tests (scripted-class-cut): `tsconfig.hooks.json` includes `.claude/hooks/**`, `.claude/workflow/**`; `tsconfig.skills.json` excludes tests (B K6). Limits: a dangling import under `.claude/skills/**/test` shows only when that test loads.
- `Test-Change` trailer (every cut leaf): akrogon `src/phase.ts:653` asks one per modified or deleted test file (B K10).
- Recordings for the technical-SEO spine: 66 tracked files under `test-audit-technical-seo/kit/fixtures/recordings`, a crawl with `PROVENANCE.md` under `fixtures/technical-seo-crawl` (B K9, C). Limits: not checked stage by stage; a missing stage recording is one capture under the standing grant.
- Walk-control replay and manifest PNGs (walk-replay-fixture-trim): `unit-outcome-spine.test.ts` case passes (C); hiding one manifest-named PNG turns the nav-wrap case red in a read-only mount (D); 470 manifest entries, 358 distinct (B, A counted 470).
- Release on push (M1): `.github/workflows/release-branch.yml` `on: push: branches: [main]`, `RELEASE_DROPS` keeps tests (A read); run 47291565964 succeeded for main (D).
- Slug uniqueness: no proposed slug in issues/open (empty) or issues/closed (B, C). `akrogon preflight` exit 0 (C); rerun before the handoff write.

## Handoff review

- 2026-12-04, operator: "1a | 2a | 3b | 4a"
  - 1a: hand off the 22 leaves; A drafts every contract, B, C and D review, then the write.
  - 2a: no `slots:` block; repo default seats.
  - 3b: Tamdoma/tamdoma-framework#1015 (framework:rerun exits on a `suite > (unnamed)` setup failure) is fixed in `verify-root-collapse`, which also edits `rerun-named-failures.ts`; completion owner is issue `test-wiring`, every leaf under it carries the identity in `sources`; the seed's lesson `learnings/history/2026-12-04-rerun-unnamed-setup.md` is retired by `verify-root-collapse`.
  - 4a: retry consultant C for the leaf review.

## Leaf review

- Reviews: slots/leaf-review-B.md, leaf-review-C.md, leaf-review-D.md; probe slots/tseo-probe-D.md (log direct/check-tseo-probe-1796389757966-470536.log). All agreed fixes applied to the drafts.
- 2026-12-04, operator: "1a | 2a | 3a | 4a"
  - 1a: correction to kept-set 1a: the new technical-SEO spine covers the audit side only (crawl ingest, findings, remediation plan over committed recordings); the website fix path (approval, apply, remediation check) has no recorded case and goes to lean-website-blueprint as intake. Foreclosed: 1b (paid fix recording and driver now), 1c (no new spine).
  - 2a: correction to wiring T2: Bun fails a root matching no file but passes a matching file with no test (D); the guarantee is narrowed to that, and `verify-root-collapse` records once from a full run that every root executed a non-skipped case. Foreclosed: 2b (permanent per-file test check).
  - 3a: correction to fixtures 3a scope: the 512 KB check counts tracked test-data files only, not test source code and not `issues/`; the exception list holds the walk-control transcripts and files only walk-control or N1-waiting tests need, each with its reader, until those charts. Foreclosed: 3b (count test code).
  - 4a: A committed the #1015 lesson line and `learnings/history/2026-12-04-rerun-unnamed-setup.md` on local main as 9e0b7d8aa7 (no other change staged; the other uncommitted lesson left alone).

### Protections and N1 (issues/chart/framework-lean/forks/semi-signposts.md `## Taken`, table from issues/chart/framework-lean/slots/signposts-semi-B.md)

N3: P1-P11 approved by the operator, 2026-12-05. Three rows, operator ok 2026-12-05: the session lease goes and its replacement in lean-walk-control must refuse a real second writer and admit a resumed session; the browser path rule is not a protection (normal verdict in lean-check-classes); the existing client-name word split stays under P11.
N1: closed by the Q2 pick (A's, on the operator's delegation, 2026-12-05): anything a consumer can call stays and is trimmed inside; emdash, backlink-portfolio-audit and data-led-pr-campaign stay, and their tests go through the same trim (operator, 2026-12-05: "these m-backlink and data-led PRs tests still need to go through trimming and pruning").

| Row | Checks | Protects | Runs in |
|---|---|---|---|
| P1 | `permissions.deny` (43 entries), secret-env validators | secrets | settings, verify |
| P2 | `permissions.deny` | destructive commands | settings |
| P3 | spec-path traversal, cross-workspace, no-active-workspace, framework-owned. `worker-write-scope`, write windows, `declared-output-window`. Handoff path ids and `INV_*`. Checkout guard after its fix | write target | `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `pretool-skill.ts`, `validate-handoff-schema.ts` |
| P4 | `business-write-gate`, `user-phase-write`, `business-read-undeclared`, four business and amend handoff ids | client originals | Write and Read hooks |
| P5 | `deploy-accounts`, `partner-identity` | identity | Write hook |
| P6 | `checkpoint-gate`, `user-phase-gate`, prompt checkpoint refusals, `selection-fields`, `progression-tuple`, `selection-writer` after its fix, `check-review-edit.ts` approved text | operator approval | enforcement rules, prompt hook, Bash hook |
| P7 | `file-read-scope-outside` | read scope | Read hook |
| P8 | `undeclared-agent`, `agent-lookup-failed`, `worker-command-undeclared` | worker bounds and spend | Agent and Bash hooks |
| P9 | `pretool-personal-browser.ts` | operator's own browser | Chrome hook |
| P10 | domain purchase approval, deploy target, decommission confirm, analytics target with the `analytics-apply-output` gate, Lens external write | public and paid effects | skill scripts and gates |
| P11 | `verify-metadata-boundary.js`, `verify-markdown-leak.js` leak branch, satellite exact leak and repeat checks (named-checks 3a), client name and domain in `check-homepage-directions.ts` | public leaks | build and satellite gates |

Standing design: /home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md. Current interpretation: the 2026-12-05 entries of cut-rule `## Taken` (1a keep rule, 2 hold and supersede, 3a merged areas, 4a 60-minute cap and lane split) and akrogon-review (1a `implement: inline`, no second agent) replace the round 4b Q2 audit rule (keep by default, reason code per delete, second agent per delete, planted defect per redundancy claim) wherever they differ. Each deletion cites its keep-rule verdict and, for a redundant case, the surviving case that still catches the same failure; the standing design's cut-ledger clause does not apply (no operator-approved path ledger exists for these leaves). A fixed flaky cause keeps its red-before and green-after run as the record and adds no new test file (proof-order line).

### Leaf size (operator, 2026-12-05, akrogon merge-speed chart)

No 60-minute cap and no file or line packing: leaves are cut by function, one per test area, parallel where they share no fixture, runner or script line (cut-rule 2026-12-05 4a corrected; the lane-split half of 4a stays). Slot A works alone and compacts when its context fills.

## Leaf architecture


Owned: the files listed below, the fixtures they alone read, and the `package.json` lines that run only them or the custom runners whose script path lies in these folders, minus the exclusions. A file outside the list is not edited, except the test helper or product source lines a recorded cause fix changes, the lane token of a deleted script line, and a `run-*-proof.ts` runner whose last reading test this leaf deletes (when no stamp names it).

Shared fixture rule (B A-3, C): a test-data folder read by tests of several leaves is trimmed only by the leaf it is assigned to here or in another audit design; that leaf's deletion run covers every reader, wait-bucket tests included, and every reader keeps the same output. A file over 512 KB that cannot be trimmed with every reader passing, and whose remaining reader waits for lean-walk-control, is reported to `verify-collapse` for its exception list with that reader named.

Before a script line goes, grep tracked tests for its name; a reader in another leaf's list means the line stays for `verify-collapse` (B A-5).

Order: files flagged R, then files changed five or more times in 30 days and never red, then the rest. History sets order and protection, never the reason for a delete.

Exclusions: walk-control hook tests (wait for lean-walk-control), the class-leaf files, the kept spines (their own leaves), script collapse and the serial group (`verify-collapse` decides serial members by script: a surviving test that starts a browser, a server or a build), production modules named `*.spec.ts` (`dev-build-emdash/scripts/freeze-check.spec.ts`). Excluded double-run lines (owned by `hook-lane-trim-area`, which keeps the hooks hygiene case that holds the second run; cut-rule correction B2, B3): `validators:verify-render-coverage-fixtures`, `test:cast-draft-changelog`, `test:satellite-network-blueprint`.

### Area clauses (from the brief of `emdash-test-audit`, which this leaf supersedes)

check emdash tests test by test and keep survivors in default verify (flaky 2); make the 20 MB `gallery-1.jpg` test image at run time; judge `test:e2e:emdash-kit` and `test:e2e:emdash-conversion`; `dev-build-emdash/test/e2e.spec.ts` is an on-demand Playwright case run by `test:e2e:emdash-conversion`, judged against a named outcome and catcher. The emdash spine `dev-build-emdash/test/spine.test.ts` is protected (cause fix only).

Protections and keeps in these clauses bind this leaf; it owns every fixture folder, data file, runner, double run and script line they name.

### Owned test files (main 49106eb475, 97 files, 29661 lines)

Flags: R<n> rescued by rerun n times since 2026-11-12 (first), C caught a real defect (keep the catching case), U run by no script.

- `.claude/skills/admin-emdash-fleet/test/alert-test.test.ts` (98 lines)
- `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts` (493 lines)
- `.claude/skills/admin-emdash-fleet/test/backup-store.test.ts` (203 lines)
- `.claude/skills/admin-emdash-fleet/test/export-tool.test.ts` (150 lines)
- `.claude/skills/admin-emdash-fleet/test/fleet-file-inputs.test.ts` (42 lines)
- `.claude/skills/admin-emdash-fleet/test/fleet-lock.test.ts` (50 lines)
- `.claude/skills/admin-emdash-fleet/test/fleet.test.ts` (259 lines)
- `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` (559 lines)
- `.claude/skills/admin-emdash-fleet/test/health-rules.test.ts` (113 lines)
- `.claude/skills/admin-emdash-fleet/test/plan-watch.test.ts` (279 lines)
- `.claude/skills/admin-emdash-fleet/test/register.test.ts` (361 lines)
- `.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts` (791 lines)
- `.claude/skills/admin-emdash-fleet/test/run-backup.test.ts` (384 lines)
- `.claude/skills/admin-emdash-fleet/test/run-health.test.ts` (130 lines)
- `.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts` (292 lines)
- `.claude/skills/admin-emdash-fleet/test/setup.test.ts` (262 lines)
- `.claude/skills/admin-emdash-fleet/test/watch-install.test.ts` (178 lines)
- `.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` (281 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` (516 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts` (86 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts` (362 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/cache-provider.test.ts` (206 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` (120 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (677 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` (164 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/fixture.test.ts` (88 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts` (157 lines) R1 C
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev-replace.test.ts` (55 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` (152 lines) R1
- `.claude/skills/dev-build-astro/test/emdash-kit/queries.test.ts` (81 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/schema-slug.test.ts` (14 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/seed.test.ts` (158 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/site-settings.test.ts` (24 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/sitemap-builder.test.ts` (148 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-redirects.test.ts` (75 lines)
- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (667 lines)
- `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` (376 lines)
- `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts` (399 lines)
- `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` (40 lines) R7 C
- `.claude/skills/dev-build-emdash/test/add-offer.test.ts` (562 lines)
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` (614 lines)
- `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts` (448 lines) R1
- `.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` (426 lines)
- `.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` (286 lines)
- `.claude/skills/dev-build-emdash/test/content-update.test.ts` (542 lines)
- `.claude/skills/dev-build-emdash/test/contrast.test.ts` (68 lines)
- `.claude/skills/dev-build-emdash/test/convert-fit.test.ts` (259 lines)
- `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` (792 lines) R1
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts` (307 lines)
- `.claude/skills/dev-build-emdash/test/end-offer.test.ts` (596 lines)
- `.claude/skills/dev-build-emdash/test/export.test.ts` (209 lines)
- `.claude/skills/dev-build-emdash/test/fill-local.test.ts` (253 lines)
- `.claude/skills/dev-build-emdash/test/first-boot.test.ts` (1409 lines)
- `.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` (293 lines)
- `.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts` (29 lines)
- `.claude/skills/dev-build-emdash/test/gates/coverage-dist-root.test.ts` (36 lines)
- `.claude/skills/dev-build-emdash/test/gates/dist-dir.test.ts` (195 lines)
- `.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts` (32 lines)
- `.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts` (72 lines)
- `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` (43 lines)
- `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` (174 lines)
- `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` (289 lines)
- `.claude/skills/dev-build-emdash/test/go-live-checks.test.ts` (742 lines)
- `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts` (15 lines)
- `.claude/skills/dev-build-emdash/test/import-validators.test.ts` (26 lines)
- `.claude/skills/dev-build-emdash/test/import.test.ts` (349 lines)
- `.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts` (46 lines)
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (475 lines)
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` (811 lines)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (1164 lines)
- `.claude/skills/dev-build-emdash/test/markdown-roundtrip.test.ts` (76 lines)
- `.claude/skills/dev-build-emdash/test/placeholder-worker.test.ts` (21 lines)
- `.claude/skills/dev-build-emdash/test/removal-persistence.test.ts` (103 lines)
- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` (262 lines)
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (982 lines)
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts` (327 lines) R2
- `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` (173 lines)
- `.claude/skills/dev-build-emdash/test/served-rest-routes.test.ts` (191 lines)
- `.claude/skills/dev-build-emdash/test/simple-banner.test.ts` (151 lines)
- `.claude/skills/dev-build-emdash/test/spine.test.ts` (239 lines) R2
- `.claude/skills/dev-build-emdash/test/static-parity.test.ts` (451 lines) R5
- `.claude/skills/dev-build-emdash/test/unit/block-mapping.test.ts` (253 lines)
- `.claude/skills/dev-build-emdash/test/unit/capture.test.ts` (183 lines)
- `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` (730 lines)
- `.claude/skills/dev-build-emdash/test/unit/emdash-api.test.ts` (275 lines)
- `.claude/skills/dev-build-emdash/test/unit/labels.test.ts` (46 lines)
- `.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` (72 lines)
- `.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts` (109 lines)
- `.claude/skills/dev-build-emdash/test/unit/offer-registry.test.ts` (89 lines)
- `.claude/skills/dev-build-emdash/test/unit/offer-routes.test.ts` (62 lines)
- `.claude/skills/dev-build-emdash/test/unit/redirect-split.test.ts` (76 lines)
- `.claude/skills/dev-build-emdash/test/unit/step-record.test.ts` (84 lines)
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (927 lines)
- `.claude/skills/dev-build-emdash/test/verify-emdash-compare.test.ts` (51 lines)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (1243 lines)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts` (188 lines)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (1245 lines)
