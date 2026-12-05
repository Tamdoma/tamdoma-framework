# Seeds check B

Slot B, 2026-12-04. Other slot's return not read. Akrogon read at `dbd2bc02` (source and installed release match).

## 1. Operator decision sections

- D1 · SD1, default-proof line. "Recorded model answers, fake outside services" are A's words. The operator said "like we are implementing them here", "Small focused", and on 12-03 "headless", "fast and cheap". Move those to Background.
- D2 · SD1, proof order, citation, bug and planner lines. These were decided by option replies, which seed-issue allows ("words pointing at a fix settled earlier in the same session"). Put the reply beside each line.
- D3 · SD2 cites the wrong reply. "2a: no time gate" was about the framework's merge-verify time. The right source is round 2b "3a", whose text reads "counts on verify rows (files, cases, test lines, recorded never gated)". Background lists "Count cases and test lines too" as not decided. It is decided. Move it up.
- D4 · SD3, same slip. 3a decided "one seed per rerun-rescued test". Background lists it as proposed. Move it up.

## 2. The 2b reading and the Done when line

- RA (A's): the new rule itself gets a small end-to-end test in akrogon.
- RB: leaf work is proven by small end-to-end tests, and that is what stops uncontrolled tests.

RA is fair, because the words were attached to 2b. It is not certain. "The rule is proven by" is A's wording, and a `Done when:` line is locked and never re-asked. Recommendation: Done when carries only the quote, the RA reading stays in Background, and A asks the operator one line at their read.

Under RA the split has one gap. The planner's choice is the part that stops agents, and it is read, not tested. The gate case shows only that a line is demanded. SD2's counts on later leaves are what show "agents stop". Say so in Background.

`tests/phase.test.ts` already covers the `Test-Change` gate, so under SD1's own order the gate case is a step added there.

## 3. Facts

- X1 · "215" does not reproduce. `--since=2026-11-04` slides with the time of day and prints 218 now. Pinned (`--since='2026-11-04 00:00' --until='2026-12-04 00:00'`): 206 added, 11 deleted, 194 in `test:` commits, test lines +145,689 and −20,655, other `.ts` +80,879 and −24,740 (fixtures excluded). Use the pinned command.
- X2 · "Four earlier framework charts cut verify time and none reduced the test count" has no source. The count half holds (`map-B.md` F1). The time half is unchecked.
- X3 · "Removed" is too strong for cdowin: it reversed the rule text, but its check still fails over a cap a repo sets. My seed-B T2 was loose here. DorkOS is in neither `research-regrowth.md` nor `seed-B.md`, so I cannot check it.
- X4 · Mastra: "~14 min to ~90 s" is the Inngest engine run (PR #27386), not the 102-case file move (PR #27574).
- X5 · SD2 "`durations` holds at most 20 entries" is wrong. Failing tests beyond the top 20 are appended (`src/verify.ts:703-707`). Ten merge rows hold more, up to 110.
- X6 · SD3 "52 of 114" was a snapshot at 235 rows. Through the end of 12-03 it is 54 of 117 (249 rows).
- X7 · SD3 Reproduction: a row has no top-level `exit`. A rescued row has `commands[0].exit` 0 and `commands[0].rerun.exit` non-zero. `rerun` holds the first run (`src/verify.ts:769-775`).
- X8 · SD3 "fixed October entries lead the list" is wrong. `akrogon flaky` prints newest first: 260 lines, 5 from October at the bottom.
- X9 · SD3 "No report was filed for any" is unchecked. Framework #798 (closed 11-21) covers `deploy-core.test.ts` slowness.
- Checked and right: origin repo, operator name, every akrogon quote, section, function and line reference, #79, #140, #185, and the other research quotes.

## 4. Left out

- R1 · `src/test-files.ts` also matches `fixtures`, `golden`, `testdata` and `__snapshots__` folders. A trailer per added file then hits every new recording file, and one re-record adds many. The glob must cover adds, or the add gate covers test file names only.
- R2 · "The gate on an added file is the part that holds" overclaims. The gate checks that a line exists. 10db's tool now writes its own exemption line (seed-B N4).
- R3 · SD3 names no filer. A rescue happens in merge, and "Merge holds no seat". seed-issue's `## Lifecycle filing` lists seats only. Filing then means a paid model turn per rescue, or a script that skips seed-issue's inspection.
- R4 · Repair passes rerun "each done-criterion proof". A proof command naming a test deleted before merge goes red (cdowin issue #232).
- R5 · plan-issue commits tests "before any product code" and workers "write and edit no test". The draft does not say what a worker builds against when the proof is a record.
- R6 · SD2 test lines counted by `test-files.ts` include fixtures (257 MB here), so recordings swamp the number. Count test-named files apart.
