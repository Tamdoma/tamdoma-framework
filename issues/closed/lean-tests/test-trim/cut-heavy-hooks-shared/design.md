# Design: cut-heavy-hooks-shared

Where the scoped-verify entry below differs from earlier entries (the kept-spine and renderer-sweep keep reasons of cut-rule 1a and kept-set 1a, the renderer sweep of flaky 3a, and merge-gate Taken Q2), it wins.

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

## Leaf architecture

Owned, by path (one leaf per file and per runner line), minus the exclusions below:
- every tracked test under `.claude/hooks/tests/`;
- every tracked test under `.claude/skills/_shared/`;
- every tracked test and runner under `.claude/skills/test-verify/`, `.claude/skills/test-audit-design-impeccable/` (the motion probe runner and its `playwright.config.ts`, playback probe, variant review), `.claude/skills/admin-factory-update/` (`test/run-fixtures.ts` and its `*.fixtures.ts`) and `.claude/skills/dev-lens-connector/`;
- the Playwright specs and config under `.claude/workflow/scripts/e2e/`, wired or not;
- every other tracked test and runner that `cut-heavy-emdash`, `cut-heavy-astro-deploy` and `cut-heavy-satellite` do not own by path. Examples: `.claude/scoreboard/release-drop.test.ts`, `admin-emdash-fleet/test/live-probe.ts`, `dev-cf-pages-deploy`, `dev-cf-domain-purchase`, `design-create-compositions` (`test:action-check`), `design-satellite-homepage`, `arch-discover-providers`, `admin-satellite-*`, and the seo workspace outside `satellite-network`.

With them come the fixtures and test-only helpers only those read, and the `package.json` lines whose script path lies in those folders (for example `test:factory-update`, `test:motion-probe`, `test:playback-probe`, `test:variant-review`). `hooks:selftest` stays one member: this leaf edits only its ignore entries for files it deletes. In them, this leaf owns the cases and runner lines the nomination lists, the fixtures and helpers only those read, and the replacements it adds. Fast cases that build, boot and browse nothing are not judged again.

Exclusions, left byte-unchanged:
- the eight files `hook-guard-trim-area` leaves to lean-check-classes (its design, Exclusions): `validate-handoff-fixtures.test.ts`, `context-embed.test.ts`, `validate-body-blocks.test.ts`, `validate-yaml-frontmatter.test.ts`, `frontmatter-fence-closure.test.ts`, `content-path-matching.test.ts`, `scan-skill-shape.test.ts` and `rule-pipeline-order.test.ts`, all under `.claude/hooks/tests/`;
- walk-control hook tests (lean-walk-control), except their build, boot, browser and 5 s or more work. Those cases are cut to fast stages like other spines, with no K2 exception (door decision W2, slots/scoped-leaf-review-D.md F7, slots/scoped-leaf-review-C.md item 5). Other judgment of walk-control files waits for lean-walk-control. `phase-advance-replays.test.ts` (164 s, slots/scoped-verify-B.md:69) falls under the 5 s rule here;
- production modules named `*.spec.ts`.

Not touched: product launchers and libraries that a product script, skill or other test still calls (`_shared/libraries/browser-owner/index.mjs` and the others). The K1 refusal inside them is `verify-scoped-collapse`'s. Verify wiring outside the owned lines.

Order (door decision W1): this leaf goes before `cut-heavy-astro-deploy` and `cut-heavy-satellite`, because its hook tests copy astro-deploy and satellite files (slots/scoped-leaf-review-C.md item 4).

Blockers: `hook-lane-trim-area` and `hook-guard-trim-area` own files under `.claude/hooks/tests/`. `satellite-render-trim-area` owns 15 `_shared` tests (page measure, satellite site capture, site design and `check-site-design*`). `satellite-plan-trim-area` owns `.claude/workflow/scripts/e2e/satellite-*-replay.spec.mjs` and tests in `admin-satellite-*`, `arch-define-entity`, `arch-differentiate-satellite-anatomy` and `arch-discover-providers`. `n1-released-trim-area` (in merge) owns tests in `test-audit-live-site`, `test-audit-journey-strategy` and `seo/data-led-pr-campaign`.

What counts as heavy (scoped-verify fork Q1 (a), Taken Q1): `astro build`, `astro dev` or `astro preview`, an emdash conversion, a release or satellite render of a whole site, any dev or preview server, wrangler, workerd or Miniflare, and any browser (Playwright, Chromium, CDP, `browser-owner`). Time does not decide this. A real workerd case of a few milliseconds still goes (slots/scoped-verify-D.md:3). An in-process mock HTTP server on port 0 that answers in well under a second is a test double and stays. The 5 s rule is the second net: it catches slow work that builds nothing (slots/scoped-verify-B.md:7,69).

Nomination (slow-case-cut-landed design, carried, plus a read):
- Time. Read `issues/verify-runs.jsonl` in the registered repo checkout (it is untracked, so not in the worktree). Take the latest `scope: "merge"` run before the leaf's base that has a full first-leg log (a rescued land's first leg counts: its full first-leg `check-verify-*.log` holds every case, while the rerun log holds only the narrow retry). That log gives per-case times. The land log has no per-runner time, so each owned runner line is timed once through `akrogon run-check`. A line that chains a runner with Bun tests is timed per component, or recorded as unmeasured. Seconds are not counted twice.
- Read. Every owned test file and runner is read for build, boot and browser calls, direct, through a helper or through a spawned script, followed to the call. Each hit records the call's file:line. 490 of 903 test files spawn processes, so a name scan alone misses hits (slots/scoped-verify-B.md:49).
- A path that ran no case in the land log is listed as uncovered for time and is still read.
- Output: `implementation/heavy-cases.json`.

Only-catcher rule (Taken Q1, slow-case-cut-landed runner risk rule): it covers what a deleted case, a deleted runner or a removed stage checks. The P1-P11 rows are the table above. The risk areas are login and access, money and spend, data loss, outside service contract. No file maps a spine or a heavy test to a row (slots/scoped-verify-B.md:58), so the leaf checks each deletion against the rows itself. The list below is where the notes already point. It is a floor, not the whole set. A replacement goes in an existing wired test file of this area, runs under 5 s, is green on the head and red under its plant. It names the wrong outcome it catches and uses the smallest input that shows it (L2).

One-time proof (Taken Q4 L1): defects that only a real build, boot or browser shows belong to L1. A later leaf that changes the tool that builds, boots or drives a browser runs the proof once through `akrogon run-check` and keeps its log. This leaf adds no test file for them. It adds a fast case only where a small input shows the same wrong outcome.

Wiring (door decision W1 after the leaf review; wiring correction 2026-12-05): this leaf never edits lane lines in `package.json` (`framework:verify:*`, `rest-*`, `core-*`). A script this leaf empties keeps its own line, set to `true`, so its name still resolves and `missingNames` holds. `verify-scoped-collapse` later removes the line and its lane token (slots/scoped-leaf-review-B.md D4). A deleted file listed in `.claude/hooks/tests/verify-on-demand.txt` loses that one line in the same diff. A production script's `--self-test` mode that builds, boots or browses loses that mode with its line, and its product path stays. A line that names paths of two leaves is edited by each leaf for its own paths only. Lane shape, the K1-K3 locks and the scope gate are `verify-scoped-collapse`'s and `verify-scope-gate`'s.

Per-case timeouts (door decision W2, K2): a kept case carries no timeout number above 10000 (for example `}, 60000)`). This leaf strips such overrides from the cases it keeps. `verify-scoped-collapse` cuts or reduces any left in files no cut leaf owned.

Order: first, each only-catcher replacement is written and shown red under its plant. Then the catcher goes. Then heavy cases and runners by seconds, largest first. Then the 5 s list.

### Spines

- Build stages cut, fast stages kept on tiny pre-built HTML, header, media or schema input (Taken Q1; slots/scoped-verify-C.md:51; slots/scoped-verify-D.md:50). All under `.claude/hooks/tests/`:
  - `schema-spine.test.ts` (15 s, slots/scoped-verify-B.md:57): `astro build` at `:373`, stages 8-9 (C:51), `:366` (D:50).
  - `composition-spine.test.ts`: `:1643`, stages 11-12 (C:51), `:1641` (D:50).
  - `csp-spine.test.ts` (6 s, B:57): `:236`, stage 4. Stage 6 already stubs `cloudflare:workers` (C:51). `:218` (D:50).
  - `media-intake-spine.test.ts` (24 s, B:57): `:1464`, stage 6 (C:51), `:1464,1552` (D:50).
- Spines and runners that build nothing but take 5 s or more, reduced to fast stages (Taken Q1, 5 s rule): `ia-spine` 131 s and `client-voice-spine` 66 s (slots/scoped-verify-B.md:57). The factory-update runner `admin-factory-update/test/run-fixtures.ts`, 365.49 s, constructs a Git tree, not a website (`scripts/release-build.ts:10,29-31`). Its repeated full release construction goes, and tiny Git fixtures for upgrade behavior stay (slots/scoped-verify-D.md:43).
- Other kept spines survive Q1 and are judged only by the 5 s rule: `backlink-audit`, `technical-seo`, `unit-outcome`, `satellite-review`, `extract-template-family`, `family-membership` (slots/scoped-verify-C.md:51). `homepage-chain` belongs to `cut-heavy-satellite` (slots/scoped-leaf-review-C.md item 12).

### Heavy and slow work the notes name

- `.claude/hooks/tests/`: 22 of 391 files, 69 heavy cases, 325 s (slots/scoped-verify-B.md:28). `page-data-build-entry`, the spines, `build-routes` and isolation (slots/scoped-verify-C.md:40). Build entry and the four spines (slots/scoped-verify-D.md:33). Tests that start a server, for example `client-handover.test.ts` and `port-contract.test.ts` (verify-area-collapse brief, What), are judged by the heavy rule: a port-0 mock double that answers in well under a second stays.
- `_shared`: 7 of 46 files, 425 of 678 s (slots/scoped-verify-B.md:24). Page measure, form delivery, `check-site-design`, `browser-owner` and satellite site capture (slots/scoped-verify-C.md:35). Browser ownership, page measurements, delivery, header fit and contrast, land log line 5660 onward (slots/scoped-verify-D.md:32).
- test-verify: site capture, storefront and text-contrast reuse (slots/scoped-verify-C.md:37). Real capture in `test/storefront-evidence.test.ts:69-96` (slots/scoped-verify-D.md:30).
- test-audit-design-impeccable: motion runner 151.90 s (11 Playwright cases), variant review runner 50.06 s (slots/scoped-verify-D.md:40). Playback, motion visibility and teardown (slots/scoped-verify-D.md:31).
- dev-lens-connector `selection-rendered.test.ts`, and `.claude/workflow/scripts/e2e` with three unwired specs (slots/scoped-verify-C.md:43).
- Slow work that builds nothing: `fixture-weave-recorder-repair` 293 s and `phase-advance-replays` 164 s (slots/scoped-verify-B.md:69), `.claude/scoreboard/release-drop.test.ts` 45.0 s (slots/scoped-verify-C.md:27).

### Only-catchers the notes list

1. Outside service: `_shared/libraries/form-delivery/verify-form-delivery.test.ts` (73.8 s). Replacement: a classifier case over a synthetic event stream (slots/scoped-verify-C.md:52). It must show a slow route answer classified as a false `submit_timeout` (de0263e88b, slots/scoped-verify-C.md:17).
2. Data loss, crash and recovery: a failed upgrade rolls back, shown against two small Git trees in the factory-update fixtures (slots/scoped-verify-D.md:52).
3. P9: the `pretool-personal-browser.ts` tests check a tool denial, not a real browser, so they stay (slots/scoped-verify-D.md:51).
4. P10 purchase: a wrong purchase identity is refused with no provider call, in the existing purchase tests, land log line 30368 onward, not copies (slots/scoped-verify-D.md:51).
5. Cross-area catch, not a P row: `extract-template-family-spine.test.ts:64-68` reaches a dev-build-astro script by `spawnSync` and caught broken template scalars on 2026-11-24 (fix 018d88fe15, slots/scoped-verify-B.md:38,40). If its case is reduced, the fast stage still spawns that script on tiny input.
