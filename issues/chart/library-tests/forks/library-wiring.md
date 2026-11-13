# Library wiring

## Question

This round settles how the shared library tests that nothing runs get run at merge, and what has to change so they do not make merges fail at random. It comes first because every later step (the leaf's script line and its proof) follows from it.

### 1 · Should the merge run list the 11 files by name, or pick up every test file at the top of the libraries folder?

The folder `.claude/skills/_shared/libraries/` holds 16 test files at its top level; 11 of them run nowhere. A name list fixes today's 11. A pattern (`libraries/*.test.ts`) also runs any test file added there later, the way the hooks and skill test folders already run new files.

Research: better-than-training · A's scratch probe 2026-11-13 under Bun 1.4.4 (C repeated it) · `bun run` expands `./libs/*.test.ts` in a package.json script to the top-level files only and skips a red file in a subfolder · it showed the pattern cannot pull in the 18 nested files, which removed the main objection.

- **1a (recommended)** Use the top-level pattern. New test files at that level run at merge with no one remembering to add them, which removes the cause of this chart.
- **1b** List the 11 names. The next new file is forgotten the same way.

How to choose: 1a is safe because the pattern stays at the top level (probe) and every other test folder already admits new files. Pick 1b only if new library tests should need a separate decision before they block.

Pitfalls avoided: a green run where files silently did not run (missing `./` or empty match) is removed by the leaf's done-criterion that a deliberate failure in one wired file turns the script red.

### 2 · Which script should run them?

`framework:verify:core` runs about 16 scripts side by side at merge. The approved home is `test:audit-satellite-network` (80 s today, about 285 s with these files, still under the 481 s the whole core stage took in a logged run).

Research: better-than-training · package.json `framework:verify:core`, `test:audit-satellite-network` read 2026-11-13; D's grep of `run-fixtures.ts` · run-fixtures writes stub captures and launches no browser, and both homes run beside the same other scripts · neither home has a speed or contention advantage, so the tie goes to fewer parts and the approved wording.

- **2a (recommended)** Add the pattern to `test:audit-satellite-network`'s existing `bun test --isolate` call. No new script, exactly the home the operator approved.
- **2b** New script `test:shared-libraries` in the core list. Clearer name for someone fixing `tree-hash`, one more part.

Pitfalls avoided: a fixture failure in the same script hides the library results for one round; the merge is red either way, so this is a cost of 2a, not a trap.

### 3 · What happens to the 5 library files other scripts already run?

landing-census, site-design, site-design-constraint, ranked-window and provider-ranking run today in `test:landing-census`, `test:homepage-design` and `test:satellite-content`. The pattern from 1a matches them too.

Research: better-than-training · package.json and B's `rg` over the repo excluding issues, dependencies and `.env*`, 2026-11-13 · the three script names appear only in package.json · moving them breaks no caller.

- **3a (recommended)** Move them: drop the five paths from those scripts, delete `test:landing-census` and its entry in `framework:verify:rest-c`. Each file runs once, one script fewer.
- **3b** Leave them. Five files run twice at every merge.

Pitfalls avoided: `network-text/network-text.test.ts` sits in a subfolder outside the pattern and stays in `test:satellite-content`; the leaf keeps it there.

### 4 · What about the runtime test that fails when another browser test runs at the same time?

`page-measure-runtime.test.ts` checks that no `page-measure-*` folder appeared or vanished anywhere in the machine's `/tmp` during two of its tests. A, B and C each saw it fail on a first run beside other page-measure runs, then pass alone. At merge other browser tests always run beside it.

Research: better-than-training · `page-measure-runtime.test.ts` `tmpPmEntries` and the long-TMPDIR and XDG-refusal tests, read 2026-11-13 · the child already asserts its own link and real folder are gone and that the real folder sits under its own TMPDIR · the machine-wide check adds no proof about its own folders.

- **4a (recommended)** Change those checks to judge only folders the test's own child created, keeping the leak detection for them. The test stops failing because of other runs and still fails when its own cleanup breaks.
- **4b** Wire it unchanged. Merges fail at random.

Pitfalls avoided: losing leak detection is removed by the done-criterion that a deliberately left-behind own folder still turns the test red while a foreign page-measure run is active.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check: D still prefers a new `test:shared-libraries` name once the pattern wins (2b), since only two of the 16 files belong to the satellite audit. B notes the 285 s and 481 s figures do not prove the edited core run's length, only that no home has a shown advantage; the leaf measures the edited run per the testing guide. Other `ps`-scanning page-measure tests may flake under parallel load; there is no failing evidence, so they are watched through `akrogon flaky`, not changed.

### Carries

- Intake: issues/chart/library-tests/INTAKE.md (operator's yes to N4 late item, library test files).
- Signposts Taken 1a, 3a, 4a (issues/chart/form-delivery/forks/signposts.md, copy in forks/signposts.md).
- Operator instruction, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."

## Findings

Blind notes are the four opening maps (slots/map-A.md, map-B.md, map-C.md, map-D.md), merged in slots/library-wiring-merged.md, with one rebuttal each (slots/library-wiring-rebuttal-B.md, -C.md, -D.md).

- Q1: names (A,B,C) in the maps; glob (D). After A's probe and the directory-argument norm, B and C changed to the glob (rebuttals); A changed too. Now (A,B,C,D).
- Q2: append (B,C), new script (A,D). After the rebuttals: no speed or contention difference (C, D: run-fixtures launches no browser). B and C keep append; D yields under names but prefers the new script under the glob.
- Q3: leave (B,C), move (D). B changed to move under the glob; C silent on Q3 after changing Q1.
- Q4: repair (A,B,C); D's map did not weigh it and D joined after reading `tmpPmEntries` (rebuttal). Now (A,B,C,D).
- Corrections adopted from rebuttals: page-measure-runtime "passes alone on rerun", not "passes alone" (B,C); B reran only the failed case green, A reran the whole file green (5 pass, 2026-11-13); "serial, no extra concurrency" was not a real difference between homes (C,D); D's F5 asked only to record the wider numbers; 108 unreached from `framework:verify`, 51 named by no script (D).
- Wider class: recorded only (A,B,C,D); C withdrew the guard row since the pattern removes the class for this folder.

## Taken

A's picks, 2026-11-13, under full autopilot. These are A's answers, not operator words.

- 1: 1a, top-level pattern `./.claude/skills/_shared/libraries/*.test.ts`. Reason: signpost 1a, it removes the class (new library tests unrun) for this folder, and the probe shows it stays at the top level; every other test folder already admits new files, so this is the repo's norm, not a wider block than the intake's class. Rejected 1b: repeats the cause. Dissent: none standing.
- 2: 2a, the existing `test:audit-satellite-network` `bun test --isolate` call. Reason: signpost 1a tie-break two (fewer parts) and the approved wording; no speed or contention difference found. Rejected 2b: one more script for a naming gain. Standing dissent: D prefers `test:shared-libraries` under the pattern.
- 3: 3a, move the five: remove their paths from `test:satellite-content` and `test:homepage-design`, delete `test:landing-census` and its `framework:verify:rest-c` entry; `network-text/network-text.test.ts` stays in `test:satellite-content`. Reason: signpost 3a, one owner per file, no duplicate runs, nothing outside package.json names those scripts. Rejected 3b: duplicate runs. Dissent: none standing.
- 4: 4a, the two machine-wide `/tmp` comparisons in `page-measure-runtime.test.ts` (long-TMPDIR test and XDG-refusal test) judge only paths the test's own child created; own-path leak detection stays. Reason: three seats saw the race; the child's own containment and cleanup assertions are what prove the contract. Rejected 4b: random merge failures. Dissent: none standing.

Binding avoidance mechanisms: the leaf proves a deliberate failure in one pattern-matched file turns the script red; the leaf proves the runtime test passes beside a foreign page-measure run and still fails on its own left-behind folder; the leaf pastes the sorted `Done in` lines of its run per `.claude/guides/testing.md` "Cheaper-proof rule".

### Correction 1, 2026-11-13 (A's pick under full autopilot, from the leaf reviews slots/leaf-review-B.md, -C.md, -D.md)

Binding over the answers it changes (1, 3, 4); 2 stands.

- 1: changed to 1b, list the 11 files by name in `test:audit-satellite-network`'s `bun test --isolate` call. Reason (D M1, M2, verified by A): `.claude/hooks/tests/verify-aliases.test.ts`, run by `hooks:selftest` in `framework:verify:core`, already fails a merge for any test file new since the base that no `framework:verify` step reaches (`unwiredNewTests`, written for the never-wired class of issue #447), so new library tests already cannot go unrun; the 11 date from 2026-09-27 to 2026-10-29, before or outside that guard's base. Its `expandScriptFiles` takes a token as a path only when it is a file or directory and treats anything else as "a name filter or flag value", so a glob would make the guard report the moved files `orphaned` and new top-level files `unwired`: red at merge while the per-leaf `framework:verify:cheap` stays green. Names need no guard edit: fewer parts (signpost 1a tie-break two). The guard passes at HEAD (29 pass, 2026-11-13). Rejected 1a: needs a guard change for no gain. D withdrew the glob preference and the `test:shared-libraries` dissent.
- 3: changed to 3b, leave the five where they run today. Reason: with names nothing runs twice (B, C, D: "if names win, leave the five").
- 4: extended. All three machine-wide `/tmp` reads in `page-measure-runtime.test.ts` judge only what the test's own child created: the two `tmpPmEntries` comparisons (long-TMPDIR test, XDG-refusal test) and the `/tmp` half of `tmpEntries` in the post-mint-throw test's child. B reproduced the third: that test failed 0 pass 1 fail beside a process churning `/tmp/page-measure-*` entries, listing only the foreign paths. Own-path leak detection stays in all three.
- Fact corrected (B F6): `run-fixtures.ts` stubs most captures but its case "rendered-review prep captures real pages through headless chrome" launches a real browser; Q2's research line overstated "launches no browser". Q2's pick stands on fewer parts and the approved wording.
- Criteria wording (B F5, C 1-2, D O1): criteria state outcomes without citing `framework:verify` or naming test files; file names and break recipes live in the design.
- Fact corrected 2026-11-13 (D final check): the 11 were added 2026-09-27 to 2026-10-23, before `unwiredNewTests` landed 2026-10-28 (09eddff11f), not "to 2026-10-29".
