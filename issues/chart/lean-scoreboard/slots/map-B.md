# Map B: lean-scoreboard

Slot B, 2026-12-03. Written blind. All counts were taken on this machine on 2026-12-03 with the commands named beside them. Paths starting `akrogon/` mean `/home/ivan/Work/infra/akrogon/`. Paths starting `issues/` or `.claude/` are in this repo. No client names or client text appear here. Consumer repos are numbered.

## 1. Inspected facts

### Fix loop

- **F1 Records.** `issues/log.jsonl` 9,778 rows (2026-09-11 on), `issues/merge-attempts.jsonl` 1,404 (2026-10-10 on), `issues/timings.jsonl` 123,019 (2026-10-12 on), `issues/verify-runs.jsonl` 4,132 (2026-10-14 on) (`wc -l`, first-row `ts`). Akrogon writes all four and owns their schemas: `akrogon/src/log.ts:19`, `akrogon/src/attempts.ts:34`, `akrogon/src/timing.ts`, `akrogon/src/verify.ts`. `akrogon/src/AREA.md` says four times that a ledger holding a newer field does not parse under an older akrogon (`grep -o "does not parse under an older akrogon\|cannot parse a ledger holding"`).
- **F2 Akrogon already has readers.** `akrogon timing <slug>`, `akrogon timing --cohort --since <ts>`, `akrogon timing --flow`, `akrogon flaky`, `akrogon status` (`akrogon/src/usage.ts` `VERB_OPTIONS`; `akrogon/src/timing-report.ts:361`; `akrogon/src/flaky.ts:294`). I ran `akrogon timing --cohort --since 2026-11-20T00:00:00Z`: first line `fail`, then 20 leaf lines. I ran `akrogon flaky`: one line per test with a flip count. No command prints repair rounds per leaf, verify red rate or merge red rate for a window.
- **F3 "Repair round" has three countable meanings and they disagree.** Per merged leaf, from `issues/log.jsonl`:
  - akrogon's `fix_rounds` field: mean 0.88 before 2026-11-25, 1.21 since. It rises only on a move into `check.fix` from `check.repair` or `merge` (`akrogon/src/phase.ts:249-252`). It skips `check.review -> check.fix` (112 rows) and B's own repairs that go `check.repair -> merge` (379 rows).
  - re-reviews (entries into `check.review` minus one): mean 0.98 before November, 1.03 for November 1 to 24, 1.35 since 2026-11-25. Median 1, p90 2 to 3. 35 to 42% of leaves have zero.
  - entries into `check.repair` plus `check.fix`: mean 1.91 before, 3.18 since. One repair cycle counts twice here.
- **F4 Verify red rate changed meaning on 2026-11-23.** `issues/config.yaml` has `rerun: verify: bun run framework:rerun`. Since then a red first run is rerun on named failures. The row's top `exit` is the result after the rerun, and `.commands[].rerun` holds the red first run (`akrogon/src/flaky.ts:253-255`). Weekly merge-scope red rate by top `exit`: 46 to 53% for ISO weeks 42 to 47, then 25% (W48) and 30% (W49). For rows with an `attempt` id (2026-11-25 on), 129 completed head runs: first run red 71 (55%), still red after rerun 33 (26%), rerun turned 38 of 62 green. The suite did not get healthier. The rerun hides first-run reds from the old number.
- **F5 Merge red rate.** 476 `red` plus 14 `ejected` of 1,404 attempts (35%). Weekly 29 to 36% since W43. Since 2026-11-25: 37 of 126 (29%). One `red` row covers several different exits: verify red, gate refusal, conflict, dirty tree, a second push refusal, a push error (`akrogon/src/land.ts:102,121,139,241-281`; `akrogon/src/state.ts:104` enum `red|gate|conflict|dirty`). The reason lives only in `state.yaml` `merge_exit` and is cleared on the next move (`akrogon/src/phase.ts:248`). It is never written to `merge-attempts.jsonl`.
- **F6 The join to verify runs exists only since 2026-11-25.** `verify-runs.jsonl` rows carry `attempt` from 2026-11-25T05:33Z. Of the 37 red attempts since then, 32 join to a red verify row, 2 to a green verify row, 3 to none or an unfinished row.
- **F7 Failing test names exist only since 2026-11-12.** `commands[].failures` first appears 2026-11-12. October's 339 red merge verify runs carry no names. `timeouts` and the 20 slowest `durations` are also recent fields.
- **F8 Failures are a long tail.** Since 2026-11-25: 225 distinct failing names in 281 name-failures. The top 10 names hold 17%. 25 of 84 red first runs name a timeout.
- **F9 Volume and time.** Merged leaves per ISO week: 33 to 202. 100 merged since 2026-11-25. Merge verify wall time since 2026-11-25: median 7 minutes, p90 12 (n=154), not 20.
- **F10 `issues/token-ledger.yaml` is stale.** Last written 2026-08-24. No writer in this repo's code or in `akrogon/src` (`grep -rn token-ledger`).

### Client runs

- **F11 Block ledger.** Each repo has `<git common dir>/tamdoma-blocks.jsonl` (`.claude/hooks/infrastructure/block-ledger.ts:10,36-43`). Row: `ts, source, rule, code, skill, session, attempt, file, diagnostic, test_run`. `attempt` is the tool-use id, `session` the Claude session id, so rows join to transcripts. The file is inside `.git`, so it never reaches GitHub. On this machine: 2 consumer ledgers, 119 and 19 real rows (`test_run == null`), from 2026-10-19. Top codes: `fork-scratch` 43, `spec-path` 37, `handoff-schema-invalid` 19.
- **F12 The ledger misses blocks.** `exitBlock` is called only from `pretool/`, `index.ts` and `infrastructure/` (`grep -rln "exitBlock("`). For consumer 1, the ledger has no `verification-gate` code, while its largest transcript holds 13 `[tamdoma][BLOCK][verification-gate]` tool results. The same transcript holds 25 `handoff-schema-invalid` against 19 in the ledger.
- **F13 Walk state is deleted as the walk moves.** `.spec/**/orchestrator/.hook-state.json` holds `skill_dispatches` (`opened_at`, `completed_at`, `completion_outcome`), `gate_runs` (`outcome passed|failed`) and `attempt_records` (`.claude/hooks/infrastructure/hook-state-core.ts:161-182,477-541,663-687`). `deleteBlueprintPhaseRecords` removes them for closed phases (`hook-state-checkpoint.ts:1088-1176`). The walk receipt (`walk-receipt.ts:21-38`) is written only when another blueprint entry replaces the walk and lists only dispatches still present. `state.md` keeps only the current phase. No script summarizes a finished walk (Explore pass over `package.json` and `.claude/workflow/scripts`).
- **F14 GitHub does not hold run state.** The shipped `.gitignore` block ignores `.spec/` and `.temp/` (`.gitignore:4-5`, since commit f403aa09f7, 2026-07-06). Via `gh api` over the three consumer orgs: 76 repos pushed since 2026-11-01, 62 carry the framework, 61 of those carry the `.spec/` ignore line, 29 have no `.spec/workspaces` on GitHub, 32 have older tracked `.spec` files. Locally 12 of 43 consumer checkouts ignore `.spec`, including the three with the newest commits.
- **F15 What GitHub does hold.** Commit history with step commits. In consumer 1 since 2026-11-01: subjects of the form `<blueprint>: <phase>` (34 commits for one phase) and `phase-close(<phase>): <blueprint> (57/60)`, each with a commit time (`git log --since=2026-11-01 --format='%cI %s'`).
- **F16 Older tracked `.spec` logs are weak.** In the consumer with the most tracked logs (254): `created:` is a date with no time in all 76 sampled, `status:` has 8 spellings (`complete` 96, `success` 30, `DONE` 16, `blocked` 8, others). `effort-evidence.jsonl` has one row per dispatch end (119 rows, `recorded_at`, `skill`, `session_id`, `transcript_path`), no tokens. The opening map marks its writer for deletion (X3).
- **F17 Consumer transcripts.** `~/.claude/projects/-home-ivan-Work-personal-*`: 12 project folders, 94 main sessions, 1,259 subagent files, about 6.2 GB. One folder holds 5.6 GB and 1,076 subagent files. Oldest file on the machine: 2026-11-03, 30 days ago. `~/.claude/settings.json` has no `cleanupPeriodDays`, so files are removed at 30 days. Rows carry `timestamp`, `message.usage.iterations[]` (input, output, cache read, cache creation tokens), `requestedModel`, `effort`, `version`, `system/turn_duration` (`durationMs`), hook attachments with `durationMs`, Skill `tool_use` with `skill` and `args`, and tool results with `[tamdoma][BLOCK][code]`.
- **F18 A session is not a run.** The largest session runs 2026-11-19 to 2026-12-01 with 47 compactions: 370 Skill dispatches, 33 repeat dispatches of the same skill and handoff, 73 BLOCK results over 12 codes, 56.7 hours of summed turn time (`jq` over the file). Operator waits sit inside the wall clock.
- **F19 Run-check captures are single steps, not walks.** `~/.claude/projects/-tmp-akr-run-run-*`: 65 folders, 139 session files, 2026-11-24 to 2026-11-29, Claude Code 2.1.331 and 2.1.332. Each is headless (`entrypoint: sdk-cli`) with a prompt of the form "Invoke the Skill tool with skill X and args <handoff>. Then stop." 30 of 65 are `website-writing-brief`, 20 are `ia-spine`. 6 of 65 hold any BLOCK string.
- **F20 Same-case spread in those captures** (first to last timestamp over main and subagent files, output tokens summed per request id):
  - `seo-planning-buffalo`, 5 runs: 6 to 8 minutes, 40.7k to 52.2k output tokens.
  - `unique-pages`, 7 runs: 6 to 8 minutes, 49.8k to 64.5k.
  - `local-area-facts local`, 3 runs: 12 to 22 minutes, 57.6k to 141.0k.
  - `website-writing-brief ecommerce`, 6 runs in two groups: 17k to 19k and 41k to 47k.
  - Cache-read tokens per run are 1.2M to 12.1M and swing more than output tokens.

## 2. Research (2026-08 to 2026-12)

Two research passes opened the pages below. Quotes came through a fetch reader and were not rechecked against raw HTML. Searches run and sources found empty are in section 7.

- **P1 Hamel Husain and Shreya Shankar**, evals FAQ, 2026-09-18, https://hamel.dev/blog/posts/evals-faq/. They teach eval practice to many teams. Start from real traces: "Start with error analysis, not infrastructure." Use code where "an objective rule can identify the failure" and a judge only where judgment is needed. Validate a judge on 30 to 50 pass and 30 to 50 fail examples. "I have rarely found dashboards to be helpful."
- **P2 Anthropic (Appel, Hadfield et al.)**, "Building strong safety evaluations", 2026-11-13, https://www.anthropic.com/engineering/building-strong-safety-evaluations. Paired comparisons on the same items, "report uncertainty around every estimate", humans label blind to the grader.
- **P3 Eugene Yan**, "Lessons from 12 Evals", 2026-11-22, https://eugeneyan.com/writing/public-evals. "In eight of the twelve evals studied, audits or issue reports found graders rejecting valid work." "Code-based checks are reproducible and won't shift rankings when a judge model is updated."
- **P4 Ariño de la Rubia and Pafka**, 2026-09-27, https://arxiv.org/abs/2609.33812. 584 runs, six agent and model pairings run 52 times each. "Identical runs of one pairing varied more than the pairings differed." Three-run comparisons ranked the weaker pairing first 28 to 44% of the time. Cost swung 4.6 times between identical runs, mostly from prompt caching.
- **P5 Wiedmann et al.**, 2026-10-01, https://arxiv.org/abs/2610.01618. 18,000 trajectories. "about 54% of the score variance among genuine attempts is run-to-run noise." Five runs still give wide intervals.
- **P6 Hardy et al.**, 2026-09-30, https://arxiv.org/abs/2610.00651. A fixed model plus scaffold ranks reliably. Comparisons across changed setups do not.
- **P7 METR**, 2026-11-20, https://metr.org/blog/2026-11-20-q4-2026-capability-update/. 38,180 scored runs. Working time "excludes time spent waiting on API rate limits and retries." About 4.7 runs per agent and task pair.
- **P8 Claude Code monitoring docs**, living page, https://code.claude.com/docs/en/monitoring-usage.md. Telemetry gives tokens by type, hook completion counts with `num_blocking`, `subagent_completed` `duration_ms`. "Cost metrics are approximations." The event naming which hook blocked a turn end was removed.
- **P9 Anthropic Claude Code team (Osmani, Lunt, Wang)**, "How the Claude Code team does code review", 2026-10-15, https://claude.dev/blog/solving-code-review-at-anthropic/. They track rounds to pass: one-round pass 65% to 78%, mean reviews to pass 2.08 to 1.32. "Our priority, written down, is catching real bugs first and cutting review rounds second." After three rounds the reviewer asks the author to rethink. Each finding is sorted by author response (fixed, wrong, intentional, did not matter).
- **P10 Serhii Yakovenko**, LeadDev, 2026-09-07, https://leaddev.com/technical-direction/we-halved-our-continuous-integration-pipeline. Merge train, 45 merges a day. Green rate 82% to above 90%, then fell to "About a quarter of the runs finished green" when load grew four times. "CI speed needs an owner and a target, not a one-time fix".
- **P11 Theo**, "The Tests Weren't Flaky. The Queue Was.", 2026-10-26, https://codeblacknyc.substack.com/p/the-tests-werent-flaky-the-queue. One developer, parallel agent sessions, 34-minute gate, the closest match to this repo. "five of nine runs of my merge gate failed." Tests "only failed when they ran as part of the full suite." Cause: shared test resource under load. Found by comparing per-file durations with gate time.
- **P12 Coveo ui-kit flake report**, 2026-11, https://github.com/coveo/ui-kit/issues/8850. Two-week rolling window. Flaky means "passed on a retry at least once". "Failed every retry" is a separate count. PR failures split into flaky and caused by the PR.
- **P13 Flake records in small repos**, https://github.com/learn-ukrainian/learn-ukrainian.github.io/issues/10731 (2026-10-15) and https://github.com/pydantic/pydantic-ai/issues/11170 (2026-10-23). Records without commit and error signature could not be acted on later. One closes a cause only after a clean window of 30 runs.
- **Out of window, used as background.** Anthropic auto mode (2026-03-25, https://www.anthropic.com/engineering/claude-code-auto-mode): wrongly blocked benign actions measured on 10,000 real tool calls, 0.4%, and "a false positive costs a single retry". Anthropic agent autonomy (2026-02-18): interventions per session counted from logs, and the model classifier "often overestimated human involvement". Haben et al., Chromium (2023): flaky tests "reveal more than 1/3 of all regression faults", so classify the failure and not the test. Kladov, TigerBeetle (2026-05-14): with a merge gate, every failure on main is a flake by definition.

Agreement: start from real traces, count objective facts by code, never trust one run, pin and record the setup, report first-attempt results and keep rerun-passed as its own count. Disagreement: Husain distrusts dashboards while Yakovenko and Cursor depend on a kept target. Yan avoids model judges by default while Anthropic uses validated judges at scale. Flip conditions: with tens of runs a week, read the transcripts by hand and skip the judge. With thousands, sample and validate a judge. Old transcripts are good for building the failure list. A before and after comparison needs fresh runs on a pinned setup.

Gap: no in-window source measures runs wrongly halted by a harness or hook. No in-window source measures wall clock for parallel sub-agent fan-out.

## 3. Forks

### K1. Where client-run numbers come from

- **O1 GitHub consumer repos.** Hold step-commit history and deliverables (F15). Hold no blocks, no hook state, no tokens (F11, F14). Phase wall time from commit times includes operator waits.
- **O2 Local transcripts plus block ledgers.** The only source of real stops (F11, F17). Limits: 30-day deletion, 12 repos, one repo holds 90% of the bytes, sessions are not runs (F18), setup not pinned, holds client text.
- **O3 Existing run-check captures.** Single steps on two lanes (F19). Good for a noise estimate (F20). Almost no stops.
- **O4 Fresh measured runs.** Pinned and comparable. Paid. Fixture inputs are clean, so they show few real stops.
- **O5 Consumer `.spec` logs.** Date-only, free-form status, mostly not on GitHub (F14, F16). Not usable.

Recommendation: split the job by metric.

1. False stops and repair rounds come from O2, as a one-off stop census taken now. Counts by code per repo and per 100 dispatches, taken from ledgers and transcripts on this machine.
2. Minutes and tokens come from O4, as a small pinned step bench: fixed cases run headless through `akrogon run-check`, the same way the 65 captures were made. O3 is its first data.
3. O1 supplies only weights: which blueprints run and how often (the opening map already has this).

Reason: P1 and P6 with the flip condition. Real traces tell you what fails. Only a pinned setup supports before and after. F19 shows fixtures do not produce stops (6 of 65), and F18 shows real sessions cannot give clean minutes.

Cost: the census is a few hours of script work on perishable data. The bench costs paid runs: one step run is about 50k output tokens and 3M to 4M cache-read tokens and 6 to 8 minutes (F20).

What it invites later: the census cannot be repeated after a cut unless real runs are recorded going forward. See K4 and R2.

### K2. What a script may count, and where a model judges

Countable facts, each one a row or a string match:

- **C1 Block.** One ledger row with `test_run == null`, or one tool result holding `[tamdoma][BLOCK][<code>]`. Key: code. Use transcripts as the count and the ledger as the join, because the ledger misses codes (F12).
- **C2 Crash block.** A block whose code is a fail-closed crash code (for example `pretool-write-error` in F11). Always a false stop: the hook failed, not the work.
- **C3 Repeat dispatch.** The same skill and the same handoff path dispatched again in one session (33 of 370 in F18). This is the repair round a script can see today.
- **C4 Batch round.** A batch handoff id `-r<round>-b<batch>` with round above 1 (`.claude/skills/_shared/scripts/batch-lane.ts:187,207`).
- **C5 Gate failure.** A `gate_runs` row with `outcome: failed`, countable only before the phase advance deletes it (F13).
- **C6 Halt.** A skill result holding a `HALT <CODE>` line (4 codes seen in F18's session, for example `HALT MISSING_ANALYTICS_ID`).
- **C7 Dispatch.** One Skill `tool_use`. The denominator.

What a script cannot decide: whether a given block was wrong. That depends on whether the blocked action was fine.

- **O1 Class table.** Each block code gets one class, set once by the operator: protection, objective contract, form, crash. "False stops" on the scoreboard = blocks in form and crash classes. The script does a lookup. The table is the 5a and N3 decision that lean-check-classes already needs.
- **O2 Model judge per row.** A model reads each block and its surroundings and labels it right or wrong.
- **O3 Proxy only.** Count "block followed by the same call succeeding with unchanged input". Input hashes are not recorded today, so this needs new records.

Recommendation: O1 for the kept number, plus a one-off read inside the census. In the census a model reads a sample of about 30 rows for each of the top 5 objective-contract codes (for example `handoff-schema-invalid`) and labels them. The operator checks 10 of each. The result is a finding for the charts that own those checks, not a kept metric.

Reason: the operator's 4a rule allows code for fixed-class facts. A code-to-class lookup is one. P3 found graders wrong in 8 of 12 audited evals, and Anthropic's own classifier was biased, so a kept judge needs validation work this chart should not own. P1 says at low volume read the rows yourself.

Cost: one operator pass over the block codes. The five ledgers on this machine hold 23 distinct hook codes, and transcripts add codes the ledger misses (F12). The pass is already owed under N3 and 5a.

What it could break later: a new block code with no class. Rule: unclassed codes are reported as their own line, never dropped and never guessed.

Repair round for client runs: report C3 and C4 as two numbers per 100 dispatches. Do not merge them into one index.

### K3. Fix-loop scoreboard: definitions, reader, gaps

Definitions I recommend, all from existing rows:

- **M1 Re-reviews per merged leaf** = entries into `check.review` minus one (`log.jsonl`). Report mean, median, p90 and share with zero. Not akrogon's `fix_rounds`, which skips two repair paths (F3).
- **M2 Merge returns per merged leaf** = `merge -> check.*` moves.
- **M3 First-run verify red rate** = merge-scope head runs where the first run failed (`rerun` present, or `exit != 0` with no rerun) over completed runs. Skip rows with `compares`.
- **M4 Final verify red rate** = same rows, top `exit != 0`.
- **M5 Rerun recoveries** = runs red first and green after rerun.
- **M6 Merge attempt red rate** = `red` plus `ejected` over all attempts, split by reason once the reason is recorded.

M3 and M4 must both be shown. F4 shows the single old number fell from about 50% to 25% only because reruns started. P12 and the Chromium study both say a rerun pass is a flake event, not a green.

Reader options:

- **O1 A script in this repo reads akrogon's four files.** Second reader of files akrogon owns. Breaks when akrogon adds a strict field (F1). Against "one implementation per job" (8a).
- **O2 Seed akrogon: one command prints M1 to M6 for a window.** Sits beside `timing-report.ts` and `flaky.ts`, which already parse these files with schemas.
- **O3 No reader. Record the numbers once by hand.**

Recommendation: O2 as a seed, with O3 as the baseline now. The jq commands that produced F3 to F9 go into the baseline record so the numbers can be recomputed until the akrogon command exists.

Gaps and owners:

- **G1 Merge red reason is not on the attempt row** (F5). Akrogon seed: write `reason` and the verify `run` id on every `red` row, with distinct values for verify red, gate, conflict, dirty, push refused, push error.
- **G2 No reader for M1 to M6** (F2). Akrogon seed, O2 above.
- **G3 Cause class of a red verify.** Flaky is derivable (M5). Main red is derivable (`compares`, `notice`). Timeout is derivable (`timeouts`). "Broken by a change that landed meanwhile" is not recorded. Akrogon seed, low priority: the paper by Xia, Wu and Park (2026-09-21, https://arxiv.org/abs/2609.25396) found 1 interference in 834 runs on mined pairs.
- **G4 Load at failure time.** Attempts carry `pressure` and runs carry `slow`. The number of verify passes running at once is not recorded. P11 found exactly this cause in a one-developer setup, and F8 (long tail, 30% timeouts) fits it. Akrogon seed: record concurrent pass count on the verify row. In this repo: the test chart owns shared-resource contention inside the suite.
- **G5 Why a repair round happened.** `verdict` (ready, nits, fix) is on the log row. Whether the findings were real defects is free text in `review-B.md`. Not countable. P9 sorts each finding by author response. That is a judged, sampled read, one-off, and only if the operator wants reviewer noise measured. It concerns akrogon's review skills, so it would be a seed too.
- **G6 No names before 2026-11-12** (F7). Nothing to build. The baseline window starts after it.
- **G7 `issues/token-ledger.yaml`** (F10). Dead record. Hand to lean-removals, with a check of who owns it.

Nothing in G1 to G5 is a leaf in this repo. This chart's fix-loop leaf is the baseline record alone.

### K4. Permanent script, one-off record, or both

- **O1 One-off record only.** Cheap. Later charts cannot repeat the numbers the same way.
- **O2 One permanent scoreboard script in this repo for both boards.** One place. It would re-read akrogon's files (K3 O1) and depend on walk records that lean-walk-control rebuilds (F13).
- **O3 Both, split by owner.** A dated baseline record now. Kept readers only where the records' owner lives.

Recommendation: O3.

- **Baseline record.** One file with one row per metric: metric id, window, n, value, raw counts, command, repo commit, akrogon commit, Claude Code version, model and effort. It holds the fix-loop numbers (M1 to M6), the stop census, and the step-bench medians.
- **Fix-loop reader.** Akrogon's command (G2). Until then, the recorded jq commands.
- **Client-run reader.** One small script in this repo that takes transcript folders and ledgers and prints C1 to C7 by code and per 100 dispatches. It reads Claude transcript fields and the ledger only, never `.hook-state.json`. It is kept because the census must be repeated after lean-check-classes and lean-walk-control.
- **Step bench.** Not a new harness. A list of cases and run count. Runs go through `akrogon run-check`. The same client-run script reads the resulting captures for minutes and tokens.

Where it lives: the record must sit where it does not ship to consumers and where akrogon does not treat it as its own. I did not settle the path. `issues/` is akrogon's inventory (`akrogon status` lists folders there), and `.claude/` ships on `framework:update`. Open question Q3.

How a later leaf reports: its report names the metric ids it claims to move, with before and after from the same command, n and window. A text or plumbing cut that needs paired runs under 3a records them as bench rows. The scoreboard never blocks a merge.

Reason: 3a already says proofs are records, not new permanent tests. P1 distrusts dashboards, while P10 shows a one-time fix decaying without an owner and target. A record plus two thin readers gives a repeatable number without a dashboard. P9 shows what keeps a round metric honest: a written priority and a paired quality signal.

Cost: one script with one input-shape test, no fixtures beyond a few synthetic rows. One operator decision on the path.

What it invites later: pressure to turn a number into a gate. Akrogon's cohort report already prints a `fail` verdict (F2). Keep this one a report.

### K5. Baseline window, runs, noise

Fix loop:

- **Window start: 2026-11-25.** The last record change (F4, F6, F7). Earlier rows cannot give M3, M5 or a reason join.
- **Window form: the last 100 merged leaves**, not a calendar span. Weekly volume swings 33 to 202 (F9). P13 and P12 use run-count or short rolling windows at this volume.
- **Show raw counts beside every rate.** At n=126 and 29%, the 95% range is about plus or minus 8 points. At n=129 and 55% it is about plus or minus 9. A chart that claims to move merge red must move it by more than that, or wait for more leaves.
- **Report by cause, not only the total.** A lean chart can move suite flakiness and suite time. It cannot move akrogon or model behaviour.

Client runs:

- **Census window: everything on disk now, 2026-11-03 to 2026-12-03** (F17). Report per repo. Do not pool: one repo would decide every number.
- **Bench cases: 3 to start**, from lanes with existing captures (`website-writing-brief unique-pages`, `ia-spine seo-planning`, and one fan-out batch case such as `fixture-weave`). Add a case only when a chart touches a lane with none.
- **Runs per case per side: 5.** F20 shows about plus or minus 12% on output tokens in the stable cases and 2 times swings in others. P4 found three-run comparisons wrong 28 to 44% of the time. P5 says five is still wide. So report median and full range, and claim a change only when the ranges do not overlap. Small gains will not be provable. That is acceptable: the session targets large cuts.
- **Pin and record:** model, effort, Claude Code version, repo commit, prompt caching setting. P6: comparisons hold only inside one fixed setup. When the Claude Code version or model changes, re-run the baseline side.
- **Tokens: report output, cache read and cache creation as three numbers.** Cache read dominates and swings most (F20, P4). Do not fold them into one cost figure (P8: cost is an approximation).
- **Minutes: first to last timestamp across the main and subagent files of one step run.** This includes fan-out. For real sessions, summed `turn_duration` is the only usable time, and only as a rough figure (P7 excludes waits the same way).

Cost: 3 cases times 5 runs is 15 runs for the baseline, roughly 0.8M output tokens and 50M cache-read tokens by F20's averages. Each later chart re-runs only the cases it touches. Paid runs are covered by the standing grant in Needs.

## 4. Practitioner questions

- **Q1 What is a run?** Dispatch and phase are the only units today's records support. Per-walk totals need the phase-end record that lean-walk-control builds (6a).
- **Q2 Which machines run client walks?** The ledger and transcripts are per machine. If walks run elsewhere, the census misses them. Operator question.
- **Q3 Where may the baseline record and the client-run script live** so that they neither ship to consumers nor collide with akrogon's `issues/` inventory? Operator or door decision.
- **Q4 Will the operator raise `cleanupPeriodDays`?** Without it, every census reaches back only 30 days (F17). This is a machine setting, outside the repo. Operator need.
- **Q5 Is a block the agent fixes in one retry a cost worth counting?** Auto mode treats it as one retry. I count it, because the 73 blocks in F18 each cost a turn. The class table decides which count as false.
- **Q6 What guards quality while these numbers fall?** Nothing on the scoreboard. The 3a proofs do. Each report should say which proof covered the cut.
- **Q7 Does the portal factory run headless?** If yes, Claude Code's own telemetry (P8: tokens, `num_blocking`, subagent durations) becomes the natural feed and the transcript reader can go. Not now.

## 5. Pitfalls over the work's lifetime

- **R1 The data is being deleted.** Transcripts older than 30 days are gone (F17). Take the census first, before any other leaf.
- **R2 The scoreboard must not read records a later chart deletes.** `.hook-state.json` internals (lean-walk-control), `effort-evidence.jsonl` (X3), spine fixtures (lean-tests). Requirement to hand lean-walk-control: the phase-end record carries blueprint, phase, entered and closed times, dispatch count, repeat-dispatch count, blocks by code, gate failures, halt codes, session ids. Then C1 to C7 come from it and the transcript reader shrinks.
- **R3 Reruns and retries hide failures.** Already true here (F4). Always show first-run and final together.
- **R4 Round counts can be gamed.** Reviewers passing faster lowers M1. Pair M1 with a post-merge signal that already exists: `main red` notices and `akrogon rollback` uses. P9 writes the priority down.
- **R5 Setup drift breaks comparisons.** Claude Code moved from 2.1.331 to 2.1.332 inside five days of captures (F19). Record versions on every row. Re-baseline on change. Never compare across.
- **R6 Client data.** Census output is counts by code. Never copy `diagnostic` or `file` values, which hold paths and names.
- **R7 The ledger undercounts** (F12). A fix belongs to lean-check-classes or lean-walk-control: every block path writes one row. Until then transcripts are the count.
- **R8 Attribution.** The fix-loop numbers measure akrogon, the models and this repo together. A lean chart should claim only the cause classes it can move (G1, G3, G4).
- **R9 The scoreboard adds code and tests to a session that removes them.** Keep it to one script and one test. No fixture tree.

## 6. Baseline numbers found while mapping

For slot A to check, not a finished baseline.

| Metric | Value | n | Window |
|---|---|---|---|
| M1 re-reviews per leaf | mean 1.35, median 1, p90 3, zero 35% | 100 leaves | merged since 2026-11-25 |
| M2 merge returns per leaf | 0.42 | 100 leaves | same |
| M3 first-run verify red | 55% (71) | 129 runs | attempt rows since 2026-11-25 |
| M4 final verify red | 26% (33) | 129 runs | same |
| M5 rerun recoveries | 38 of 62 reruns | 62 | same |
| M6 merge attempt red | 29% (37) | 126 attempts | since 2026-11-25 |
| Blocks, largest session | 73 over 12 codes | 370 dispatches | one consumer session |
| Repeat dispatches, same session | 33 | 370 dispatches | same |
| Step run, `unique-pages` | 6 to 8 min, 49.8k to 64.5k output tokens | 7 runs | 2026-11-24 to 29 |

## 7. Searches and sources with nothing usable

Agent-run pass, 24 searches: Anthropic agent evals and harness, coding-agent interruptions and retries, eval variance and trials, Husain and Shankar, infrastructure noise, METR, HAL, LangChain trace evals, Cursor, Cognition, Factory, Amp, Replit, Vercel, OpenAI Codex harness evals, Claude Code OpenTelemetry, OpenTelemetry GenAI spans, Honeycomb and Charity Majors, Eugene Yan, Braintrust, Arize, auto mode false positives, multi-agent wall clock, Simon Willison, premature stops. No in-window first-hand post from Cursor, Cognition, Amp, Factory, Replit, Vercel, Willison, Majors or LangChain.

CI pass, 19 searches: flaky detection and merge queue red rate, DORA 2026 rework rate, agent-authored PR failure rates and review rounds, merge queue failure classes, OpenAI harness engineering, Stripe Minions, Slack, Uber, Spotify, Shopify, Dropbox, GitHub engineering, Meta flakiness score, Mergify, Trunk, Datadog, Chromium, Mozilla, StrongDM, Peter Albert. No in-window first-hand post from Google, Meta, Spotify, GitHub, Shopify, Dropbox, Datadog, Trunk, Graphite, Chromium, Mozilla, Cursor, Factory, Ramp or Sourcegraph. The Peter Albert post could not be found by search.

## 8. Position in short

1. Take the stop census from local transcripts and ledgers now. The data is deleted at 30 days and GitHub does not hold it.
2. Count stops by code with a script. Decide "false" with an operator-set class per code, not a kept model judge.
3. Measure minutes and tokens on a small pinned step bench, 5 runs a side, median and range.
4. Record the fix-loop baseline from 2026-11-25 on, with first-run and final red shown together. The old 50% and the new 25% are the same suite.
5. Seed akrogon for the merge red reason and for one command that prints the fix-loop rates. Build no fix-loop reader in this repo.
6. Keep one baseline record and one small client-run script. No dashboard, no gate.
