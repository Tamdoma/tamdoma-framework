# Re-open the cut rule, slot B

2026-12-05. Measured on `origin/main` `3b481fb0de` in a scratch clone with my earlier sort scripts (`slots/split-B-scripts/table.py`, `history.py`, `classes.py`, `areas.py`) and one new script, `/tmp/claude-1000/s/815423044422/scratchpad/newclasses.py`. Run history is `issues/verify-runs.jsonl`: 4,199 runs, 2026-10-14 to 2026-12-05.

## Measurements

- M1 · Today: 967 test files, 399,098 lines, 12,385 cases. Before lean-tests (`a68771f027`): 1,000, 407,062, 12,847. Five merged leaves removed 33 files, 2.0% of lines, 3.6% of cases.
- M2 · satellite-render-test-audit: 100 of 989 cases deleted (10.1%), 0 whole files, and a check repair then restored four regression reproductions (`implementation/yield-final.md`, commit `3b481fb0de`). Delete codes: CAUGHT 43, TEXT 29, DUP 25, NOFAIL 3. So 68 of 100 deletes existed only because another test catches the same thing.
- M3 · Locked by 2a: 161 files, 97,799 lines, 2,780 cases (walk-control 153, N1 8). Free: 806 files, 301,299 lines, 9,605 cases.
- M4 · Files red in any recorded run, any scope: 168 of 967. Files with a merge red followed by a source fix (catchers): 44. Files with merge reds and no source fix after: 115, with 247 red events. Catch events: 66. Flaky rescue events: 79. Of 313 decided merge reds, 21% led to a source fix.
- M5 · Free files never red in any recorded run, with no risk flag, not a spine, not a catcher: 427 files, 94,245 lines, 3,446 cases. Median 139 lines.
- M6 · Risk-flagged free files (my path and text flag): 296 files, 170,354 lines, 5,215 cases. The flag is broad. It holds 57% of free lines.
- M7 · Verify wall time: 10.9 minutes on the last green merge run, median 10.0 over 553 green runs since 2026-11-01. One run holds 47 `bun test` invocations, 13,258 tests, 45.3 summed minutes. The wall equals the slowest lane: `test:emdash-conversion`, 667 tests in 59 files, 611 seconds. Next: `test:satellite-network` 383 s, then 248 s, 238 s. `hooks:selftest` runs 6,206 tests in 217 s.
- M8 · Changed lines in the last 30 days: tests 177,248, source 515,310. Tests are 26% of the two.
- M9 · Seeded 10-file sample of one-leaf files (M5 subset, class K2 below): 7 test a real behavior with no other visible test, 3 are a one-case or wording check.

## Answers

**Q1 · Pick (a), with a different keep reason than the watch wrote.**

"Names a defect no other kept test catches" will not cut much. M9 shows most remaining files can name one, and M2 shows today's rule already deletes mainly duplicates. What remains after the garbage is real unit tests. Cutting them is a choice to accept a gap, not a proof question.

A keep reason must name one of four things:

- K-a: it is on the kept spine list.
- K-b: it guards a named critical path: protection negatives (held for N3), money and spend, data loss, an outside service contract, crash and kill recovery, races, migrations.
- K-c: it has a recorded catch, meaning a red followed by a source fix (the 44 files in M4).
- K-d: it is an objective static check (types, lint, schemas, `contracts:verify`).

"Unique" alone is not a keep reason. A wrong delete is caught by the kept spines and by restoring the file from git when a later defect names its area. A leaf that touches the code writes its red-before proof again as a record (signposts 3a).

**Q2 · No per-delete proof outside K-b.** Outside risk areas the proof is the script list plus one reviewer reading the list per area. The plant and the second agent stay only for K-b deletes, and protection negatives stay untouched until N3.

**Q3 · Protected classes.**

| Class | Size | Pick |
|---|---|---|
| Catchers | 44 files, 44,320 lines, 1,173 cases | stay protected, it is K-c |
| Kept spines | 15 files, 20,979 lines, 489 cases | stay protected here, the planned spine trims own them |
| Walk-control replays | inside the 153 locked files | stay, locked by 2a |
| Step-bench files | three support files, locked | stay |
| Renderer sweep | not measured, no test file is named for it | audited under the new rule if it sits in a slow lane (M7) |

**Q4 · Script classes.** Counts on today's main.

| Class | Predicate | Count | Verdict |
|---|---|---|---|
| Unrun risk-flagged | no package script reaches the file, risk flag set (step 1 moved these to audits) | 18 files, 4,166 lines | accept. A test nothing runs catches nothing. Protection negatives among them wait for N3 |
| K2 one-leaf proof | all commits from one leaf slug, first commit before 2026-11-21, never red, no risk flag | 120 files, 13,809 lines, 589 cases | **reject as a garbage class**: 7 of 10 sampled test a unique real behavior (M9) |
| Never red, edited 5+ times in 30 days | no red in any run, 5 or more commits since 2026-11-05, no risk flag | 49 files, 26,267 lines, 906 cases | reject as garbage, same reason. Use it as the first batch under Q1 |
| All-text asserts left after step 1 | every expect is a text match, no file, parse or hash signal | 4 files, 468 lines | accept, too small to matter |
| Byte-freeze pins outside parity | 64-hex literal or snapshot match | 4 files, 1,342 lines | not sampled, send to audit |
| Covered by a kept spine | needs per-test coverage data | not measurable by script | reject |

Watch option O3 alone yields about 22 files. The script is useful as the list builder for Q1, not as a garbage detector.

**Q5 · Two goals, no size target.**

- A time box of 90 minutes of implement per leaf. The scripted leaf took 13 minutes for 30 files. The audits took 3 to 6 hours for 13 to 111 cases.
- Verify wall time of 6 minutes. Case count barely moves it (M7). It needs the `test:emdash-conversion` lane cut or split to under 6 minutes, then `test:satellite-network`. That is one small leaf.

A size target invites deleting the wrong things, because the remainder is not garbage (M9).

**Q6 · Leaves.**

- Three long-running leaves in implement (satellite-content, deploy, site-build): cut short. Land the verdicts already made, start no new plants, hand the rest to the new rule.
- hook-guard-test-audit (24 minutes in): stop and re-brief. Check it against lean-check-classes classes 4a, which holds this leaf until that chart's handoff.
- Three audits in plan: re-brief before implement.
- Five merged: no second per-case pass. One repo-wide script-list leaf covers their areas. 116 of the 427 files in M5 sit in merged areas, and 38 more in satellite plan and content.

**Q7 · End state.**

| Step | Files | Lines | Cases |
|---|---|---|---|
| Today | 967 | 399,098 | 12,385 |
| After Q1 on the never-red, no-risk set (M5) | 540 | 304,853 | 8,939 |
| After a judgment audit of the risk-flagged set at 20 to 30% of cases | about 450 to 500 | not estimated | about 7,400 to 7,900 |
| After lean-walk-control cuts its 153 files at a similar rate | about 350 to 400 | not estimated | about 6,000 to 6,500 |

The first row is measured. The last two are my estimates. Verify wall time stays near 10 minutes through all of it unless the two slow lanes are handled, then about 4 to 6 minutes.

Limits: "never red" covers 52 days of recorded runs only. A test of code nobody touched in that time looks idle and may still be the only catcher. The risk flag is a text match, so K-b needs a real list from N3 before the risk set is audited.

## Research

- S1 · Nothing dated and first-hand found beyond `slots/research-regrowth.md`. Searches, 2026-12-05: "deleted most of our unit tests AI agent generated test suite bloat kept end-to-end tests 2026", "deleting tests coding agents test suite too large maintenance cost lessons November 2026", plus two follow-ups.
- S2 · One counter-signal, not page-verified: a LinkedIn post by Andrei Karabaev (https://ru.linkedin.com/in/andrei-karabaev, undated in the result) reports a Spring Boot suite cut by 26% that made things worse for the agents working in the repo. I could not read the reasoning. It is a reason to cut in batches by area and watch the next leaves.
