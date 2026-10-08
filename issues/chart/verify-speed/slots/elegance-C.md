# Fork notes · verify-speed · Q1 elegance · slot C

Blind notes, 2026-10-08. Read-only. MP = maintenance points: files or rules someone must keep current. Loud = drifts fail a check at once; silent = drift passes green and shows up as red main later.

## 1. Pick, reason, cost

Pick: no dependency map, hand-maintained or replayed. Take round 2 Q1 1c (every merge runs everything), with Q2 2a (batching holds) and lanes shipped now, Q3 3a as the admission rule. The problem class is removed by making one run serve many leaves, not by making each run smaller than the change.

Reason: the premise "one 36-min full verify per merged leaf" has two factors, minutes per run and runs per leaf, and the map attacks only the first. Lanes already cut the first about 4x with one loud MP. Batching cuts the second to near one run per queue with zero new MP, and it exists in akrogon since 10-06; it is defeated by one timestamp line (`_generated`, `checksums.json:2`) that every hook-touching leaf rewrites (36 commits to that file since 10-01). A map cuts minutes further only for leaves that reach little, and exactly those leaves are the ones batching already amortises. So the map buys the least where it costs the most.

Challenge to the operator's rule, in the other direction: "no new maintenance point" is too strict as stated. Lanes are a maintenance point too (a new core script must sit in one lane). What matters is loud vs silent. A lane omission fails the alias test on the next run; a map omission selects too little and merges a red main as green. Count MP, but weight silent ones higher.

Cost of the pick: the 7 queued leaves clear in about 2 runs of about 9 min once both land, against 7 runs of 36 min today and 7 of 9 with lanes alone. The manifest leaf needs one decision: what the manifest protects (runtime hook code, so hashing 166 test files can stop) or just the timestamp drop. Worst case when a batch has a real conflict is today's behaviour, dissolve to solo, never worse.

## 2. Rejected options, with reason and MP

- O1 · Dependency map, hand-maintained or replayed (round 2 Q1 1a, 1b). MP 3, silent: the map, the replay harness, and the rule that every new import, fixture or runtime read updates the map. The repo already runs one map, `test-changed-ownership.json` (55 lines, 3 commits, 12 `always` entries), and it selected everything in 59 of 60 commits. Adding a second map of the same kind at the merge gate repeats the result with higher stakes. Also reopens 2c. Agree with the operator, for a stronger reason than maintenance: it fails silent.
- O2 · Derived selection with no map: `bun test --changed` (Bun 1.4.2, native). MP 0. Measured in a scratch repo today: a changed imported module selects its test file; a changed `SKILL.md` read by `fs.readFileSync` selects nothing; a changed `package.json` selects nothing. So it follows imports only and misses the two runtime inputs this repo's checks depend on (`contracts-verify.ts:764`, `scan-skill-shape.ts:196,256`, 7 skill scripts read `SKILL.md`). It also covers only the 29 `bun test` scripts of 129; the 26 `--self-test` and 45 fixture runners are invisible to it. Rejected at the merge gate (2c and silent). Kept as a question for the leaf gate (Q-E2) because there it could remove the existing map instead of adding one.
- O3 · Lanes alone, no batching fix. MP 1, loud. Rejected as the whole answer: 7 leaves still cost 7 runs, and the next 7 cost 7 more. Ships, but with Q2 2a beside it.
- O4 · Move proof earlier: each leaf plan names the heavy suite its change reaches and runs it in-leaf. MP 0 persistent, judgment per plan. Not rejected, but it does not shorten the merge run and does not need the fork: it reduces merge red (my Q-C2). Belongs in the plan template, not in verify.
- O5 · Shrink the pile until the single run is short (Q3 alone). MP 1 rule, loud. Rejected as the fix: 4 suites are 76% of time and their minutes are render and capture of real sites, not duplicated assertions. Pruning keeps the stock from regrowing, it does not drain it.
- O6 · Nightly or post-submit large tier. Rejected: reporting-main-run 2a, no owner watching main.

## 3. Evidence

- T1 measured 2026-10-08: scratch repo, Bun 1.4.2, `bun test --changed` with lib change, `SKILL.md` change, `package.json` change, and `--changed=HEAD~1`: selects by imports only (section 2, O2). `bun test --help` 1.4.2: "Only run test files affected by changed files according to git".
- T1 repo: `checksums.json:2` `_generated` ISO timestamp, written by `generate-checksums.ts:52`; 36 commits to the manifest since 2026-10-01; 272 hashed files, 166 tests. `src/batch.ts:50-67` (akrogon): one rebase conflict returns `{ok:false, conflict}` and the member merges solo; `merge-issue/SKILL.md:63` red checks dissolve the batch to solo.
- T1 repo: `test-changed-ownership.json` 55 lines, 3 commits; `run-test-changed.ts:112-117` any unowned path selects all; intake 59/60.
- T1 log 4: core 1941 s, four suites 1483 s (76%), site-nav 368 s is 10 sites rendered and captured (`site-nav-e2e-run.ts:157-166,481,553-563`).
- T2 practitioners (read 2026-10-08): Uber SubmitQueue (EuroSys 2019) and Rust rollups (forge.rust-lang.org/release/rollups.html) both keep the full run and amortise it over many changes; Google (SWE book ch. 23) selects by a build graph it generates, never hand-maintains. None of the three maintains a test map by hand. Hammant on test impact analysis: shared-code-heavy repos defeat selection; this repo's commits are 50 of 60 in shared areas.

## 4. Pitfalls, and what removes each

- Timestamp dropped, batches still conflict because two leaves hash adjacent lines in `files`. Removed by measuring leaves per verify after the leaf (fork Q2 2a already says so) and, if still low, taking tests out of the manifest.
- Batch of 7 goes red on one leaf and dissolves all 7 to solo. Removed by O4 (in-leaf heavy suite) making merge red rare; akrogon two-way split is a later change there.
- New core script lands in no lane. Removed by the alias-test assertion (lane union equals core, each script once), which fails loud.
- `bun test --changed` adopted at the leaf gate later and trusted beyond imports. Removed by stating its scope in the plan template: imports only, so a `SKILL.md` or fixture change still runs the owning suite by the `always` rule or by the full merge run.
- The operator reads "no map" as "no selection ever". Removed by Q-E2: selection stays open where it is derived and loud or backed by the full merge run.

## 5. Questions the fork does not ask

- Q-E1 · Will the operator accept lanes as a maintenance point on the loud-vs-silent test, or must lanes be derived too (heavy suites named, everything else one default lane, so a new script needs no placement)?
- Q-E2 · Should the leaf-gate `test_changed` move from the ownership map to `bun test --changed` plus the 12 `always` entries, removing a map instead of adding one? Needs a replay on recent history to compare selections, same cost as 1a's replay but with the opposite purpose.
- Q-E3 · What does `checksums.json` protect? If runtime hook code, the test entries go and the timestamp goes; if tamper evidence for everything under hooks, only the timestamp goes.
- Q-E4 · Does akrogon's dissolve-to-solo need a two-way split before batches of 7 are common, or is one red per week acceptable at 9 min per solo run?
