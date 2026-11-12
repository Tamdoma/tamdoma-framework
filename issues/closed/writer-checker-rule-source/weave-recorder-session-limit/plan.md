# Plan: weave-recorder-session-limit

Serial-solo: one unit owns every affected path, so implement-issue's rule has A implement this plan itself with no workers.

## Read-first

- `.claude/workflow/scripts/record-fixture-weave.ts` — `parseArgs`, `GRANT`, `CAPTURE_COMMAND`, `SessionBudget`/`guardBatch`, `judgmentSession`, the repair wave's `guardBatch` call, `recording-meta.json` write-back, header comment.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `runBatchChunk` (create launches inside `seams.launch`), `runRepairSession` (repair launches via `launchChecked`), `launchChecked`. Not changed.
- `.claude/hooks/tests/fixture-weave-recorder.test.ts` — usage-refusal loop, failure-loop, `RECORDER_TEST_HANDOFFS` stub, `hashTree` byte guard.
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` — `recordingFixture(seams)` preload template, `events.jsonl` event trace, `fixtureBytes`, two green recording cases, B-F3 repair-pool case, F3 chrome case.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — `## Recorded inputs` paragraph and `## Command inventory` fixture-weave line.
- `learnings/LESSONS.md` — 2026-11-06 chrome repair lesson (the unparseable plant ran 10 repair rounds): context for why the session limit exists; does not change the plan.

## Interfaces

Recorder:

- `parseArgs(argv)` returns `{ units, maxSessions }`. `--max-sessions <n>` required; `n` must match `/^\d+$/`, parse to an integer `>= 1`, and be `<= 24` (`MAX_BATCH_SESSIONS + MAX_COPY_JUDGMENT_SESSIONS`). Each violation goes through `usageFail` (exit 2) before any scratch or session work.
- `GRANT = 'fixture-weave re-record under the 2026-11-11 operator grant'`.
- `captureCommand(maxSessions): string[]` replaces the `CAPTURE_COMMAND` const; `recording-meta.json` writes `capture_command: captureCommand(maxSessions)` so a recording's metadata shows the exact invocation including its limit.
- `SessionBudget` gains `launched: number` and `maxSessions: number`. `guardBatch` and `judgmentSession` each check `budget.launched + 1 > budget.maxSessions` and fail `session guard: session <k> exceeds --max-sessions <n>` through the existing `fail` path (exit 1), each also incrementing `budget.launched` at its existing guard point. `batchLaunches`/`batchMax`/`judgmentSessions`/`MAX_*` unchanged.
- `recordAttempt(startedAt, units, maxSessions)`; `run` destructures `maxSessions` from `parseArgs`.
- Usage string and header comment name the required argument.

Tests: both files' `GRANT`/`grant` constants move to the 2026-11-11 literal; every recorder spawn gains the flag (file 2's `runRecorder` takes a `params: string[]` argument appended after `--units <units>`).

## Decisions

- D1 `--max-sessions` is required. Rationale (design): a required argument means an unbounded run cannot be started by leaving it out; the two paid leaves' grants name the flag.
- D2 One counter, one check site per launch kind. `budget.launched` is checked and incremented inside `guardBatch` (covers create pre-loop and every repair wave) and inside `judgmentSession` (covers copy judgments). `launchChecked` is not touched: it is shared with the live replay (design), and counting at the three existing guard call sites covers every session this invocation launches — create jobs are counted exactly once each in the pre-launch loop, each repair wave counts before `runRepairSession`, each judgment counts before `launchChecked`.
- D3 Judgment counter placement: the check runs at the top of `judgmentSession`, before the pinned-tier read and handoff write — the launch that would pass the limit does not happen, matching how `guardBatch` precedes its launch.
- D4 `captureCommand(n)` is a function, not a mutated const: the meta's `capture_command` must name the limit the run was given, and the function keeps the value a pure function of parsed args.
- D5 Ceiling coverage (answers `Open for the plan:` 1): charting found no case asserting the 22/2 values; live read confirms none — add one case per ceiling. Batch ceiling: `RECORDER_TEST_HANDOFFS=23` with `--max-sessions 24` trips `guardBatch` with `batch session 23 exceeds budget 22`. Judgment ceiling: a verify stub that requests a copy verdict three times (`verdict_needed`) with `--max-sessions 24` launches two judgments and the third fails `copy judgment session 3 exceeds bound 2`.
- D6 Where the count lives (answers `Open for the plan:` 2): inside `SessionBudget`, checked at the same call sites as the existing guards. No launch path in the recorder bypasses them: `runBatchChunk` jobs are pre-counted, `runRepairSession` is always preceded by `guardBatch` in `runRepairWave`, and `judgmentSession` is the only `launchChecked` caller.
- D7 Trip placement per session kind for criterion 3: create trips inside the pre-launch `guardBatch` loop (`--max-sessions 1`, 2 handoffs); repair trips at the second `guardBatch` in a run (`--max-sessions 1`: 1 create + repair wave); judgment trips at the second `judgmentSession` call (`--max-sessions 2`: 1 create + first judgment + `verdict_needed` again).
- D8 No paid or outside call: all tests run the recorder under the existing mock preloads; a real launch fails `UNEXPECTED_PAID_LAUNCH` (standing-design). What stays unproven until the paid leaves run: the limit on a real session — a real open limitation, preserved.

## Checklist

### Wave 1 (serial-solo): recorder-session-limit

Owned paths: `.claude/workflow/scripts/record-fixture-weave.ts`, `.claude/hooks/tests/fixture-weave-recorder.test.ts`, `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`, `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`.

Shared test resource: none beyond the existing mock preloads (no live fixture, account or test site).

Depends on: nothing.

Docs: `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` (in diff). No agent doc affected.

## Criteria → observations

### Criterion 1 — usage errors

Conditions on the decision: the check runs before any file change and before any session launch; each of missing / non-whole / <1 / >24 is refused.

Tests (file 1, extend the usage loop): `[--grant, NEW, --units, site-3/our-story]` (missing), plus `--max-sessions` `1.5`, `abc`, `0`, `-1`, `25`, and `--grant <OLD literal>` with valid rest. Observation: subprocess exit 2, `loggedScratchRoot` absent from disk, fixture-tree hash unchanged. Boundary: real subprocess running the real `parseArgs`; state before/after: fixture hash identical; product failure caught: an unbounded or mis-set invocation runs sessions. Size: seconds. Rerun trigger: model-facing — none; reruns under `hooks:selftest` by merge `verify`.

### Criterion 2 — known-good

Existing test extended, file 2 `gate-after-repair: a named repair clears co-attributed outside findings and records` passes `--max-sessions 4` (4 sessions would-be: 1 create + 1 repair + 1 judgment = 3 ≤ 4). Observation: exit 0, stderr empty, `recording-meta.json` exists, and a new assertion `meta.capture_command` contains `'--max-sessions'` and `'4'`. Boundary: real `recordAttempt` end-to-end under mock launches; failure caught: a valid run refuses or loses its limit from metadata. Size: seconds.

### Criterion 3 — deliberate break, three kind cases (file 2)

Each case asserts: exit 1, stderr contains `session guard: session <n+1> exceeds --max-sessions <n>`, `events.jsonl` shows exactly `n` launch stubs ran, `fixtureBytes` unchanged, logged scratch absent.

- Create (`--max-sessions 1`, 2-handoff create-emission stub): expected events `['verify']` (baseline verify only, no launch). Condition check on D2/D3: `launched` must count create jobs — the second `guardBatch` call must trip. Red-shown by temporary edit removing the `launched` check from `guardBatch`: `check plan-red-batchside-violation` — exit 1 `UNEXPECTED_PAID_LAUNCH` at `runBatchChunk`, no `session 2 exceeds --max-sessions 1` in stderr.
- Repair (`--max-sessions 1`, 1 create handoff stub, verify stub flags the named unit once; real `batch-lane repair` emits its handoff): expected events `['verify','batch','verify']`. Condition check: the repair wave's `guardBatch` must share the create counter. Red-shown same edit: `check plan-red-batchside-violation` — exit 1 `UNEXPECTED_PAID_LAUNCH` at `runRepairSession`, proving the repair launch was attempted.
- Judgment (`--max-sessions 2`, verify stub accepts then returns `verdict_needed`; `launchChecked` records `judgment`): expected events `['verify','batch','verify','judgment','verify']`. Condition check: the judgment guard must count the create session too. Red-shown by temporary edit removing the `launched` check from `judgmentSession`: `check plan-red-judgment-violation` — the second judgment launches (second `judgment` event), run dies later in `tierCheck`, no `--max-sessions` message.

Size: seconds each. Product failure caught: a launch over the operator-approved bound. Rerun trigger: model-facing inputs are the mock seams; recording: events.jsonl in the test; real consumers: none replay them — the tests' assertions are the consumers.

### Criterion 4 — grant literal and README

Old literal row in the usage loop exits 2 (same observation as criterion 1). New literal accepted: criterion 2's green case runs under it. README: `## Recorded inputs` command shape and `## Command inventory` line carry `--max-sessions <n>` and the 2026-11-11 literal; verified by read in review (no test asserts README text). Size: seconds.

### Criterion 5 — existing ceilings above the new limit (file 1 batch, file 2 judgment)

- Batch: `RECORDER_TEST_HANDOFFS=23`, `--max-sessions 24` → exit 1, stderr contains `session guard: batch session 23 exceeds budget 22`. Red-shown by temporary edit `batchMax: 24`: `check plan-red-batchceiling-violation` — run passed all 23 guards and reached `runBatchChunk` (`fixture session failure`), no `budget 22` message.
- Judgment: verify stub requests a verdict every round (`verdict_needed`), `launchChecked` returns a stub record, `--max-sessions 24` → two `judgment` events then exit 1 with `copy judgment session 3 exceeds bound 2`. Red-shown by temporary edit `MAX_COPY_JUDGMENT_SESSIONS = 3`: `check plan-red-judgmentceiling-violation` — a third judgment launched and the run failed `copy judgment session 4 exceeds bound 3`, no `bound 2` message.

Size: seconds. Product failure caught: the new limit accidentally widening or disabling the existing ceilings.

## Proof commands (all run, all green on the implementation)

- `akrogon run-check --name 'recorder-usage-guards' -- bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts -t 'usage refusal'` — criteria 1, 4 (old literal): `check recorder-usage-guards: 0`, 13 pass.
- `akrogon run-check --name 'recorder-green' -- bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'clears co-attributed'` — criteria 2, 4 (new literal): `check recorder-green: 0`.
- `akrogon run-check --name 'recorder-limit-trips' -- bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'session limit trips'` — criterion 3, three cases: `check recorder-limit-trips: 0`.
- `akrogon run-check --name 'recorder-ceilings' -- sh -c 'bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts -t "batch pool ceiling" && bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t "judgment ceiling"'` — criterion 5: `check recorder-ceilings: 0`.

Red on the unmodified recorder (tests committed at ccdd4ed50a): `check plan-red-usage` (old-literal row exit 1 not 2), `check plan-red-green` (new literal refused at parse), `check plan-red-trips` (exit 2 at parse), `check plan-red-ceilings` (exit 2 at parse).

Whole-file regression and types: `check recorder-full-files: 0` (28 pass across both files), `check plan-typecheck: 0` (`bun run hooks:typecheck`).

## Test-authoring constraint discovered

`mock.module` intercepts internal calls too: mocking `runBun` wholesale breaks `advanceOrdinary`, which shells `bun -e` through `runBun` (empty stdout → `JSON.parse` EOF). File-2 seams therefore delegate `runBun` to the real function and stub only the `batch-lane create round-2` label; `prepare-briefs`, `batch-lane reconcile`/`repair`, `finalize-network` and `enter-blueprint` all run for real, matching the file's existing fixtures. File-1's usage loop pins `RECORDER_TEST_FAILURE=session` so a row the unguarded recorder would accept cannot reach a real `launchChecked`.

## Pre-write condition trace (per done-criterion, against the decisions)

- C1 "stops before any session is launched and before any file changes": D1's refusal is inside `parseArgs`, which `run` calls before `mkdtempSync`; the usage-loop assertion on scratch absence and fixture hash is the case. Temporary-edit proof: none needed — the red state is the unmodified recorder (flag unknown to it → criterion met trivially or green-run refusal shows it); recorded red below is the tests failing for the missing behavior, which the skill accepts as the intended red.
- C3 "launches exactly as many sessions as the limit allows, never the next one": the `launched` counter must reach every launch path — the three trip cases each break one reachable path (create loop, repair wave, judgment) as recorded beside each case above.
- C3 "scratch consumer cleaned up": the guard's `fail` propagates through `recordAttempt` → `run`'s catch → `cleanup()`; trip cases assert the logged scratch path is absent.
- C5 "existing guards still stop": the ceilings must not be overridden by `maxSessions`; the ceiling cases use `--max-sessions 24`, so only the old constants can trip — temporary edits to those constants prove the cases bite.

## Implementation notes

2026-11-11 (check.fix, B's F1): D2 as implemented counted create sessions in a pre-launch loop over all jobs — a reservation, so a run needing `n+1` create sessions launched zero instead of exactly `n`, contradicting criterion 3. Corrected decision: `guardBatch` moves into the `seams.launch` wrapper the recorder already passes to `runBatchChunk`, so every create launch is guarded at the launch point; the `judgmentSession` check moves to immediately before its `launchChecked` for the same reason. D7's create trip-case observation becomes `['verify','batch']` — exactly one permitted launch before the refusal — and the batch-ceiling case observes 22 launches before `budget 22` trips. Repair and judgment paths already guarded at their call sites and are unchanged in shape. This narrows the plan's own decision toward the locked criterion; no brief or design line is weakened.

## Notes for review

- Brief says "an invocation whose work needs one session more than its limit"; all three trip cases trip at exactly `n+1` (create: job 2 with `--max-sessions 1`; repair: second `guardBatch` with `--max-sessions 1`; judgment: second `judgmentSession` with `--max-sessions 2`).
- `grants[]` is empty for this leaf; the design names no credentials and `env_names` is empty — no `Missing:` blockers.
- The two paid leaves (`finding-remedy-records` at most 3 sessions, `satellite-writer-contract` at most 4) consume `--max-sessions` and the renewed literal; this leaf launches neither.
- Count line: one `claude` process was spawned unplanned during plan debugging — a scratch preload that mocked only `spawnBun` let `runBatchChunk`'s real `seams.launch` reach `launchChecked`; the session ended before any Skill dispatch was captured and the process was killed. No grant covered it; `grants[]` is empty so nothing was exceeded; no paid artifact consumed. Not repeated: every committed test seam mocks `runBatchChunk`, `runRepairSession` and `launchChecked` together.
- `check plan-red-create-violation2` (exit 0) re-ran the three trip tests on the real implementation while isolating the violation — a green confirmation, not a red record.
