# Seed angle B: lean-tests regrowth

Slot B, 2026-12-04. I did not read `seed-C.md`. Search agents read the sources on the primary pages. For each source marked ✓ I re-opened the page and found the quoted words there.

## Research

New sources only. Dates are GitHub merge or open dates unless stated.

### Primary reads A had secondhand

- N1 · Peter Steinberger, OpenClaw. The tweet is real ✓ (`x.com/steipete/status/2103147927313199260`, 2026-09-24, read through `api.fxtwitter.com`): "OpenClaw deleted around 400k LOC of its own tests without much change in code coverage. Modern models just love writing tests for every tiny change, even if they aren't useful. This skill helped." His reply ✓: "If you just tell the agent to clean up, it will stop far too early. Give it an ambitious goal."
  - Correction to A's reading: this is not a "6,000 to 63" story. The cut landed after the tweet, in 846 merged PRs titled "remove low-value tests (batch dNNN)", 2026-09-26 to 10-27. A co-maintainer measured it: "Between 28 September and 13 November, test files fell from 4,289,556 to 3,871,650 lines", about 10%, while "Test support grew by 137,366 lines" (Vincent Koc, `vincent.build/openclaw-ci-cost-reduction/`, 2026-11-16).
  - The model campaign (PR #155040 ✓, test code "111,122 to 64,651 lines") claimed no CI speedup, and its review "found nine real gaps and one unreachable assertion" (`test-audit/CAMPAIGN.md`).
  - He added a total test-line cap on Oct 24 (PR #182230 ✓, ceiling 6,535,000). About 20 budget-debt PRs followed. The cap was removed on Dec 3 (PR #210294 ✓): "Those counts did not establish correctness or test value."
  - Rules that stayed (`AGENTS.md` ✓): "Behavior over test count. Prefer production-path integration proof and independent unit contracts." "Committed regression: keep the cheapest test that fails on the same defect before the fix and passes afterward". Cost rule (`writing-tests.md`): "Target under 5 seconds of test time per file."
- N2 · cdowin/agentic-sdlc PR #231 ✓ merged 2026-10-10. It shipped the keep rule A quoted, plus three things A did not have (`AGENTS-AND-MODELS.md` ✓):
  - "A fix amends an existing test or a table row. It adds a new test only when no test can host the case." The PR removed "Every fix ships with a test that fails before the change and passes after it."
  - "A test that only helps build a task is scaffolding. A spec test is scaffold unless the spec marks it `keep`". This is lock 3a in another repo: build with a test, keep it only when the spec says so.
  - A hard cap: "the check fails over the cap". Eighteen days later issue #342 ✓ reversed it: "As a hard gate, every task that adds a test must delete one, often outside its own files, so workers stop and ask, and some cut real asserts to fit. In one run this was the largest single cause of stops." New line ✓: "A line count never stops work. Test lines are data".

### New sources

- N3 · T3 Code (pingdotgg/t3code, maintainers t3dotgg and juliusmarminge). PR #22557 ✓ (2026-10-21): 25,928 to 14,847 tests, summed test time 1,205 s to 490 s. "Review restored 22 auth boundary tests the swarm had cut". Rule added ✓ (`docs/internals/15_testing.md`): "Extend before you add." Result ✓ (PR #34559, 2026-11-11): "The test suite grew from 10.8k to 15.3k test cases (+41%) in the three weeks after", "mostly through tests agents write by default". Their next step is a CI comment "at a net +20 cases" that does not fail the run, and a review bot told ✓: "Ask only for fewer or smaller tests, never for more coverage."
- N4 · 10db (travistruett/10db, solo builder, measured). PR #679 ✓ (2026-11-18): "28,242 tests in 1,238 files". "In two weeks of PR CI only 15 test files failed for a real bug". The soft rules "had no teeth". Rule now ✓ (`.claude/rules/testing.md`): "Nothing else earns a test by existing: not a behavior, a state-table row, an acceptance criterion or a review finding." It caps new tests in CI with a `Test-budget: <reason>` escape. Eight days later PR #909 (title ✓) lets the tool write that line itself.
- N5 · alphaXiv OpenResearch (sox8502). PR #1241 ✓ (2026-11-30): a careful audit deleted "79 of 3,103 Rust tests", and "39 were restored" after bot review. Two days later PR #1272 ✓ merged anyway: "Removes the unit test suites and moves e2e behind a merge queue." Rule ✓ (`AGENTS.md`): "Don't add unit tests; extend a spec in `e2e/tests/` or add one for a distinct journey." No outcome data yet.
- N6 · Margins (harishm17, PR #84 ✓, 2026-11-10): 4,782 to 2,617 tests. "A second agent argued against each delete". Review "brought back 57 tests that were the only guard on spend, data loss, a race, a named bug". Vespin (ReviewStage, PR #5376 ✓, 2026-10-25): "The old policy had a minimum but no ceiling." "26 of the 28 rules are review-only today."
- N7 · Mastra core team (Abhi Aiyer, issue #27424 ✓, PRs #27574 ✓, #27386 ✓, #28468 ✓, 2026-10-17 to 11-18). Aim: "test each piece of agent-loop behavior once, on every engine, through the public API", against a scripted fake model server. One 4,628-line unit file with 102 cases became 10 scenarios plus 4 focused tests. "A full run went from ~14 min to ~90s with 4 workers." 52 hash-matched recordings became 2: "Any change to the request shape broke the hash". Flip ✓: a case that "checks the real provider's wire format" stays a recording, and unit tests stay for result-shape contracts.
- N8 · Limits of replay.
  - Pydantic AI (Kludex and DouweM, 2026-09-27 to 29): 1,435 cassette files ✓. "a test that stops sending a recorded request still passes" ✓ (cassetter PR #139). One 240-test file had been silently skipped.
  - OpenAI Cookbook with deepsense.ai (2026-10-09): across three live repeats, 23 of 108 questions flipped between pass and fail.
- N9 · Nathan Broadbent, DocSpring founder ✓ (2026-11-16), a month of his own CI: "Every Jest failure we could identify in CI that month came from the tests themselves". Flip: the unit spec that paid off called the real engine and checked a rule fixed in advance.

### What this changes for the seeds

- T1 · Words alone do not hold. N3 regrew 41% in three weeks with the rule written down. N4 and N6 say the same.
- T2 · Hard count caps do not hold either. N1 and N2 both shipped one and removed it within six weeks, and N2 saw workers "cut real asserts to fit". This backs the operator's 2a (no gate) with two fresh cases.
- T3 · Every audited cut deleted too much: 22, 39 and 57 tests restored, nine gaps in N1. The restored tests guarded auth, spend, data loss, races and outside contracts.
- T4 · "A fix must always ship a test. Deleting a test has no cheap path." is the growth cause N2 names (issue #230), and N4 names the criterion-earns-a-test rule. Akrogon has both lines (C1, C3, C6 below).
- T5 · End-to-end first has one measured win (N7) and one untested leap (N5). Replay proves the code still handles old answers, not that the recording is still used (N8). Single live runs are too noisy to gate on.

Not found in the window (81 web searches across the three agents): a post on this by Beck, Willison, Ronacher, Hashimoto, Böckeler or any large agent company. Escaped-bug counts after a cut. A team that went back from end-to-end to unit tests.

## Seed angle

### Where the rule lives in akrogon

- W1 · `skills/chart-issues/assets/standing-design.md`. Every leaf design must name it and write "its own interpretation of these rules" (last line). Thirteen of its nineteen bullets (lines 7 to 19) are about tests or proof. This is the one home for a core rule.
- W2 · `skills/chart-issues/assets/shapes.md:289`. The done-criteria shape lists the allowed proof forms: "the own-test, end-to-end, real-outside-call, live-run and model-choice forms". A recorded run is not on the list.
- W3 · `skills/plan-issue/SKILL.md`, `## plan.synthesis`. The planner writes the tests.
- W4 · `skills/implement-issue/SKILL.md` and `skills/check-issue/SKILL.md`. Both restate W1's sentence on test size. One rule has three copies.
- W5 · `src/phase.ts:653` with `src/test-files.ts`. The only script gate on tests.
- W6 · `src/verify.ts:697-700` keeps the 20 slowest test times on a merge row and no count. `src/flaky.ts` has no time window.

### The lines that cause stacking

- C1 · plan-issue: "A writes a test for each done-criterion no existing test or `checks` command already proves". The default answer to a criterion is a new permanent test.
- C2 · plan-issue: "Each condition a decision can reachably break gets a case that fails on that violation", and "an existing test that proves only the criterion's main result does not stand in for them."
- C3 · check-issue: "A new test needs no cited source, and a change or deletion without a real cited source is a defect."
- C4 · plan-issue: "a commit adding a case to an existing test file carries the `Test-Change` trailer". The gate filters `status === 'M' || status === 'D' || status === 'T'` (`src/phase.ts:653`). So at planning, a new test file is the only test move with no paperwork. Extending costs more than adding.
- C5 · standing-design line 12: "end to end only where smaller tests miss browser, runtime or wiring bugs" (copied into implement-issue and check-issue). Line 9: "End to end evidence with an artifact is required only when ... cannot be shown by a smaller check". This is the opposite of the operator's decision.
- C6 · check-issue: "For a proven bug the fixing seat commits one reproduction test". A missing test blocks when "a realistic Fix ... has no test". standing-design line 13: "keep every test that guards a real past regression". Each repair round adds a test that may never leave.
- C7 · standing-design line 15: "new behavior shows one deliberate break turning its test red". New behavior presumes a test.
- C8 · No seat, phase or command owns removing a test.

Evidence in this repo since 2026-11-04 (git, my run today): 215 test files added and 11 deleted. 201 of the 215 came in `test:` commits, which is the planning commit of C1. Existing test files were changed 2,818 times. Test lines grew +148,953 and −20,705, against +84,090 and −24,949 for other `.ts` files. So most growth is cases added to existing files. A rule about new files alone would miss it.

### How it becomes one core rule

The decision "does this result get a permanent test?" is made today by the planner, who is told to say yes (C1). Move it to charting, where the operator reads the handoff review.

1. standing-design gets one proof-order line that replaces the size sentences in lines 9, 10 and 12:
   - First, a recorded real run (the command, its output, kept by `akrogon run-check`).
   - Second, a kept end-to-end test that already goes red on a deliberate break. Add nothing.
   - Third, a step added to a kept end-to-end test.
   - Last, a new test file, only for an objective check, with its gap named.
2. `shapes.md:289` adds the record form, and each criterion names its form. A permanent test is then a chart decision. This matches 2a here ("a new one is a chart decision").
3. plan-issue, implement-issue and check-issue point at the standing-design line. The three copies go (C5).
4. One gate change in `src/phase.ts`: an added test file needs a `Test-Change` line too, and one line may cover a glob.

Corrections to A's wording:

- K1 names plan-issue and check-issue. The decision point is charting (W2). K1 without K2 does nothing, because extending costs a trailer and adding is free (C4).
- K2 "names the gap" is a sentence nobody can check. Ask for evidence: the kept tests' green output under the deliberate break that the new test catches. That is OpenClaw's question "Can the existing suite catch this defect?" answered by a run.
- K3 should count cases and test lines, not only files. The case count is free: the scan already "holds every `(pass)` or `(fail)` line" (`src/flaky.ts:44`).
- K4 should file one seed per test, not per rescue. This repo had 52 rescues in 235 merge verifies.
- K5 must say "extend a kept end-to-end test", not "build one". standing-design line 10 already bans a leaf building proof machinery. That line came from akrogon #79, where a 2,000-line proof rig cost about 12 hours in check.fix. Keep it.

### Seed count and order

Three seeds, not one and not five.

- K1, K2 and K5 share one cause (C1 to C8) and edit the same lines. K5 filed alone would add end-to-end tests on top of unit tests.
- K3 and K4 are different defects in different files (W6). seed-issue files "one report per observed defect".

Order: SD1 the rule, SD2 the counts, SD3 flaky. File all three the same day. SD1 first because this repo gains about 7 test files a day.

How to file SD1: use seed-issue's `## Operator decision (<name>, <date>)` section. Akrogon's door then treats it as "taken, never asked" (`chart-issues/SKILL.md`, seed-decision fork). The section may hold "only what the person's words decided, never the agent's own advice". So the operator's two quotes go there. K1 to K5 and this research go in a background section headed "proposed, not decided", which seed-issue writes only when the person asks for it. No open akrogon report covers this (`gh issue list -R Tamdoma/akrogon`, searches "test stacking", "new test", "regrowth", "vanity", "end to end": none open).

### SD1 text

Title: Lifecycle rules add a permanent test for each criterion, condition and fix, give deletion no cheap path, and rank end-to-end last (framework: 215 test files added, 11 deleted in 30 days)

- Operator decision: akrogon must not stack test on test, and this is a core part of akrogon. Default proof is small focused end-to-end tests like the framework's kept set: "Small focused E2E tests always beat unit tests, especially for non-deterministic stuff when doing agentic engineering." No `Done when:` line, because the operator stated none.
- Observation: the growth numbers above. Of 114 first-run red merge verifies, a source change followed at most 13 (`slots/map-rebuttal-B.md` X1).
- Location: W1 to W5.
- Reproduction: `git log --since=2026-11-04 --diff-filter=A --name-only -- '*.test.ts'` in Tamdoma/framework, then the same with `D` and `--numstat`.
- Expected behavior: as the operator decision states.
- Urgency: the framework's lean-tests cut regrows without this. No workaround inside a consumer repo.
- Suspected cause: C1 to C8, quoted. View: agent and operator. Not inspected: akrogon's own `tests/`, other consumer repos. Would disprove: a repo on the same rules with a flat test count. Related: #140 closed (same family, scripts standing in for judgment), #79 closed (source of the machinery rule).

### SD2 text

Title: Verify rows record no test-file, case or test-line count, so suite growth is invisible in `akrogon timing`

- Observation: a merge row keeps the 20 slowest tests (`src/verify.ts:697-700`) and no count. The framework has one merge check (`issues/config.yaml`: `verify: bun run framework:verify`), so 173 scripts are one row with no per-script time.
- Expected: Not provided. Related: #185 open (no command prints fix-loop rates).

### SD3 text

Title: A test rescued by rerun leaves no report, and `akrogon flaky` has no time window

- Observation: 52 of 114 first-run red merge verifies passed on rerun (`issues/verify-runs.jsonl`). Two files account for 18: `deploy-core.test.ts` 10, `unit-verdict-blocks.test.ts` 8. `akrogon flaky` takes no `--since` (`src/flaky.ts`). The door shows the list only at the next charting, as "an intake candidate the operator can confirm".

### What each seed could break or invite

- R1 · SD1, record first: a result proven once has no guard later. This is the accepted trade. It is safe only when the kept list names what must never break. T3 gives the list: auth, spend, data loss, races, outside contracts.
- R2 · SD1, extend first: agents pile unrelated steps into one end-to-end test until it is slow and one early failure hides the rest. No script can judge this. The reviewing seat does, and SD2's per-test time shows it.
- R3 · SD1, named gap: the reason line becomes boilerplate. N4's tool now writes its own exemption. The fix is evidence (a kept-suite run that stays green under the break), not a longer sentence.
- R4 · SD1, deleted build-time tests: a later repair pass reruns a proof command that names a deleted file. N2 hit this the day it shipped (issue #232). implement-issue and check-issue rerun "each done-criterion proof" after repairs, so a record-form proof must be a direct product command, not a test path.
- R5 · SD1, ledger deletions: a class cut removes the only guard (T3). The ledger needs a second reader for auth, spend and data-loss tests, as N6 did.
- R6 · SD1, repos with no kept end-to-end set (akrogon itself): the rule must fall back to "new file needs a named gap". It must not tell a leaf to build an end-to-end rig (#79).
- R7 · SD2: a count on a row invites a cap later (T2). Say in the seed that the count is data.
- R8 · SD3: one seed per rescue would file dozens. Dedupe by test title against open reports, which seed-issue's lookup already does.

### Objective checks and judgment

Objective, fit for a script under 4a:

- J1 · An added, changed or deleted test file has a `Test-Change` line, and a glob expands to real paths.
- J2 · A deleted path is listed in a ledger file that exists.
- J3 · Counts of test files, cases and test lines on the row. Recorded, never gated.
- J4 · The named kept test and the cited run output exist.
- J5 · A rerun rescue happened (`rerun.exit` is 0 after a red first run).

Judgment, for the reviewing seat:

- J6 · Whether the named gap is real.
- J7 · Whether a result is important enough to keep a test.
- J8 · Whether an added step belongs in that end-to-end test.
- J9 · Whether a deletion leaves a guard.

No count, ratio or cap decides any of J6 to J9. standing-design line 11 already says so: "no count, share, similarity score ... stands in for it".

### Two questions for the operator

- Q1 · Does a proven bug still earn a permanent test (C6)? N1 keeps one ("keep the cheapest test that fails on the same defect"). N2 folds it into an existing test. I recommend N2's form: red before and green after stay as the record, and the case joins a kept test or names its gap.
- Q2 · Should SD1 carry the research as a background section? I recommend yes, because akrogon's door will not re-ask a decided point and needs the cap evidence (T2) in front of it.
