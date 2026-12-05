# Map merged: lean-scoreboard (A, B, C)

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots that wrote a line. "checked" marks A spot-checks on 2026-12-03.

## Agreed facts

- F1 (A,B,C) Fix-loop records exist and akrogon writes them: `issues/log.jsonl`, `merge-attempts.jsonl`, `verify-runs.jsonl`, `timings.jsonl`. Akrogon already reads them in `akrogon timing`, `akrogon flaky`, `akrogon status`; none prints repair rounds, verify red rate or merge red rate for a window (B).
- F2 (B,C) akrogon's `fix_rounds` undercounts: it rises only on a move into `check.fix` and skips slot B's own repairs (`check.repair -> merge`); 17-24% of merged leaves went through repair with `fix_rounds == 0` (C). Re-reviews per merged leaf since 2026-11-25: mean 1.35, median 1, p90 3 (B); repair cycles 1.84 (C).
- F3 (B,C) Verify red rate changed meaning on 2026-11-23: `framework:rerun` reruns named failures and the row's top `exit` is the result after the rerun. First-run red stayed about 50-55%; final red fell to about 25%. The suite did not get healthier. Rerun-rescued: 29% of merge verifies since 2026-11-25 (C).
- F4 (A,B,C) Merge red reason is not recorded: `merge-attempts.jsonl` has no reason; `land.ts` knows it (verify red, gate, conflict, dirty, push refused, push error) and drops it. Since 2026-11-25 the `attempt` link to verify runs exists; 8-10 of 37-43 reds have no cause on disk (B,C). Merge attempt red rate 29-32% (B,C).
- F5 (B,C) Record changes split the history: failing test names from 2026-11-12, rerun from 2026-11-23, attempt link, durations and timeouts from 2026-11-25. 996 of 1,001 red verify logs are deleted (C). `timings.jsonl` writes one row per rerun leg, so never compute red rates from it (C).
- F6 (A,B,C) Client runs: nothing reaches GitHub. The shipped `.gitignore` ignores `.spec/`; the block ledger lives in `.git/tamdoma-blocks.jsonl`; older consumers that still commit `.spec` hold prose logs with date-only times and free-form status (B,C). GitHub gives only which blueprints run and how often.
- F7 (A,B,C) Block ledger: 2 local consumers, 138 real blocks; filter `test_run == null` (98.6% of this repo's ledger rows are test runs, C). The ledger misses blocks: `verification-gate` appears in transcripts but not the ledger (B); three hooks block without writing it: `pretool-personal-browser.ts`, `session-lease.ts`, `typed-entry.ts` (C).
- F8 (A,B,C) Local consumer transcripts: 12 folders, 94 sessions, about 1,260 subagent files, about 6 GB; one consumer holds about 90% (B,C). 324 real blocks counted from hook-refusal envelopes, 76% inside subagents (C). Sessions are not runs: the largest spans 12 days, 51 phase advances, with operator waits inside (B,C). Oldest files 2026-10-06 (checked; B's 30-day deletion was not observed).
- F9 (B,C) Run-check captures (65 + 155 folders) are single-skill steps, one subagent each, no fan-out (C). Same-case spread: 6-8 minutes and ±12% output tokens in stable cases, 2x swings in others; cache-read tokens swing most (B).
- F10 (B,C) Fan-out on the largest real sessions: effective fan-out 2.2-2.5x, peak 21 at once (C). Raw turn time includes operator wait (60% in one session, C); Claude Code resets `cost-state` on resume, so sum deduplicated `message.usage` per message across main and subagent files (C).
- F11 (B,C) Walk state is deleted as the walk moves (`deleteBlueprintPhaseRecords`), and no script summarizes a finished walk. A future phase-end record (lean-walk-control, 6a) should carry times, dispatch and repeat counts, blocks by code, gate failures and halt codes, so the client reader can later read that instead of transcripts (B R2, C fork 6).
- F12 (A, checked) Only `issues/` is dropped from client releases (`release-build.ts` `RELEASE_DROPS`); everything else ships to every consumer. The door refuses a leaf that writes under `issues/` (chart shapes: a leaf branch carries code only).
- F13 (B,C) `issues/token-ledger.yaml` is dead since August, no writer. For lean-removals.

## Research (B,C agree)

Start from real traces and read them before automating (Husain and Shankar, 2026-09-18). Code for objective rules, a judge only where judgment is needed and only after checking it against human labels. Never trust one run: identical runs vary more than setups differ (Ariño de la Rubia and Pafka 2026-09-27; Wiedmann et al. 2026-10-01); compare only inside one pinned setup (Hardy et al. 2026-09-30). Report first-try failures and rerun-passes separately; a rerun pass is a flake, not a green (Coveo 2026-11; Mergify, Trunk). The Claude Code team counts review rounds to pass and pairs it with a written priority on real bugs (2026-10-15). Gap: no in-window source measures runs wrongly halted by hooks, or wall clock for parallel fan-out (B).

## Candidate forks

### K1 Client-run numbers: which sources, and what bench

- (A,B,C) Real stops come from local transcripts plus ledgers now, at no cost: a census by code, per consumer, never pooled. GitHub supplies only blueprint weights.
- (A,B,C) Before-and-after needs fresh pinned runs through `akrogon run-check` under the standing paid grant.
- Where slots differ, the bench shape:
  - (B) A step bench: 3 single-step cases (two writing/planning steps and one fan-out batch case), 5 runs a side, median and range, a change counts only when ranges do not overlap. About 15 runs for the baseline.
  - (C) A seeded 3-5 phase slice per kept blueprint, including one parallel batch phase, k=3 paired runs, run only by charts that change runtime behavior. Starts with 1-2 top blueprints, more after N1.
  - (A) One thin fixture walk per kept blueprint, median of 3.

### K2 How "false stop" is decided

- (A,B,C) The script counts blocks by code, crash blocks (a hook failing, always false), repeat dispatches and batch rounds. Whether a given block was right needs judgment.
- (B) Each block code gets one class, set once by the operator: protection, objective contract, form, crash. "False stops" = form plus crash blocks. The same pass N3 and 5a already need. Plus a one-off read of about 30 rows for each of the top codes, operator checks 10 each.
- (C) A one-off coding of 30-50 sampled blocks by A and the operator into crash, false, mixed, valid; a pass/fail model rubric on bench runs for mixed codes.
- (A) A model-labelled sample per top code.

### K3 What gets built where

- (A,B,C) No gate: the scoreboard never blocks a merge.
- (A,B,C) Seed akrogon: write the merge red reason and the verify run id on each attempt row.
- Fix-loop reader:
  - (A,B) An akrogon command that prints the fix-loop rates for a window (seed). Until then the baseline record holds the exact queries.
  - (C) A repo script now (`issues/scoreboard/measure.ts`), retired into akrogon later. A's note: a leaf cannot write under `issues/` (F12).
- Client-run reader: (B,C) one small script reading transcripts and ledgers; (C) under `issues/`; (B) location open: `.claude/` ships to consumers.
- Other akrogon seeds: (C) repair reason and a repair-round count in `log.jsonl`; per-lane verify durations and the failure line for script failures; (B) how many verify passes ran at once (load at failure time).

### K4 Fill the ledger gaps now?

- (C) A leaf here wires the three hooks that bypass the ledger.
- (B) Leave it to lean-check-classes or lean-walk-control; transcripts are the count meanwhile.

### K5 Window and noise

- (B) Fix loop from 2026-11-25, the last 100 merged leaves, raw counts beside every rate, a claim only beyond the range (about ±9 points at n=130).
- (C) Two tiers: 30 days for repair cycles and merge red, 2026-11-23 on for verify; always show all and non-satellite; Wilson ranges; no claim under n=30.
- (A) 60 days. A drops this: F5 shows earlier rows cannot give first-run red or a reason.

## Pitfalls over the lifetime (merged)

- P1 (A,B,C) A telemetry system bigger than what it measures. Removed by reading existing records and keeping to one record plus thin readers.
- P2 (B,C) Reruns hide reds. Removed by always showing first-run and final red together.
- P3 (A,B,C) Counting easy things (blocks) as the thing that matters (false blocks). Removed by K2.
- P4 (B,C) Setup drift breaks comparisons (Claude Code changed version inside five days of captures). Removed by stamping model, effort, Claude Code version and commit on every row and re-running the before side on change.
- P5 (A,B,C) Client data in committed records. Removed by counting codes, times and counts only.
- P6 (B,C) The reader reads records a later chart deletes. Removed by handing the phase-end record fields to lean-walk-control.
- P7 (B,C) Numbers gamed or read as quality. Removed by pairing every drop with its 3a proof, and keeping N3 protection checks out of any cut.
- P8 (C) Raw JSONL grep double-counts echoes and Bash output. Removed by matching only hook-refusal envelopes, deduped by tool-use id.

## Open questions

- Q1 (B) Which machines run client walks? The census sees only this machine.
- Q2 (A,B,C) Where may the client-run reader and the baseline record live (F12)?

## After rebuttals (A, 2026-12-03)

- E1 (B D1, C 1) F7 corrected: `verification-gate` was never missing from the ledger; the hits were `hooks:selftest` output inside Bash results. Where a consumer has a ledger it is close to complete (B: codes match one to one in the largest session, 2 main-thread blocks missing: `user-phase-write`, `pretool-write-error`). Count rule: the ledger where it exists, hook-refusal envelopes from transcripts elsewhere, never a raw string match (B,C).
- E2 (B D2, C 1) `session-lease.ts` writes the ledger through `pretool-skill.ts` `exitBlock`. Hooks that block without a ledger row: `pretool-personal-browser.ts`, `userprompt/typed-entry.ts` (B,C), and the paths behind `user-phase-write` and `pretool-write-error` (B).
- E3 (B D3) At least 6 of 12 consumer transcript folders point at repos older than the ledger (added 2026-10-16), so transcripts are the only count there.
- E4 (B D4, C 2) Retention: 0 of 1,679 top-level session files are older than 30 days; the 70 older files are subagent files of sessions written in November (B). Fits Claude Code's default 30-day cleanup keyed on a session's last write. C's 2026-09-14 file is a top-session folder date it read differently; not resolved, and it does not change the plan: the census runs first.
- E5 (B D5, D7) B withdraws "one fan-out batch case" (its example runs steps one after another). The bench needs one real parallel batch phase (B,C). B: walk slices measure the thing lean-walk-control rebuilds, so they come after that chart; C: a single-step bench cannot measure that chart. A's synthesis for the round: the walk slice is built and run on the old code by lean-walk-control's own first leaf, so its before side exists.
- E6 (B D6, C 4) Runs per side: 3 is too few (B: 2x swings within 3 runs). C accepts 5 when scored as paired median and spread rather than "ranges do not overlap".
- E7 (C 5) Some codes are mixed: `spec-bash-write` (123 of 324 strict blocks) holds both friction and real protection; so the class table needs a `mixed` class whose codes get a one-off sampled read.
- E8 (C 3, A checked) `RELEASE_DROPS` has 3 entries; a code path can be added to it, so a reader can live in a normal code folder, be built and tested by a leaf, and still never ship to clients. akrogon leaf worktrees check out without `issues/` (`akrogon/src/next.ts`, per C), confirming F12.
- E9 (C 6) C: put a fix-loop subcommand in that same reader now, retire it when the akrogon command lands; A, B: akrogon seed only. Open.
- E10 (C 7, B D9) Window: C keeps 30 days for repair cycles and merge red, 2026-11-23 on for verify, always all and non-satellite, two-sample error ranges (about ±12 points at n=130 each side). B's red-without-cause count is 5 of 37 from the first `attempt` stamp; C's 10 of 43 starts at midnight. Open.
