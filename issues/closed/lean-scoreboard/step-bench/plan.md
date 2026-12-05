# Plan: step-bench

Written from brief.md and design.md (both locked), the live surfaces they name, and the leaf-review corrections already folded into the design. No brief/design conflicts found beyond those the design already records. No doc outside the leaf is affected: the bench lives under `.claude/scoreboard/` (which no AREA.md or README indexes), and the two capture scripts document their own flags in their in-file headers, edited in the same diff. `docs/reference-index.md` needs no line: the scoreboard is not an operator surface. One line of documentation affected: the two capture scripts' header comments gain the new flags.

## Decisions

- **D1 Layout.** Everything bench-owned lives under `.claude/scoreboard/`: the driver modules `bench.ts` (CLI), `bench-tally.ts`, `bench-parallel.ts`, `bench-pin.ts`, the tests `bench-*.test.ts` beside them, and the bench data folder `.claude/scoreboard/bench/` holding `results.jsonl` (committed tally), `baseline.md` (committed baseline record) and `prep-input/` (committed job (c) input). Job names: `page-brief`, `seo-plan`, `parallel-pages`.
- **D2 Pin folder (design Open-for-the-plan, exact path).** `$HOME/.cache/tamdoma/step-bench/bin/` holds `claude` (wrapper script) and `claude-bin` (`cp --reflink=auto /usr/lib/claude-code/claude`), created/refreshable by `bun .claude/scoreboard/bench.ts pin`. The wrapper execs `claude-bin` with `DISABLE_UPDATES=1` and, only when some argument is exactly `-p` or `--print`, appends one line to the file named by `TAMDOMA_BENCH_MARKER_FILE` (exact-argv matching, so prompt text can never false-positive). PATH for every trial is `<dispatchers>:<pin folder>:<inherited PATH>` with `<dispatchers>` = `$HOME/.local/state/omarchy/agent-accounts/bin`; `omarchy-agent-account-exec` then resolves the wrapper as the first non-dispatcher `claude` and keeps the default account (readiness proof P1). The pinned version is never hand-recorded: trial rows record what transcripts carry, and `bench pin` prints the copied binary's version.
- **D3 Budget value (design Open-for-the-plan).** `maxBudgetUsd` = `6` on every launched session: at least twice the largest recorded capture-session cost relevant here ($2.99 for seo-planning-buffalo per bench-final-check-C; the largest session cost in any existing capture meta.json is $4.15 but that wireframes finalize is not a bench shape; job (c) has no recorded cost — 3× the recorded $0.58 write-batch slot plus parent overhead is comfortably under 6). The figure is one constant in the bench modules, passed to the capture scripts as `--max-budget-usd 6` and to job (c)'s `launchSkillSession` call directly.
- **D4 Worktree cleanliness across trials (design Open-for-the-plan, C 11).** Tally rows buffer outside the repo at `$HOME/.cache/tamdoma/step-bench/tally-buffer.jsonl`, appended per completed trial. At `run` start, stale buffer rows (from a crashed earlier run) flush into `.claude/scoreboard/bench/results.jsonl` first, deduped by `run_id`/index; during the run, rows flush after the final trial or in the failure path before exit. The worktree therefore stays clean at every trial launch; `createReplayConsumer`'s dirty-tree refusal is the enforcement if that invariant ever breaks. Restart boundary of this slow-run leaf: the trial — a crashed run loses at most the in-flight trial, and the operator resumes with the remaining `--trials` count read from `bench.ts report`.
- **D5 Job (a) path (design Open-for-the-plan).** `--prep-only` extends from ecommerce to the writer-lane cases (`happy`, `spec-sections`, `unique-pages`): `runWriterLane` returns after the prep session publishes `manifest.yaml` and `_batch-assignments.yaml`, before `batch-lane create`. Job (a) is `capture-website.ts --case unique-pages --prep-only` — one write-content prep session, the page-brief step, ~$1.03 in the existing recording. The bench never runs the batch or verify sessions for job (a).
- **D6 Job (c) driver.** `bench-parallel.ts` builds the consumer with `createReplayConsumer`, copies the committed prep input into it (verbatim, mirroring the recording-restore pattern), runs the same preflight as the capture lane (`writeSpecRoots`, `writeWorkspaceState` phase `content-writing`, `seedHookState`, `releaseSessionLease`, `validateHandoff` per handoff), then launches one parent session (PARENT pin `claude-sonnet-5-5`/`high`, the capture machinery's fixed shape — the only repeatable stand-in for the walk's orchestrator) prompted to invoke `meta-batch-slot-6`, `-7`, `-8` in one message, each with one batch handoff path, then stop. No `parallel_execution` state block: the live capture lane admits slot dispatches without one, proven by every existing write-batch capture. After the session: exactly 3 dispatches asserted, side-by-side checked from child transcripts, fanout recorded.
- **D7 Chosen units and pruning.** Job (c) keeps `bed-bugs`, `new-providence-nj`, `chatham-nj` and drops `homepage` — the closure-minimal set: bed-bugs links only to the two town pages and they link back, so dropping the homepage removes exactly the homepage rows of `internal-links.yaml` and nothing else. `bench.ts build-prep-input` performs the derivation once at implement time (free, deterministic): copy the unique-pages recording artifacts and `inputs/unique-pages/business`, prune the unit set in manifest/specs/`internal-links.yaml`, set every unit `status: pending`, write `_batch-assignments.yaml` with `units_per_agent_per_round: 1`, one unit per batch, run the real `batch-lane create` inside a throwaway replay consumer, collect the three handoffs, write `state.md` for phase `content-writing`. The input is committed pre-dispatch: no `.hook-state.json`, no agent ledger (the capture lane regenerates hook state per dispatch).
- **D8 Transcript reading.** Trials are measured from `~/.claude/projects/<encoded-consumer-path>/`: exactly one top-level `<sessionId>.jsonl` (any other count is a loud failure) plus `<sessionId>/subagents/*.jsonl`. `scan.ts` (the stop-census reader the brief names) is extended minimally: `rowFields` also reads the top-level `version` key, and `SessionScan` gains `versions: string[]` in first-seen order. Minutes = first-to-last timestamp across main and subagent files; tokens summed across all files; cost = summed `costUSD` of top-level files only (child spend rolls into the parent's `cost-state` rows); stops counted per file from transcript hook envelopes and classed with the merged class table — the temp consumer's ledger is deleted by capture cleanup, so transcript-only counting is the design's resolution (B L12).
- **D9 Tally row (committed `results.jsonl`, one JSON object per line).** `schema` tag, `run_id`, `trial_index`, `kind` (`proof`/`baseline`/`chart`), `job`, `model`, `effort` (the dispatched skill's pin — sonnet-5-5/high for write-content/write-batch, opus-5-5/high for the SEO-plan child), `parent_model`/`parent_effort` (the fixed PARENT pin), `claude_version` (the single distinct transcript version), `commit` (worktree HEAD sha), `first_ts`, `last_ts`, `minutes`, `tokens.output/cacheRead/cacheCreation`, `cost_usd`, `stops` (per class plus per code), `session_total_after` (rows in results including this one), `overlap`/`fanout` (job (c) only), `transcripts_dir` (debug pointer). The model/effort pairing rule of S5 reads model+effort+version from these fields.
- **D10 Session cap.** Before launching anything, `run` counts rows in `results.jsonl` (after the buffer flush); if `count + k > 100` it exits 1 naming the count and that 100 is the operator's limit under A's reading of "a bit more" (forks/bench.md), writing no buffer row and launching nothing. Counting at 70 continues: every report line shows the running total against 70.
- **D11 The one command.** `bun .claude/scoreboard/bench.ts run --job <name> --trials <k>` runs trials strictly sequentially. Each trial is one `akrogon run-check --name bench-<job> -- env PATH=<dispatchers>:<pin>:<path> TAMDOMA_BENCH_MARKER_FILE=<cache>/session-markers.log <job command>` spawned by the bench with a shell-free argv (pre-expanded paths); run-check logs land in the leaf's `implementation/` per B L11. Job commands: (a) `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages --prep-only --recording-dir <scratch> --max-budget-usd 6`, (b) `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --case national --recording-dir <scratch> --max-budget-usd 6`, (c) `bun .claude/scoreboard/bench-parallel.ts run-trial --evidence-root <scratch> --max-budget-usd 6`. `bench.ts report` prints rows with totals against 70; `bench.ts baseline` computes per-job median and full range and writes `baseline.md` including the stated-limits sentences verbatim.
- **D12 Recording-dir plumbing (C 11).** Both capture scripts gain `--recording-dir <dir>`: the recording tree (the `writeRecording` destination in capture-website; the `seo-planning/<case>` destination in capture-seo-planning) goes there instead of the committed fixture path; default behavior unchanged. Both gain `--max-budget-usd <n>` threaded to the session launch input. In capture-website the plumbing threads through `runSession` in capture-shared; in capture-seo-planning through `captureStage`'s `deps`/target in phase-capture — the two existing session seams, no third path.
- **D13 Scan extension ownership.** `scan.ts` is in this leaf's owned surfaces (shared module the bench consumes; the version read is additive and its existing tests keep passing). Its bench-facing test lives in `bench-tally.test.ts`.
- **D14 Baseline medians.** `baseline.md` is computed over the 5 post-proof trials of each job; the proof trial of job (c) is recorded with `kind: proof` and shown in the report but excluded from medians. Stated limits verbatim: "(c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent" and "this machine only", plus the pin/model/effort/commit header.

Interfaces the units share (tests import these names):

```text
bench-tally.ts:
  type TrialFile = { path: string; role: 'main' | 'subagent' }
  scanTrialTranscripts(files: TrialFile[]): { firstTs, lastTs, minutes, tokens:{output,cacheRead,cacheCreation}, costUsd, versions: string[], stops: {byClass,byCode}, sessions: number }
  buildTallyRow(scan, meta): TallyRow          // loud on versions.length !== 1
  checkCap(existing: number, requested: number): { allowed: boolean; refusal?: string }   // cap 100
  verifySequencing(rows: TallyRow[]): { ok: boolean; violations: string[] }                // per run_id, first_ts non-decreasing across consecutive trials
  median(values: number[]): number; rangeOf(values): { min, max }
  renderBaseline(rows: TallyRow[]): string     // includes the two stated-limit sentences
bench-parallel.ts:
  checkSideBySide(windows: { agent, firstAssistantTs, lastAssistantTs }[]): { pass, failures[] }   // max(first) < min(last)
  computeFanout(windows, wallMs): number
  checkPrepInputShape(root: string): { ok, failures[] }
bench-pin.ts:
  wrapperScript(pinDir: string): string        // exact-argv -p/--print marker logic
capture-website.ts / capture-shared.ts / phase-capture.ts:
  launch inputs carry maxBudgetUsd when passed; writer-lane prep-only resolution exported
```

## Read-first paths

- `.claude/scoreboard/scan.ts`, `census.ts`, `class-table.ts` — the transcript reader and class table this leaf extends/consumes
- `.claude/scoreboard/stop-census.test.ts` — test style (synthetic JSONL fragments, temp dirs)
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `maxBudgetUsd`, dispatch records
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer` (dirty-tree refusal, trust, bun install)
- `.claude/workflow/scripts/lib/phase-capture.ts` — `writeSpecRoots`, `writeWorkspaceState`, `seedHookState`, `releaseSessionLease`, `validateHandoff`, `captureStage`, `CaptureStageDeps`, PARENT
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — `runSession` seam, cleanup
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — job (a) driver, `--prep-only` extension point (`runWriterLane`), recording destination in `capture()`
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` — job (b) driver, `dest` in `runCase`
- `.claude/hooks/tests/fixtures/client-voice-spine/website/unique-pages/` — recording artifacts the prep input derives from (artifacts/workspaces, meta.json) and `website/inputs/unique-pages/business`
- `.claude/workflow/orchestrator/parallel.md` — Round Dispatch Protocol, batch handoff shape
- `.claude/skills/_shared/constants/batch-slot-pool.json`, `.claude/skills/meta-batch-slot-6/SKILL.md` — slot pool groups, slot render shape
- `.claude/hooks/pretool/pretool-skill.ts` — slot claim enforcement (session cap 5, no `parallel_execution` requirement)
- `issues/chart/lean-scoreboard/forks/bench.md` (copied into design.md) — the session-cap wording and cost evidence
- `docs/reference-index.md` grounding lines: hooks AREA, workflow AREA

## Waves

Every test below is written by this planning pass and committed on the leaf branch before product code; workers implement product only.

Wave 1 (three units, disjoint paths, no shared resource):

- **U1 — capture flags.** Owns `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `capture-shared.ts`, `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts`, `.claude/workflow/scripts/lib/phase-capture.ts`. `--recording-dir` and `--max-budget-usd` in both capture scripts; `--prep-only` extended to writer-lane cases; in-file header docs updated.
- **U2 — tally core.** Owns `.claude/scoreboard/bench-tally.ts`, `.claude/scoreboard/bench.ts` (CLI: run/report/baseline/pin/build-prep-input), `.claude/scoreboard/bench-pin.ts`, `.claude/scoreboard/scan.ts` (version extension). No dependency on U1/U3 product: the CLI shells job commands as strings; tally tests use synthetic transcripts.
- **U3 — parallel job and prep input.** Owns `.claude/scoreboard/bench-parallel.ts` and `.claude/scoreboard/bench/prep-input/`. U3 builds the input by executing the D7 procedure directly (deterministic, no product code needed: copies, yaml edits, one `batch-lane create` inside a scratch replay consumer). U2's `bench.ts build-prep-input` only codifies the same steps for later regeneration and is verified against U3's committed output; neither unit imports the other's product code.

Wave 2: nothing — verification and the baseline run are the leaf's own execution stage, not worker units.

Units share no test resource: U1 tests are in-process function tests with temp dirs; U2/U3 tests use synthetic transcripts and the committed input. Trials never run in tests — the machine and account contention the brief names does not apply because no test launches a session.

## Criterion verification

### C1 — pinned binary, transcript version, marker file

- Observation: trial transcripts carry exactly one distinct version equal to the copied binary's; the marker file gains exactly one line per trial (session-shaped invocations only). Real boundary: the tally computation itself — every trial row is refused loudly when `versions.length !== 1` or the marker count mismatches launched sessions, so any green baseline run proves C1 for each of its trials.
- Tests: T5 wrong-version fixture rejected, marker-mismatch fixture rejected (bench-tally.test.ts); T11 wrapper template marks only exact `-p`/`--print` invocations (bench-pin coverage inside bench-tally.test.ts). T13 scan.ts reads `versions` (scan extension).
- Live observation command: `bun .claude/scoreboard/bench.ts report` rows plus `wc -l ~/.cache/tamdoma/step-bench/session-markers.log` — expected 16 lines after the baseline.
- Condition trace: the decision that can violate "the pinned binary ran" is D2's PATH ordering; the violation (the system binary executing sessions) shows as a version mismatch or missing markers in T5-shaped real rows — caught at tally time in the same invocation that launched the trial. Test T5 is shown red at plan time with synthetic fixtures carrying `2.1.331` against pin `2.1.334`.
- Size: minutes per trial. Rerun trigger: model/effort/pin change or refusal of the pinned binary (bench S4); model-facing inputs are the consumer tree at the worktree HEAD plus the pinned binary; the recording is the results rows; consumers replaying it are the per-chart before/after comparisons.

### C2 — one command, k trials sequential, tally row complete

- Observation: `bench.ts run --job <j> --trials <k>` spawns one `akrogon run-check` per trial, strictly after the previous exits; rows carry every named field.
- Tests: T1 tally from synthetic main+subagent transcripts (minutes across files, tokens summed, cost top-level only, stops by class); T6 sequencing verifier accepts sequential windows and flags overlapping ones; T2 row-field completeness on a synthetic scan. Live: baseline rows in `results.jsonl` and `verifySequencing` over them (run inside `bench.ts report`, exit non-zero on violation).
- Condition trace: "one after another because trials share this machine and account" — the decision that can break it is D11's spawn loop; a violation (a trial launched while the previous runs) shows in overlapping transcript windows, caught by T6's logic over real rows at report time. T6 red at plan time: overlapping synthetic rows flagged; module absent.
- Proof command for the live side: `bun .claude/scoreboard/bench.ts report` (exit 0, totals shown against 70).
- Size: the baseline run is hours (est. 16 trials × 3-6 min plus consumer builds ≈ 1.5-2.5 h). Rerun trigger as C1.

### C3 — refusal before launch at session total 100

- Observation: with rows + requested trials over 100, the command exits non-zero naming the count, having written nothing and launched nothing.
- Test: T4 `checkCap(99, 1)` allowed, `checkCap(99, 2)` refused with the count in the message; CLI-level test spawning `bench.ts run` with a synthetic results file of 99 rows and `--trials 2`: exit non-zero, refusal text carries "100"/count, buffer file untouched (run before any trial machinery — a job flag naming a nonexistent job is fine because the cap check precedes job resolution; the implementation orders cap before job validation).
- Condition trace: the condition "refused before it launches" is broken only if the cap check runs after a launch; the CLI test observes no buffer write and fast exit (sub-second), which only holds when refusal precedes consumer building and spawning. Red at plan time: module absent.
- Proof command: `akrogon run-check --name test-stop-census -- bun run test:stop-census` covers T4.
- Size: seconds. Rerun trigger: any edit to bench.ts run path.

### C4 — job (c) input shape, side-by-side, fanout

- Observation: committed input holds exactly the named pre-dispatch files; in a trial each agent's first assistant row precedes every other agent's last; fanout recorded; serialized agents fail the trial loudly.
- Tests: T10 `checkPrepInputShape` over the committed input (3 handoffs × 1 item, manifest/assignments/units_per_agent_per_round 1, state.md present, business present, no `.hook-state.json`, internal-links closure); T8 `checkSideBySide` passes overlapping synthetic windows and fails serialized ones with a loud message; T9 `computeFanout` hand-computed.
- Live: proof trial row carries `overlap: pass` and `fanout`; baseline rows of `parallel-pages` the same.
- Condition trace: "fails loudly when they do not" — the violation is a silent pass; T8's serialized case is the violation maker, red at plan time (module absent), and the live trial would exit non-zero before any tally write if the model serialized the dispatches.
- Size: input check seconds; live trial minutes. Rerun trigger: prep-input regeneration (bench S1 G3: when a chart changes the prep shape) — rebuild with `bench.ts build-prep-input` and rerun job (c)'s before side.

### C5 — no fixture/recording writes outside .claude/scoreboard, clean worktree

- Observation: capture writes redirected by `--recording-dir`; nothing in the worktree changes between trials; `git status` empty after the baseline.
- Tests: T12 recording-destination resolution (capture-website `caseDirFor`, capture-seo-planning dest resolution) points inside the passed dir and never at the fixture tree; T14 `--prep-only` accepted for writer-lane cases and rejected for invalid combos; T15 `maxBudgetUsd` lands in the launch input both scripts build (capture-shared runSession seam and captureStage deps seam).
- Live proof command: `git status --porcelain` in the worktree after the baseline run — empty; `git diff --stat HEAD -- .claude/hooks/tests/fixtures` — empty. Both run by the implementer and quoted in the report.
- Condition trace: "worktree stays clean between trials" is enforced by construction (D4: the only repo write is the post-loop flush) and by `createReplayConsumer`'s dirty-tree refusal inside every trial after the first — a violation makes trial 2 fail loudly, never silently passes. Traced, no additional case: the enforcement is the product's own refusal, exercised by every real run.
- Size: seconds (test side). Rerun trigger: capture-script edits.

### C6 — committed baseline from fresh trials on the pinned version

- Observation: `results.jsonl` holds the proof trial of (c) then 5 trials per job; `baseline.md` carries per-job-and-measure median and full range and the stated limits; every row's `claude_version` is the pinned one.
- Test: T7 `median`/`rangeOf` hand-computed; `renderBaseline` output contains the two verbatim sentences and per-job rows. Red at plan time: module absent.
- Live execution (the implementer's final verification, in order):
  1. `bun .claude/scoreboard/bench.ts pin` (prints copied version)
  2. `akrogon run-check` wrapper is unnecessary here — the bench itself spawns run-check per trial; the operator-visible commands are:
     `bun .claude/scoreboard/bench.ts run --job parallel-pages --trials 1` (proof, `kind` flag set by `--kind proof`)
     `bun .claude/scoreboard/bench.ts run --job page-brief --trials 5`
     `bun .claude/scoreboard/bench.ts run --job seo-plan --trials 5`
     `bun .claude/scoreboard/bench.ts run --job parallel-pages --trials 5`
     then `bun .claude/scoreboard/bench.ts baseline` and commit `results.jsonl` + `baseline.md`.
  3. The grant covers these (paid sessions through run-check, per-session budget 6, session total 16 ≤ 100).
- Size: hours; restart boundary per D4. Rerun trigger: pinned version refused, model or effort change, or operator choice (bench S4).
- What stays unproven: nothing mechanical; the measurements are records, and their meaning (before/after comparisons) belongs to the charts that consume them.

## Test list (written red-first this pass, in three files)

`.claude/scoreboard/bench-tally.test.ts`: T1, T2, T4 (+CLI spawn), T5, T6, T7, T11, T13.
`.claude/scoreboard/bench-parallel.test.ts`: T8, T9, T10.
`.claude/hooks/tests/capture-bench-flags.test.ts`: T12, T14, T15.

Run command for every one: `akrogon run-check --name test-stop-census -- bun run test:stop-census` (scoreboard files) and `akrogon run-check --name test-capture-bench-flags -- bun test --isolate .claude/hooks/tests/capture-bench-flags.test.ts` for the flags file. Red outputs recorded below before the test commit.

## Red-run record

Tests committed on the leaf branch in `c7edf3877f` before any product code.

`check test-stop-census: 1 implementation/check-test-stop-census-1796354450126-1419260.log` — red, covering T1, T2, T4, T5, T6, T7, T8, T9, T10, T11, T13:

```
.claude/scoreboard/bench-tally.test.ts:
error: Cannot find module './bench-tally' from '.../bench-tally.test.ts'

.claude/scoreboard/bench-parallel.test.ts:
error: Cannot find module './bench-parallel' from '.../bench-parallel.test.ts'

.claude/scoreboard/bench-scan-version.test.ts:
    expect(scan.versions).toEqual([PINNED]);
- ["2.1.334"]
+ undefined
(fail) scanSessionFile versions > T13: collects distinct top-level version values in first-seen order
```

T13's red is a behavior failure against the existing scan.ts (`versions` undefined on real transcript rows carrying top-level `"version":"2.1.334"`), not only a missing module. The other reds are missing-product reds; their violation-makers (wrong-version fixtures, serialized windows, over-cap counts, overlapping trial windows, hook-state in the input, --version invocation) are written into the tests so the greens prove the conditions, per the per-criterion condition traces above.

`check test-capture-bench-flags: 1 implementation/check-test-capture-bench-flags-1796354457882-1433633.log` — red, covering T12, T14, T15:

```
SyntaxError: Export named 'caseDirFor' not found in module '.../capture-website.ts'.
```

Note: the first attempt without `./` (`bun test --isolate .claude/hooks/tests/capture-bench-flags.test.ts`) matched no files; the proof command for this file is `bun test --isolate ./.claude/hooks/tests/capture-bench-flags.test.ts`.

## Implementation notes

- 2026-12-04: The scan-version reader test (T13) lives in its own file `bench-scan-version.test.ts` rather than inside `bench-tally.test.ts` as the test list first wrote it, so its red at planning showed the real missing behavior (`scan.versions` undefined on existing scan.ts) instead of a missing-module import error. Same coverage, no criterion change.
- 2026-12-04: D4/D11 cache and tmp paths (`$HOME/.cache/tamdoma/step-bench/`, evidence roots under `os.tmpdir()`) implement the design's "outside the repo" requirement; implement-issue's `$TMPDIR` rule for seat scratch does not apply to the product's own cache layout, which the design fixes as the user's cache.
- 2026-12-04: U3's handoff generation runs the real `batch-lane create` inside a scratch tree with the repo's `.claude` symlinked in, per the D7 procedure; the committed input is its verbatim output, so regeneration with `bench.ts build-prep-input` must produce byte-identical handoffs apart from embedded timestamps/ids.
- 2026-12-04: Grant sizing for the baseline execution stage (A's own verification, not a worker): 16 bench trials, sized from `check_end` history of the existing captures — seo-planning-national wall ~4.1 min, unique-pages prep ~3.0 min, job (c) unknown first estimate ~10 min per trial including consumer build; total budgeted at 3 hours for the four `bench.ts run` invocations. The grant in readiness.yaml covers these paid sessions (operations: run-check of the bench's three jobs; bounds: per-session max-budget-usd 6; stop line: no session total above 100).
- 2026-12-04 implement wave 1: three units delegated, all green on landing; one test correction under the locked-test rule — T9's comment misread two of three window durations (agents sum 777s over the 300s wall, not 800s), expectation corrected to 777/300 in commit 11391d85e6 with the fixture evidence in the trailer.
- 2026-12-04 implement finding that changes D6's mechanism, evidence-backed: print mode on the pinned binary runs every foreground fork serially, including context:fork skills — the first proof trial showed the parent's three same-message Skill invocations of meta-batch-slot-6/7/8 executing one after another (transcript message msg_011Chg28nhdHha2ARck9, all depth-1 slot agent metas requestShape foreground, windows strictly non-overlapping), and 618 captured print-lane sessions show foreground-only depth-1 agents while interactive sessions show background. A controlled probe (session d6a5631b) showed background Task agents in print mode overlap. Job (c) therefore dispatches as the brief's criterion 4 requires, through the production slot skills, but with the parent launching three run_in_background Task agents in one message that each invoke one meta-batch-slot skill: the skill, its hooks (slot claims, validation) and the rendered worker are unchanged production surfaces, and overlap is measured on the forked slot agents' own transcripts as before. A background-task auto-wait behavior of print mode (probe: 18.9s session for two 12s-sleep agents) makes the parent wait unnecessary prompting. Trial transcript collection walks the session dir recursively because the slot forks are depth-2 children of the task agents in this shape.
- 2026-12-04 paid sessions for the baseline execution stage: 16 bench trials, sized from existing capture check_end history (seo-planning-national ~4.1 min, unique-pages prep ~3.0 min, job (c) first estimate ~10 min); per-session maxBudgetUsd 6; one additional ~$0.10 haiku probe session deciding the print-mode serialization question. Total measured spend across all trials: $19.86 across 16 rows; session total after the baseline is 16 of the 100 cap, 16/70 shown in report rows.
- 2026-12-04 check.fix round 1: four findings repaired. B-F3 moves scan.ts timestamp accumulation above the row-type filter (queue-operation rows now start the measured window; all 17 rows recomputed from preserved transcripts, max single-row delta 0.932s). B-F4 adds the fanout measure row to renderBaseline. B-F1 adds `outcome` to tally rows: failed launched trials now write rows counting toward the cap but excluded from medians; the real failed proof trial is reconstructed from its preserved transcripts (cost $0.8497, matching review evidence exactly) as row 1 chronologically, totals renumbered 1..17. A-F1 adds `checkPagesWritten`: run-trial fails loudly when any handoff-declared page file is missing. Reproduction tests T16-T19 committed red-first in `dcd05a4a91` before the fixes.
- 2026-12-04 check.fix round 2: B-F1 repeat — failure accounting is decoupled from measurement validation (`failedTallyRow` skips the pin check; `buildTallyRow` keeps it). Launched trials rejected by validation now consume cap slots. T20's fixture boundary (fixture HOME, fixture pin/akrogon/bun executables, replayed transcripts) is the cap regression harness; no session ever launches in it.
