# Seed drafts: lean-tests regrowth (A, 2026-12-04)

Drafts for `seed-issue`, revised after B's and C's final-shape checks (slots/seeds-check-B.md, slots/seeds-check-C.md), filed after the operator's read. Not filed. Taken: forks/regrowth.md `## Taken` (1a 2a, then 1a 2b 3a). Each body follows seed-issue `## Report`. Routing: the named paths are akrogon-owned, so the owner test routes to Tamdoma/akrogon.

---

## SD1

Title: Lifecycle rules add a permanent test for each criterion, condition and fix, give deletion no cheap path, and rank end-to-end tests last (framework: 206 test files added, 11 deleted in 30 days)

```markdown
Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-04)

- akrogon must not build and stack test upon test, and stopping that is a core part of akrogon. Operator: "We need to do everything possible so that Akrogon does not build and stack test upon test upon test." "we need to make it the core part of Akrogon."
- The default proof is small focused end-to-end tests like the ones the framework is building in its lean-tests chart; unit tests only for objective checks. Operator: "we also need to seed into Acrobat [akrogon] the fact that we want to do E2E tests like we are implementing them here. Small focused E2E tests always beat unit tests, especially for non-deterministic stuff when doing agentic engineering." and, 2026-12-03: "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests."
- Proof order for a done-criterion: a recorded run first; a kept end-to-end test that already catches the failure second, adding nothing; a step added to a kept end-to-end test third; a new test file last, only for an objective check, with a run showing the kept tests stay green under the break it catches (operator reply "1a" to the framework regrowth fork, seed K1).
- Adding a test file needs a cited reason as changing or deleting one does; a deletion listed in an approved cut ledger needs no further source, and one `Test-Change` line may cite a ledger glob (reply "1a", seed K2).
- A fixed bug gets no new test file by default: the red-before, green-after run is kept as the record, a lasting check joins a kept end-to-end test as a step, and a new file only with a run showing the kept tests stay green under that bug (reply "1a" to the seed-shape fork).
- The planner keeps the decision whether a result gets a permanent test, under this order (reply "2b" to the seed-shape fork).
- Done when: the brake itself is tested end to end, small scale: one small end-to-end test runs a sample leaf through the lifecycle and shows the planner reusing an existing test (a record or a step in a kept end-to-end test) instead of adding a needless new test file, with its deterministic part checking that an added test file without a `Test-Change` reason is refused. Operator: "we need to make sure this is tested e2e small scale, so we stop the agents from creating tests uncontrollably" (with reply "2b"), read as "1a" (the brake itself gets the test).

## Observation

In Tamdoma/tamdoma-framework, from 2026-11-04 to 2026-12-04, 206 test files were added and 11 deleted. Test lines grew +145,689 and -20,655, against +80,879 and -24,740 for other `.ts` files (fixtures excluded), so most growth is cases added to existing test files. Earlier framework charts (verify-speed, test-cost, suite-reshape, verify-revisit, suite-regrowth) each kept every test.

## Location

- `skills/chart-issues/assets/standing-design.md`, `### Standing design lines`
- `skills/chart-issues/assets/shapes.md`, done-criteria proof forms (aligned with the standing-design order; the planner keeps the decision)
- `skills/plan-issue/SKILL.md`, `## plan.synthesis`
- `skills/implement-issue/SKILL.md`, `## implement`, and `skills/implement-issue/brief-template.md`
- `skills/check-issue/SKILL.md`, `## check.review` and `## check.repair`
- `src/phase.ts` (`requireTestChangeCitations` with its status filter at line 653, and `requireFrozenCitations`), `src/test-files.ts`

## Reproduction

In Tamdoma/tamdoma-framework: `git log --since=2026-11-04T00:00 --until=2026-12-04T00:00 --diff-filter=A --name-only --format= -- '*.test.ts' | sort -u | wc -l` (206), the same with `--diff-filter=D` (11), and with `--numstat` for lines. Any leaf: `plan.synthesis` commits a test per criterion before product code; `check.repair` commits a reproduction test per proven bug.

## Expected behavior

As the operator decision states.

## Urgency

High. The framework's lean-tests chart cuts the test estate now, and ten more charts follow under the current rules, so the cut regrows. No workaround inside a consumer repo: the lifecycle skills and `src/phase.ts` set the rules.

## Suspected cause

Supported hypothesis: the lifecycle rules form a one-way ratchet.
- plan-issue: "A writes a test for each done-criterion no existing test or `checks` command already proves", and "Each condition a decision can reachably break gets a case that fails on that violation".
- check-issue: "A new test needs no cited source, and a change or deletion without a real cited source is a defect." "For a proven bug the fixing seat commits one reproduction test".
- standing-design: "end to end only where smaller tests miss browser, runtime or wiring bugs"; "keep every test that guards a real past regression".
- `src/phase.ts:653` asks a `Test-Change` trailer only for status M, D and T, so a new test file is the only test move with no paperwork and extending an existing file costs more than adding one.
- No seat, phase or command owns removing a test.
Whose view: both.
Files read: the Location files in the akrogon source checkout at `dbd2bc02` (matches the installed release); framework git history for the pinned window.
Not inspected or would disprove: akrogon's own `tests/`; other consumer repos. A repo on the same rules with a flat test count would disprove it.
Related reports: <seed-issue lookups at filing; known: #79 closed (proof machinery rule), #140 closed>

## Background: proposed, not decided (A with consultants B and C, 2026-12-04)

- What "small focused end-to-end test" means in the framework: headless, recorded model answers, fake outside services, seconds to run, no live model call.
- How the Done when test can be built: the gate case is a step added to `tests/phase.test.ts`; the planner's choice is shown by a recorded acceptance run on a fixture leaf, read by the reviewing seat, since a model's choice holds no expected value in a deterministic test. The gate alone shows only that a reason is demanded (10db's tool now writes its own exemption line). The counts from the counts report show whether later leaves stop stacking.
- Hard caps failed: OpenClaw added a total test-line cap (PR #182230, 2026-10-24) and removed it (PR #210294, 2026-12-03: "Those counts did not establish correctness or test value"); DorkOS reversed a ratio gate after 8 days (`ci/ledger/261201-034525-test-ratio-report-only.md`); cdowin/agentic-sdlc reversed its blocking rule text (#342, 2026-10-28: "A line count never stops work"; workers "cut real asserts to fit"). So counts stay data.
- Words alone regrew: T3 Code wrote "Extend before you add" and grew 41% in three weeks (PR #34559).
- Audited cuts over-cut: 22 (T3 Code), 39 (alphaXiv), 57 (Margins) tests restored, guarding auth, spend, data loss, races and outside contracts. A ledger deletion in those areas gets a second reader.
- Write-time questions that worked (OpenClaw `test-audit` skill): protected behavior; credible regression; "Can the existing suite catch this defect?"; "Extend rather than duplicate"; test through the caller.
- End-to-end first: Mastra moved a 102-case unit file to 10 scenarios plus 4 focused tests against a scripted fake model server (PR #27574); its engine run fell from ~14 min to ~90 s (PR #27386). Replay limit: a test that stops sending a recorded request still passes (Pydantic AI cassetter #139).
- A leaf extends a kept end-to-end test and never builds proof machinery (#79). A repo with no kept end-to-end set falls back to "a new file needs its gap shown by a run".
- Points the change must handle: `src/test-files.ts` also matches fixture, golden, testdata and snapshot folders, so the added-file trailer covers test-named files only, or one re-record needs many lines; repair passes rerun "each done-criterion proof", so a record-form proof is a direct product command, never a test path that may be deleted (cdowin #232); workers "write and edit no test", so a plan whose proof is a record names what the worker runs to check its build; a `Test-Change` glob counts only when it cites a cut-ledger file on disk; unrelated steps crammed into one kept end-to-end test are a review Fix.
- Sources: framework repo `issues/chart/lean-tests/slots/research-regrowth.md`, `seed-B.md`, `seed-C.md`.
```

---

## SD2

Title: Verify rows record no test-file, case or test-line count, so suite growth is invisible in `akrogon timing`

```markdown
Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-04)

- Verify rows record per-script wall time and counts of test files, cases and test lines, shown in `akrogon timing`; the counts are recorded, never a gate (operator reply "1a" to the framework regrowth fork, seed K3, and reply "3a" to the seed-shape fork: "counts on verify rows (files, cases, test lines, recorded never gated)").

## Observation

A merge verify row keeps the 20 slowest timed tests plus any timed failing test beyond them (`src/verify.ts` `durationsFor`), and no count of test files, cases or test lines and no per-script time. The framework runs one merge check (`issues/config.yaml`: `verify: bun run framework:verify`), so its whole suite is one command row.

## Location

`src/verify.ts` (`durationsFor`, `commandRow`), `src/timing-report.ts`, `src/flaky.ts` (`scanBunOutput` keeps timed lines only).

## Reproduction

Read any merge row in the framework's `issues/verify-runs.jsonl`: no count field; `durations` holds the slowest 20 plus timed failures.

## Expected behavior

As the operator decision states.

## Urgency

Medium. Without counts, regrowth after the lean-tests cut shows only when verify slows again. Workaround: ad-hoc git counts.

## Suspected cause

No field holds suite totals; the bun output scan keeps only timed test lines and ignores the run summary. Whose view: both. Files read: `src/verify.ts`, `src/flaky.ts` in the source checkout at `dbd2bc02` (matches the installed release). Not inspected or would disprove: `src/timing-report.ts` in full. Related reports: #185 open (no command prints fix-loop rates); <seed-issue lookups at filing>.

## Background: proposed, not decided (A with consultants B and C, 2026-12-04)

- Count test-named files apart from fixtures: `src/test-files.ts` matches fixture folders, and recordings (257 MB in the framework) would swamp a line count.
- akrogon sees the consumer's merge command, not its inner scripts; per-script time comes from runner output, which misses non-`bun test` commands. Say that boundary rather than hardcode the framework's wrapper.
- Hard caps failed in three projects (SD1 report); the count stays data.
```

---

## SD3

Title: A test rescued by rerun leaves no report, and `akrogon flaky` has no time window

```markdown
Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Operator decision (Ivan Juras, 2026-12-04)

- A test rescued by rerun gets one seed per test, not one per rescue, and `akrogon flaky` gets `--since` (operator reply "1a" to the framework regrowth fork, seed K4, and reply "3a" to the seed-shape fork: "one seed per rerun-rescued test and `akrogon flaky --since`").

## Observation

Through 2026-12-03, 54 of 117 first-run red merge verifies in the framework since 2026-11-23 passed on rerun (`issues/verify-runs.jsonl`, 249 merge rows); `deploy-core.test.ts` and `unit-verdict-blocks.test.ts` lead the rescued names. A rescue files no report by itself. `akrogon flaky` reads all history with no date filter.

## Location

`src/flaky.ts` (`flakyLines`, `flakyCommand`), `src/verify.ts` (`commandRow`, the `rerun` record), `src/akrogon.ts` (`flaky` dispatch).

## Reproduction

`akrogon flaky` in the framework; `issues/verify-runs.jsonl` merge rows where `commands[0].exit` is 0 and `commands[0].rerun.exit` is non-zero (`rerun` holds the first run).

## Expected behavior

As the operator decision states.

## Urgency

Medium. Rescued flakes stay silent until someone runs `akrogon flaky`; about half of the framework's first-run merge reds are rescues.

## Suspected cause

Rescues are recorded on the row but trigger no filing; `flakyCommand` takes no window. Whose view: both. Files read: `src/flaky.ts`, `src/verify.ts` in the source checkout at `dbd2bc02` (matches the installed release). Not inspected or would disprove: `src/land.ts` after verify. Related reports: framework #798 closed (deploy-core.test.ts slowness, not rescues); <seed-issue lookups at filing>.

## Background: proposed, not decided (A with consultants B and C, 2026-12-04)

- Who files: merge holds no seat, and seed-issue's lifecycle filing lists seats only. Filing needs a named owner: a script that writes the rescue as intake for the next seat or door, or a seat turn per rescue (paid). Not decided.
- File only for real test titles (skip `(script)`, `(unnamed)`, `(no test name)`), and dedupe against open reports by title so one host load spike does not file dozens.
```
