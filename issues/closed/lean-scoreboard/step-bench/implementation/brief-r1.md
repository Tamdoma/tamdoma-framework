# Repair brief R1: scan timestamps, baseline fanout, failed-trial accounting, data repair

## 1. Goal

Implement the product fixes for review findings B-F3, B-F4 and B-F1 against the already-committed red reproduction tests. You own exactly these paths:

- `.claude/scoreboard/scan.ts`
- `.claude/scoreboard/bench-tally.ts`
- `.claude/scoreboard/bench.ts`
- `.claude/scoreboard/bench/results.jsonl` and `.claude/scoreboard/bench/baseline.md` (data repair, see step 5)

Edit nothing else. Write and edit no test file — the reproduction tests exist and are locked. Never launch a claude session.

Worktree creation commit: `dcd05a4a91` (your detached HEAD; if you WIP-commit, `git reset --soft` back to it before the final single commit).

## 2. The three findings (verbatim essence from review-B.md)

- **B-F3**: `scan.ts` filters rows to user/assistant/system/cost-state before timestamp accumulation, so the earlier `queue-operation` row is ignored; all 16 recorded minutes omit the true first timestamp. Fix: accumulate firstTs/lastTs from every timestamped row regardless of type. Type-filtering still governs stops/tokens/cost extraction.
- **B-F4**: `renderBaseline` emits minutes/cost/tokens/stops only; parallel-pages rows carry `fanout` and the baseline must render it as a measure row with median and full range.
- **B-F1**: a trial that launches and fails writes no row, so it never counts toward the cap (the real failed proof trial cost $0.85 and 16/70 is reported where 17/70 is true). Fix: rows gain `outcome: 'ok' | 'failed'`; the run failure path writes a row with `outcome: 'failed'` whenever the trial session produced transcripts to tally; `countSessions(rows)` counts every row; baseline medians exclude failed rows.

## 3. Locked test expectations (read the tests first)

`.claude/scoreboard/bench-tally.test.ts`:
- T17: `countSessions([okRow, failedRow])` is 2; `renderBaseline` over five ok rows (minutes 5) plus one failed row (minutes 0.5) contains `| minutes | 5 | 5 .. 5 |`. Note `seqRow` in the test builds rows WITHOUT an outcome field and T17 spreads `outcome:` explicitly — your `TallyRow.outcome` must be `outcome?: 'ok' | 'failed'` optional so pre-existing literals compile; treat missing outcome as ok.
- T18: scan of a main file whose first row is `type: 'queue-operation'` with timestamp 09:59 followed by assistant rows at 10:00/10:02 gives `firstTs` the queue row's timestamp and minutes ≈ 3.
- T19: five rows with `job: 'parallel-pages'` and fanout 2.5..2.9 render a line matching `| fanout | 2.7 | 2.5 .. 2.9 |`. Formatting freedom: match exactly how the existing renderer formats other measure rows (two decimals rounded like minutes/cost display? — read `renderBaseline` and match its existing number formatting; the test regex pins `2.7`, `2.5`, `2.9` exactly, so format fanout with at most the trimming needed: format numbers as the existing rows do, verify the regex passes).

`.claude/scoreboard/bench-parallel.test.ts` T16 belongs to the other unit; do not touch it.

## 4. Implementation requirements

1. **scan.ts**: move timestamp accumulation before/above the type filter so it applies to every parsed row with a valid timestamp. Nothing else about filtering changes. Run the full stop-census suite: its synthetic rows are mostly user/assistant, but if any existing census expectation depended on the filtered first-ts, that is a mismatch to return with evidence — do not edit those tests.
2. **bench-tally.ts**:
   - `TallyRow` gains `outcome?: 'ok' | 'failed'`.
   - `buildTallyRow` meta gains optional `outcome`; row carries it (default ok, write it explicitly).
   - `export function countSessions(rows: TallyRow[]): number` — rows.length (exists for the cap/report semantics).
   - `renderBaseline`: exclude `outcome === 'failed'` rows from medians (rows without outcome count as ok); add a `fanout` measure row for jobs whose ok rows carry fanout (skip the row when no fanout present — page-brief/seo-plan have none).
3. **bench.ts**:
   - In `cmdRun`'s failure path (trial exit non-zero): attempt to build the failed row — `trialFiles`/`scanAndRow` may throw when transcripts never appeared; in that case write nothing (the session truly never launched, e.g. capture script failed before any session). When transcripts exist, build the row with `outcome: 'failed'`, append it to the buffer, print the failure, flush, exit with the trial's code. Sessions that never launched produce no row, matching the cap's semantic of launched sessions.
   - Also handle the case where `scanAndRow` itself throws after a zero exit (tally-time loud failure): the session did launch; apply the same failed-row write using whatever scan data is available — if the scan itself is impossible, no row, but print the loud error. Implement the simplest correct version: wrap the post-trial scan/row step in the same failure handling.
   - `scanAndRow`/`buildTallyRow` pass `outcome` through meta. `session_total_after` counting stays rows+buffer+1 — failed rows now included naturally.
   - `cmdReport`: rows with `outcome: 'failed'` print `(failed)` in their line. No other report change.
4. **bench.ts must keep every existing behavior**: cap ordering (flush → cap → job validation), buffer flush semantics, shell-free spawn, `--kind` validation.
5. **Data repair** (deterministic, no sessions): write a one-off script under `$TMPDIR` (never committed, delete after) that:
   a. Reads `.claude/scoreboard/bench/results.jsonl`.
   b. Recomputes each row's `first_ts`/`last_ts`/`minutes` from its `transcripts_dir` with the FIXED scan logic (import from the worktree — the transcripts still exist under `~/.claude/projects/`).
   c. Inserts the reconstructed failed proof-trial row: transcripts at `~/.claude/projects/-var-tmp-akr-1000-6855-99d50b4d-step-bench-parallel-pages-fBqqcN-parallel-pages-consumer/` (one top-level file `d791ddf1-046f-46b7-9836-9313a96343ef.jsonl` plus subagents). Use `scanTrialTranscripts`/`buildTallyRow` with `outcome: 'failed'`, `kind: 'proof'`, `job: 'parallel-pages'`, `run_id: 'run-reconstructed-proof-parallel-pages'`, `trial_index: 1`, commit `a68303bd8f0490ffd939022d59285bd0c9e67a18` (the head the trial ran on). Its cost should come out at about $0.85 per B's evidence; quote what you get. Position it first chronologically (it predates every other row).
   d. Renumbers `session_total_after` strictly chronologically across ALL rows (sort by first_ts, assign 1..N).
   e. Writes the file back, one JSON object per line, rows sorted chronologically.
   Then run `bun .claude/scoreboard/bench.ts baseline` to regenerate `baseline.md` from the repaired rows, and `bun .claude/scoreboard/bench.ts report` — expect `session total 17/70` on the last row and sequencing ok. Verify no minutes figure changed by more than a few seconds (the queue-row delta is sub-second to ~1s per B's E5/E6).
6. Run the repro tests green plus the whole scoreboard suite and typecheck.

## 5. Do-not

- Do not edit any test file. A wrong/red test is a mismatch returned with evidence.
- Do not launch any claude session, ever. All verification here is free.
- Do not commit the repair script — it's throwaway. Commit results.jsonl and baseline.md as data.
- No `git stash`; WIP-commit and reset-soft if needed; exactly one final commit.
- No command waiting on a human; no poll loops; re-express denials within the same grant; never touch secrets or `.env`.
- `akrogon verify` is forbidden to you (A runs it).

## 6. Ordered steps

1. Read the tests, review-B.md findings F1/F3/F4, scan.ts, bench-tally.ts, bench.ts. 
2. scan.ts timestamp fix; run stop-census suite — if a census expectation breaks, STOP and return a mismatch with the evidence.
3. bench-tally.ts outcome/countSessions/renderBaseline.
4. bench.ts failure-path row writing, report line.
5. Repro tests green; full scoreboard suite; typecheck.
6. Data repair script; regenerated results.jsonl + baseline.md verified as in 5(e).
7. One commit containing product + repaired data.

## 7. Commands

```
akrogon run-check --name r1-repro -- bun test --isolate ./.claude/scoreboard/bench-tally.test.ts
akrogon run-check --name r1-stop-census -- bun test --isolate ./.claude/scoreboard/
akrogon run-check --name r1-typecheck -- bun run hooks:typecheck
```

Plus the free `bench.ts report`/`baseline` invocations (no run-check needed, they launch nothing). Cite the printed `check` lines.

## 8. Done-when, evidence and report

Done when all three checks exit 0, report shows session total 17/70 with sequencing ok, and baseline.md carries the fanout measure row. Return the commit id, check lines, the reconstructed row's cost figure, per-job minutes median before/after the recompute (small deltas expected), and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
