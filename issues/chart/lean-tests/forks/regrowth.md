# Stopping regrowth

## Question

1. Which akrogon seeds to file now (8a)? (a, rec) four seeds at once: K1 `plan-issue` and `check-issue` prove a done-criterion by a recorded run first, extend a kept test second, and add a test file only for an objective check no kept test covers; K2 the citation rule made symmetric: an added test file names the gap it fills, a deletion listed in an approved cut ledger needs no more source, and `Test-Change` accepts a class glob; K3 per-script wall time and the test-file count on verify rows; K4 a rerun rescue files a seed, and `akrogon flaky --since`. (b) K1 and K2 only, the two that cause growth; K3 and K4 later.
2. Framework side? (a, rec) a short named list of kept end-to-end tests (a new one is a chart decision); two objective checks in `cheap`: no `run-*-proof.ts` file, and no single fixture file over a size set in the fixtures fork; a merge-verify time target recorded from the time measured after this chart's cuts, no gate. (b) as (a) plus a time gate that fails verify over the target. (c) the list only.

### Carries

Signposts Taken and corrections (forks/signposts.md): 3a proofs are records, not new permanent tests; 4a with the deterministic-code rule and the eleventh-message correction (few fast headless end-to-end tests, deterministic tests only for objective things, kept to a minimum); 8a carries. Split 3a: renderer versions out of verify, renderers and pins stay. Twelfth message: digital twins "only when needed so tokens aren't wasted for non-important things". Map: slots/map-merged.md with "After rebuttals".

## Findings

- Growth (git, checked 2026-12-04): 215 test files added and 11 deleted since 2026-11-04.
- Cause (akrogon, checked): `skills/plan-issue/SKILL.md` writes a test for each done-criterion no existing test proves; `skills/check-issue/SKILL.md` adds a reproduction test per proven bug and lets B never delete a case, and changing or deleting a test needs a cited source in a `Test-Change` trailer. Adding is easier than removing (B F11).
- Earlier charts verify-speed, test-cost, suite-reshape, verify-revisit, suite-regrowth all kept every check and made verify faster; nothing limits count (B F12).
- Caps: the operator's 2026-10-13 words "don't put any caps, it must not be the solution" were about browser throttling (`issues/chart/test-cost/forks/browser-cost.md`); B rejects a time gate, C keeps a recorded target, both accept the two file checks (map-merged F8, R6).
- Timing: seeds land in akrogon on its own schedule, so filing early covers charts 4 to 13 (B, C rebuttals).
- Research: practitioners-B P3 Schmalbach (6,000 tests to 63; whole suite under a minute; a new test needs a good reason), P2 Broadbent (keep a test that checks a decided rule, drop snapshots), P4 Tornhill (one failing end-to-end test per change; agents delete tests to get green), P5 Dan Luu (TDD instructions doubled tests with no correctness gain).

## Seed shape (round 2b, after the operator's research ask)

Research: slots/research-regrowth.md (A), slots/seed-B.md, slots/seed-C.md. A spot-checked the akrogon lines both quote (check-issue "A new test needs no cited source", `src/phase.ts:653` filter on M, D, T only, standing-design "keep every test that guards a real past regression", `src/verify.ts:700` slowest 20).

- Agreed (B, C): the rule lives once in `skills/chart-issues/assets/standing-design.md` as a proof order that replaces the "end to end only where smaller tests miss" lines; plan-issue, implement-issue and check-issue point to it; `src/phase.ts` asks a `Test-Change` line for an added test file too, and one line may cite a cut-ledger glob; counts are recorded, never gated (cdowin #342, DorkOS, OpenClaw #210294 each removed a hard cap within 8 days to 6 weeks).
- Words alone regrow: T3 Code wrote "Extend before you add" and grew 41% in three weeks (B N3). Every audited cut over-cut: 22, 39 and 57 tests restored, guarding auth, spend, data loss, races, outside contracts (B T3).
- B only: the keep-or-not decision moves to charting (`shapes.md:289` gains a record proof form, each criterion names its form); "names the gap" becomes evidence: a kept-suite run that stays green under the break the new test catches; K5 says extend a kept end-to-end test, never build a rig in a leaf (akrogon #79); three seeds (rule, counts, flaky); the seed's Operator decision section holds only the operator's words, research goes in a background section.
- C only: two seeds (rule; counts with flaky); bug repros separate from kept tests (OpenClaw #205870).
- Open for the operator: 2b.1 a proven bug's test; 2b.2 who decides a permanent test; 2b.3 seed form.

## Taken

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
