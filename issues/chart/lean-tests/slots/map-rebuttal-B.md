# Map rebuttal B: lean-tests

Slot B, 2026-12-03. Disagreements only. I did not read the other slots' map files.

## Corrections to the merged map

- X1 · My own repair split was wrong, and the merged "real leaf breaks are about 32 to 37 of 235" inherits the error. My first method diffed two leaf commits, so a rebase onto a newer main counted as a repair. Recomputed with each run's `patch_base`: for every final-red run and the same leaf's next merge run, I hashed the leaf's own patch per file (`git diff <patch_base> <sha> -- <file>`, changed lines only, `issues/` ignored) and compared. All 235 rows carry `patch_base` (`issues/verify-runs.jsonl`). Result for the 62 final reds:
  - 21 leaf patch unchanged (17 next run green, 4 next run red). This matches C's 21.
  - 28 leaf changed only tests or fixtures.
  - 7 leaf changed both.
  - 6 leaf changed only source.

  So of 114 first-run reds: 52 rescued by rerun, 21 final red with no leaf change, 28 fixed in tests or fixtures alone, 13 fixed with a source change. Flaky or not caused by the leaf is 73 of 114 (64%). A source change followed at most 13 of 235 runs (5.5%). These numbers replace "23 of 55 ... 30 both, 2 only source" and "32 to 37". The planted-defect sample draws from the 13.

- X2 · F2 "Differ on mixed files: a model reads each area with history (A,B PQ1)" is not my position. My PQ1 and L3 say a script lists the files behind real repairs and the class members. No model reads areas. Tag that line A only.

- X3 · Dropped fact that bears on F3: the flakes are not caused by other runs on the machine. 220 of 235 merge verifies overlapped no other merge verify, and 28% of their non-final runs were still rescued (my map F5b, from start and end times in `verify-runs.jsonl`). The cause is inside one run. This supports C's lane limit and my serial group, and it rules out an akrogon-side queue fix.

- X4 · F5 "first, because `verify-aliases.test.ts` blocks unwiring (C)" is half right, and the half matters for F3 and F6. Deleting a test file does not trip it: orphan detection keeps only files where `tree.isFile(file)` is true (`verify-aliases.test.ts`, test "framework:verify closure preserves fast steps, base verify files and base verify names"), and a dropped script is excused when every file it runs is deleted (test "a dropped base script is excused only when every file it runs is deleted"). What it does block is taking a file or script out of verify while the file stays. That is exactly F6 (renderer loops) and "emdash out of default verify". It also pins the seven `framework:verify*` names (test "the verify lane namespace is exactly the pinned script names"). So neither "wiring last" as I wrote it nor "wiring first" as a full collapse is right. See F5 below.

- X5 · F7 "replacing ... orphan tests (C)": confirmed in part, and it narrows the claim. The five `check-formspark-*.test.ts` files under `.claude/workflow/scripts/` are named by no `package.json` script (grep `check-formspark` in `package.json`: no hit). The seven Formspark tests under `integrations/tests/` are not orphans: `test:integrations` runs `bun test --isolate ./integrations/` (`package.json:19`). Formspark provisioning appears in one live blueprint, `advertising-landing-page.md` (`prep/forms-provision`, line 914), and in no website blueprint (grep over `.claude/workspaces/website/blueprints/`: no hit).

## Positions on the open differences

- F1 · I hold E9 and E4, under A's rule (a new test only where an outcome has none). C's "website build plus gates" is my E3 and already exists as `thin-build.test.ts`, so it is not a new test. E9 drives the hooks from outside (JSON on stdin, the CLIs), so it should be written as the acceptance test lean-walk-control rebuilds against, not after it. A Formspark spine belongs in the set only if the operator keeps the landing-page lane's provisioning step as an important outcome (X5).

- F2 · I move toward C on mixed files: leave them until a spine replaces them or their chart touches them. I do not move on pure-class files: cut them now, by script-made lists. The reason is X1. 28 of 114 first-run reds were fixed in tests or fixtures alone, and ten later charts will merge through this suite.

- F3 · Do C's named cause fixes and my serial group together. With X1 this fork covers 64% of first-run reds. On `TAMDOMA_VERIFY_JOBS=4`: take it as a measured first step, judged by the rescued share. The operator's 2026-10-19 rule still applies: "a red seen only under the new parallelism drops that move or is fixed at its source, never retried or relaxed" (`issues/chart/suite-reshape/forks/lanes.md:37`). A lower lane limit is a relaxation, so it does not close a flaky test's cause. On emdash I agree with C: out of default verify pending N1. It needs the allow-list or the pin removal from X4.

- F5 · Split it. First, a small leaf removes the three pins in `verify-aliases.test.ts` that block "out of verify, file stays" (orphan detection, dropped-script rule, pinned lane names). That unblocks F6 and emdash. The full collapse to roots still goes last, after the cuts, so 935 files are not rewired twice. I hold "deleted", not C's 40-line replacement: with one glob per root, the only wiring fact left is that each root ran more than zero tests, and the command checks that itself.

- F7 · I hold "no new twin by default" and narrow my disagreement with C. A 120-line Formspark fake is cheap and the base URL is already injectable (`integrations/formspark/client.ts:55-62`). It is needed only if F1 keeps a landing-page provisioning spine. The 160 KB proof runner and its five unwired checks go under the proof-runner class either way. Nothing runs them today, so deleting them needs no replacement.

- F8 · I accept C's file checks and reject C's hard time budget.
  - Fixture total and largest-file size are facts with one right answer. They cannot flake, and they fit the 4a rule. The operator's "don't put any caps" was said about browser processes on a host (`issues/chart/test-cost/forks/browser-cost.md`), so it does not settle this. Ask the operator. I was wrong to cite it against all of C's caps.
  - A time gate would add reds. The same suite has a 447 s median and a 723 s p90 (`verify-runs.jsonl`). Record the time (my K3), do not gate on it.
  - C's `Test-Change` class glob is required, not optional: the gate wants one trailer line per changed or deleted test file (`AK/src/phase.ts:646-661`), and a class cut deletes dozens.
  - My named list of kept end-to-end tests stands beside C's checks: the list guards which tests, the checks guard bytes.

## Fork order

F1 first is right. Three changes:

1. Ask F7 inside F1. The only open twin question is whether a Formspark spine is in the kept set.
2. Ask F8 second. The seeds need lead time in akrogon, and the suite grows by about 7 test files a day while this chart runs (205 added in 30 days, my map F1).
3. Put F3 before F2, with F6 and the X4 pin removal inside it. It covers 64% of first-run reds, every later leaf merges through it, and apart from the emdash mark it needs no class approval.

Order: F1 with F7, F8, F3 with F6, F2, F4, F5.
