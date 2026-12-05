# Cut B: how tests get cut

Slot B, 2026-12-04. I did not read `cut-C.md`. Numbers marked (script) come from a throwaway script I ran today over all 950 `*.test.ts` files and `issues/verify-runs.jsonl`. The method is in section 1.

## 1. What I measured

One table, one row per test file. Signals from the file text: lines, cases, whether it imports source or spawns a process, whether it reads files, count of `toContain` and `toMatch` asserts. History: commits that changed it since 2026-11-04 (`git log --diff-filter=M`), and every failure name in `verify-runs.jsonl` mapped to its file by test title. For each final-red merge verify since 2026-11-23, I compared the leaf's own patch (`patch_base..sha`, per file) with its next merge run, as in `map-rebuttal-B.md` X1.

- M1 · 950 test files, 401,659 lines, 12,665 cases.
- M2 · 57 files import no source and spawn nothing (8,680 lines). 26 of them hold text asserts. These cannot catch a behavior defect.
- M3 · 512 files run code, read files and hold text asserts (314,452 lines). This matches A's 541 and 314k.
- M4 · Inside those 512, text asserts are 7,596 of 37,542 `expect` calls (20%). The median file has 21% text asserts. Only 3 files are 80% or more text.
- M5 · 777 of 950 files never failed in any recorded run (names exist since 2026-11-12). 173 failed at least once.
- M6 · 64 final-red merge verifies in 247 rows: 23 with no leaf change after, 28 fixed in tests or fixtures alone, 13 with a source change.
- M7 · 32 test files were red in a run that a source change followed. I call these catchers. 64 other files were red only in the 51 runs that no source change followed.
- M8 · 28 files have rerun rescues, 77 events. Six files hold 46 of them (`deploy-core.test.ts` 11, `chain-recorded-audit.test.ts` 9, `unit-verdict-blocks.test.ts` 8, `add-offer-sitemap.test.ts` 7, `redeploy-reconcile.test.ts` 6, `static-parity.test.ts` 5).
- M9 · 111 files were changed 5 or more times in 30 days and never failed (109,004 lines, 27% of all test lines).
- M10 · By area: `.claude/hooks/tests` is one flat folder of 420 files and 183k lines. Skills hold 435 files in 33 folders. Emdash-named files: 97, 29,831 lines, 23 ever failed, 21 rescue events.
- M11 · Signals that are not classes: 208 files hold a hash or byte compare, and 492 mention a criterion. Both sit mostly inside the 512.

Limits: the catch history covers 11 days. 104 of 824 failure names matched no single file. Failure names at leaf scope are almost never recorded (5 files), so I cannot measure how often a test helps an agent while it builds.

## 2. Question 1: the pure classes

Recommendation: approve six classes at once, not nine. I hold "cut pure classes now from script-made lists". I change the list.

### Which classes

A class can be approved once only when a script decides who is in it. Six pass that test:

- P1 · Wording and source-shape pins: the file imports no source and spawns nothing (M2).
- P2 · `run-*-proof.ts` runners (12 by glob today, A counted 13).
- P3 · Tests no script runs (38, `map-A.md`).
- P4 · Tests of deleted parts: an import or read path that no longer exists.
- P5 · Self-tests that spawn `bun test` on a file verify already runs.
- P6 · Double runs: a file two verify scripts reach.

Two do not pass: byte-freeze pins and criterion-named one-leaf proofs. Their signals sit in 208 and 492 files (M11), nearly all mixed. A script cannot tell a frozen-bytes pin from a real output check. Treat both as signals in question 2. Wording and source-shape pins are one class here because one predicate finds both.

### Procedure

1. A runs the class scripts at charting and writes six lists into the leaf brief. No leaf builds the script. It is a one-time record (signposts 3a).
2. A script pulls out any listed file whose path or text names login and access, money and spend, deleting data, or an outside service. Those go to question 2. This replaces the second reader inside a class.
3. A draws 10 files per class with a seeded script. A worker reads each and answers one question: is the script's label right? For P1 that is enough, because a file that runs no code cannot catch a behavior break. More than 2 wrong labels narrows the predicate.
4. The operator approves once at the handoff review. They see six one-line predicates, the file and line counts, and the 10 sampled names with verdicts.
5. One leaf deletes the files and their `package.json` entries. It runs alone, before the question 2 leaves, so nothing else edits the same script lines.

### Guards

Objective: the predicate, the path flag, the seeded sample draw, a `Test-Change` line per deleted file, full verify at merge. Judgment: the 10 label checks per class, and the reviewing seat's read of the ledger.

Deleting whole files does not trip `verify-aliases.test.ts` (rebuttal X4), so this leaf does not wait for the unlock.

### Cost

One leaf. A leaf here costs about 70M tokens across all its seats, cache reads included (median of the 21 leaves since 2026-11-20 whose session logs I could read, range 40M to 92M for the middle half, output about 336k). Wall time is one to two hours with merge verify (447 s median, `map-B.md` F2). It removes roughly 100 to 130 files (my estimate: P1 to P3 sum to 107 before overlaps, P4 to P6 are not counted yet).

## 3. Question 2: the mixed files

Recommendation: audit them all now, in two waves ordered by evidence. I change my earlier position (wait for a spine or a later chart), because the operator asked for "a detailed test and removal of all the crap that's redundant". I keep one part of it: history decides the order and protects the catchers, so the model reads less.

### Step 1, script: sort the 512 before any model reads them

- T1 · Protected: the 32 catchers (M7), the kept spines, the walk-control replays, the step-bench files, the renderer sweep (flaky 3a). Not audited for deletion. This is "you don't have to refix what's already been actually fixed".
- T2 · Rescued: 28 files (M8). Flaky 1a already says each gets deleted or fixed. They go first.
- T3 · Changed often, never red: 111 files (M9). Highest upkeep, no recorded catch. With T2 this is wave 1: 113 mixed files, 109k lines.
- T4 · The rest: 377 mixed files, 170k lines. Wave 2.

### Step 2: leaves by area

Each leaf owns folders and `package.json` lines no other leaf touches. About 12 leaves of 15k to 40k lines:

- `.claude/hooks/tests` in five leaves, split by the verify lane that runs each file (`core-lane-a/b/c`, `rest-a..d`). It is one flat folder (M10), so the lanes are the only existing split.
- Emdash (97 files). This is the flaky fork's test-by-test emdash check.
- Satellite skills (render, plan, design, audit, write) in two leaves.
- Deploy skills (workers, pages, domain).
- `dev-build-astro` with `_shared`.
- Integrations, workspaces, workflow and the small skills.

Wave 1 runs inside the same leaves as their first batches. The leaves run in parallel. Merges go one at a time through full verify.

### Step 3: inside a leaf

Workers run in waves of three (implement-issue). Each worker takes 8 to 10 files and the table rows for them.

1. The worker gives each test case one verdict with a reason code:
   - D1 duplicate of a named test.
   - D2 a kept end-to-end test catches the same defect.
   - D3 every assert is a text check on a framework file.
   - D4 tests a deleted part.
   - D5 cannot fail (compares a value with itself, or a mock supplies the asserted value).
   - K keep, with the outcome it protects named.
2. A second agent reads only the delete list and argues against each line. A delete survives only when it can name no defect that this test alone catches (Margins: "A second agent argued against each delete").
3. For D1 and D2 the worker plants the defect in a scratch worktree, runs the doomed test (must go red) and the named catcher (must go red). If the catcher stays green, the test is not redundant and stays. For D5 any planted break that leaves the test green proves it. D3 and D4 need no plant.
4. Tests on login and access, spend, data loss or outside contracts need the plant evidence always, and the reviewing seat reads each one.
5. The worker deletes, removes fixtures no surviving test reads (a script finds them), and commits with the `Test-Change` lines.

The verdict unit is the test case, not the assert. M4 shows why: text asserts are spread thin across 512 files, and a script cannot tell a wording pin from a literal contract such as an error code. Removing asserts one by one means about 7,600 judgment calls for almost no run time. I disagree with A's "text-only assertions inside behavior tests go" as a blanket rule.

### Step 4: one whole-suite check per leaf

Run `bun test --coverage` on the leaf's area before and after. Source lines that only deleted tests executed are listed for the reviewing seat. OpenClaw used the same guard ("Each measured shard stayed within a 1% loss", PR #158663). The list is data, not a gate. Limit: coverage sees only code run inside the test process, and 519 of 950 files here spawn a process, so the list is a second net under the plants, not a replacement.

### How the verdict is decided, and the one approval

- Script: tiers T1 to T4, the area split, the fixture orphans, the coverage list.
- Model: the reason code per case, recorded with its reason. This is a model choice under standing-design's model-choice line.
- Run: the plant output for D1, D2 and D5.

The operator approves once: the reason codes, the guards and the tier lists. After each leaf they get a five-line summary (cases cut by code, catchers kept, plants that saved a test).

### Guards, objective or judgment

Objective (4a): the tier lists, plant runs red or green, no source change in the commit besides deletions, a `Test-Change` line per file, the coverage list, full verify at merge. Judgment: the reason code, the second agent's objection, the reviewing seat's read of risk-area deletes.

### Cost

- Tokens: an audit leaf reads 15k to 40k test lines twice (worker and second agent) plus the source. I estimate 1.5 to 2.5 times a normal leaf, so 100M to 175M each. Twelve leaves come to 1.2 to 2.1 billion tokens with cache reads. Basis: the 70M median above, from only 21 leaves, so treat it as rough.
- Scale: this repo merged 487 leaves in 30 days (`lean-scoreboard/baseline/fix-loop.md`), about 16 a day. The audit is about one to two days of normal use.
- Wall time: the leaves overlap. Twelve merges cost 1.5 to 2.5 hours of verify. One to two days in all.
- Payback: merge verify took 143.8 hours in 30 days (`map-B.md` F2), and 51 of 64 final reds had no source change after them (M6).
- Report the yield after wave 1 (lines cut per leaf). Wave 1 holds 35% of the mixed lines in 22% of the files.

## 4. Fit with the taken forks

- F1 · Kept set first. The spines must be trimmed before any D2 verdict, or a verdict names a spine step the trim removes. The technical-SEO spine is needed only before the `test-audit-technical-seo` files.
- F2 · Regrowth, akrogon #187 not landed. The cut leaves run under today's rules:
  - plan-issue will "write a test for each done-criterion". The brief must state each criterion as a record: files absent, verify green, ledger present. Say in the brief that no test proves absence.
  - check-issue treats a deletion with no cited source as a defect. The brief's criterion is the source each `Test-Change` line cites.
  - One line per file, written by script, until the glob lands.
  - The suite gains about 7 files a day meanwhile.
- F3 · Flaky 1a. Tier T2 is that list. Six files hold 60% of the rescues.
- F4 · Emdash. One leaf, same procedure, test by test.
- F5 · Renderers 3a. The satellite leaves leave the version sweep alone and start after the `verify-aliases` unlock.
- F6 · Walk-control replays and step-bench files sit in T1.
- F7 · Fixtures. Orphaned fixtures leave with their tests. The size rule stays in the fixtures fork.

Order: spine trim, then the class leaf (it can overlap the trim), then the twelve audit leaves.

## 5. What it could break or invite

- R1 · Short history. "Never failed" covers three weeks, and catch credit covers 11 days. History sets order and protection. It is never the reason for a delete.
- R2 · Slower building. Tests also tell an agent it broke something while it works, and that is not recorded here (section 1). Watch repair rounds per leaf (1.53 today, `fix-loop.md`) for two weeks after.
- R3 · Over-cut. Every audited cut in the research restored tests: 22, 39, 57 (`seed-B.md` T3). The plant and the second agent are the guards. re-frame2 did the same ("Covered by a surviving SSR test, and a plant turned that test red", day8/re-frame2 PR #11022, 2026-10-08, checked).
- R4 · A plant left in the tree. Plants live in a scratch worktree only.
- R5 · Unmatched names. 13% of failure names matched no file, so a few catchers are unlabeled. Treat a file with an unmatched red as T1 until a person maps it.
- R6 · Folding into spines. A "move it into the end-to-end test" verdict piles steps onto the kept set. Allow it only for an outcome on the kept list.
- R7 · The planner regrows the cut inside the cut leaf (F2).
- R8 · Agents stop early. Steinberger: "If you just tell the agent to clean up, it will stop far too early." A worker returning all-keep for a batch gets a second agent's pass too.

## 6. Research that changed the procedure

- 10db counted which test files failed for a real bug in two weeks of CI (15 of 1,238) before cutting (`seed-B.md` N4). That is tier T1.
- Broadbent traced a month of CI and found "Every Jest failure we could identify in CI that month came from the tests themselves" (`seed-B.md` N9). That is tier T3.
- re-frame2 and Margins gave the plant and the second agent.
- OpenClaw gave the coverage list and the warning against count targets ("never chase deletion counts").
