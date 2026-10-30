# Plan: gate-runs-outside-hooks

Gate execution leaves `completeDispatch` entirely. A new CLI (`run-verification-gates.ts`) and the two unbounded recovery scripts execute gates through a shared executor that writes attempt-bound `GateRun` records only; every hook-path completion consumes runs stamped with its own attempt identity, derives findings/verdicts, records still-missing gates as `unknown` problems, and names an executable recovery command.

## Decisions

- D1 (Q3 3a): `completeDispatch` consumes only. The `runVerificationGates(...)` call inside `completeDispatchResult` is replaced by `consumeVerificationGates(...)`, which never spawns. Gate execution exists only in `executeVerificationGates`, reachable from the new runner script, `recheck-completion.ts` and `effort-evidence-reconcile.ts` (all outside the lease lock). `posttool-skill`, `subagentstop-skill`, `posttool-taskstop-skill`, `posttool-failure-skill` and `pretool-skill`'s `reconcilePendingInline` pass nothing new for gate execution — they get consumption for free through the shared completer. `GATE_UNRUN` joins `CompletionFailureCode`.
- D2 (Q3 attempt binding, FC2-B2): `GateRun` gains `session`, `window_key`, `opened_at` and `outcome: { kind:'passed' } | { kind:'failed', output:string }`, all optional on the interface (base-era records lack them). `gateRunKey` gains a `::${session}:${opened_at}` suffix for attempt-stamped runs so same-work runs of different attempts coexist. New shared type `GateAttempt = { session: string; window_key: string; opened_at: number }` (selector triple). Attempt binding is judged on the fields; `session === ''` still binds (recordless completions are session-less, and a run stamped `''` is consumable only by a recordless attempt).
- D3 (run side effects, C D2): `recordGateRun` writes run records only: the unknown-problem clear, the finding/problement retirement loop and the retired-signal append move to a new `consumeGateRunSideEffects(state, attempt, producedKeys)` in `hook-state-tracking.ts`, invoked inside `completeDispatch`'s consume for the runs bound to its own `GateAttempt` (same `runCoversFinding` same-work semantics, same `produced` exclusion — findings this consume just created are not self-retired). Return type becomes `void`; its signature gains optional trailing `attempt: GateAttempt` and `outcome` carried on `work` (`work.outcome`). Base-era records (no `session`) cannot retire anything (no attempt binds them).
- D4 (executor extraction): `runVerificationGates` splits into `resolveGateApplicability(skill, skillName, handoff, phase)` and `executeVerificationGates({skill, skillName, handoff, phase, attempt, signalOrigin?})` in a new `.claude/hooks/infrastructure/verification-gates.ts` (no `posttool` import — `problemRecordContext`, `resolveDispatchRoute`, `gateBindingMatches`, arg binding, `gateBuild`/`resolveRunBuild` move with it). File-level errors (parse, `GATE_BINDING_CONFLICT`, `GATE_ROUTE_UNDECLARED`, `GATE_ROUTE_UNRESOLVED`) return `{ok:false, gateId, detail}`: the executor prints and exits 1 writing no run; consume derives the same `failGate` finding as today (`GATE_FAILED`). Per-gate arg-binding/evidence errors record `{kind:'failed', output}` runs (they are gate results, not executor errors). A script gate's nonzero exit records `{kind:'failed', output}`; a zero exit records `{kind:'passed'}`. The executor records each gate's `GateRun` immediately after it finishes (kill-safe resume) and skips gates already holding a run bound to `attempt` that passes `gateRunCurrent`. `gateRunCurrent(run, attempt)`: `run.session === attempt.session && run.window_key === attempt.window_key && run.opened_at === attempt.opened_at && runArtifactsCurrent(run.artifacts) && (run.build === undefined || buildCurrent(run.build))`. `entered_at` and `unit_ids` stay record fields used by side effects and `advance-phase`, not currency.
- D5 (consume): `consumeVerificationGates(skill, skillName, handoff, phase, attempt | null, recordCtx)` in `skill-completion.ts` returns `{ produced: string[]; failedGate: FindingGate | null; unrun: string[] }` replacing `gateRunResult`/`failedGateId`. Order per applicable enabled blocking gate: `resolveGateApplicability` error → `failGate` (produced, as today); attempt-bound current failed run → derive `finding_id` with the unchanged recipe (`sha256(canonicalJson({skill, phase, entered_at, unit_ids, output}))[:16]`, `entered_at`/`unit_ids` from the run's work scope) then `failGate`-equivalent write (`setPendingVerificationGate` + checker problem + bindings from `problemCtx`, `unit_ids` from `run.unit_ids`); attempt-bound current passed/absent-outcome run → counted; missing or stale → `unrun` plus `unknown` problem (`location unknown:<skill>:<gateId>:<phase>`, `detail: 'unrun: <command>'` where `<command>` = `gateRecoveryCommand`). After the loop: `consumeGateRunSideEffects(attempt, produced)` only when `attempt !== null`. A `runner-error` run bound to the attempt (the executor never writes one; kept only if a caller ever records it) is treated as a failed run by the same derivation. `gateExcused` keeps reading `produced` against `residueDisposition` — unrun gates are never excused.
- D6 (recovery command naming): `gateRecoveryCommand({dispatch, gateAttempt, gateRecovery})` — live `dispatch` → `replayCommand(dispatch)` (recheck executes missing gates itself); `gateRecovery === 'reconcile'` → `bun .claude/hooks/scripts/effort-evidence-reconcile.ts` (drains retained entries); `gateAttempt` set → `bun .claude/hooks/scripts/run-verification-gates.ts --step <phase-or-skill> --session <s> --window <w> --opened_at <t>`; else the literal `rerun skill <skillName>` (no executable exists; stated text, no invented command). The `GATE_UNRUN` detail is `verification gates unrun: <ids>; run <command>`; the same `unrun:` detail string lands in the `unknown` problem evidence. `recordSkippedUnknowns` appends `; unrun: <command>` to its `skipped:` detail so skip paths also name recovery.
- D7 (FC2-B1/B2 retained identity): `PendingInlineCompletion` gains `gate_attempt: GateAttempt`, captured at `openPendingInlineCompletion` in `posttool-skill.ts` as `dispatch ? {session, window_key, opened_at}` from the live record : `{session: deferSession, window_key: normalizeRepoRelative(argsPath), opened_at: Date.now()}`. `DeferredProgression` gains `session_id`, written by `putDeferredProgression` from the completing dispatch's `session_id` (legacy entries fall back to the `dispatchId` first-colon prefix). `CompleteDispatchContext` gains `gateAttempt?: GateAttempt` and `gateRecovery?: 'reconcile'`. `reconcileOneInline` (both branches), `effort-evidence-reconcile`'s `reconcilePendingEntry` and `applyDeferredProgression` pass their retained attempt; on a `GATE_UNRUN` result they re-store the drained entry when a `gate_attempt` exists (identity-less legacy entries stay taken and name `rerun skill`).
- D8 (criterion 8): `recheck-completion.ts` resolves selector/candidates and `replayKind` read-only **before** `withLeaseLock`, calls `executeVerificationGates` for the resolved attempt identity (recordless-deferred: `{session: deferred.session_id ?? dispatchId-prefix, window_key: deferred.handoff_path, opened_at: deferred.opened_at}`), then re-resolves inside the lock and completes as today. `effort-evidence-reconcile.ts` calls `executeVerificationGates` under the retained identity before each `takePendingInlineCompletion`/`takeDeferredProgression` drain when `entry.gate_attempt` exists. Both keep spawning in-process via the executor — never inside the lease lock.
- D9 (the command): `.claude/hooks/scripts/run-verification-gates.ts`. Form 1 `--handoff <path>`: resolve `state.skill_dispatches[normalizeRepoRelative(path)]`; missing record → `refused: no live dispatch record for <path>`; `claimed_at` set → `refused: record already claimed; recheck with <replayCommand>`; exit 1 on refusal. Form 2 `--step <name> --session <s> --window <p> --opened_at <ms>`: no live-record requirement (retained selector for recordless/claimed/direct recovery); skill resolves from `--step` (skill name — criterion 9) with handoff parsed at `--window` for phase/arg binding; exit 2 on malformed args. Applicability errors and gates still unrecorded after execution → exit 1; every applicable gate holding a fresh attempt-bound record (pass or fail) → exit 0. Runs stamp `{session, window_key, opened_at}` (live mode from the record, selector mode from args). No lease lock.
- D10 (state relied on): `uncoveredRequiredGates` in `advance-phase.ts` gains `run.outcome?.kind !== 'failed'` in its coverage predicate (a failed run no longer satisfies close coverage); the predicate otherwise ignores the new fields. `runArtifactsCurrent` moves from `advance-phase.ts` to `residue-triage.ts` (exported, beside `buildCurrent`) for shared use by consume and close.
- D11 (last-step instruction): each `verification-gates.json` skill's SKILL.md gains one line telling the worker to run `bun .claude/hooks/scripts/run-verification-gates.ts --handoff <the dispatch handoff path>` as its last step, repeating until it reports the complete set (each invocation finishes at least one pending gate under its declared timeout).
- D12 (dead surface): `recordRunnerUnknown` has no caller under the new model — remove it and its `residue-gate-runner.test.ts` case (U4); `unknown:<skill>:runner:<phase>` clearing stays in `consumeGateRunSideEffects` for base-era records.

Open limitation preserved: route-bound gates keep no `advance-phase` close coverage (their blocking is the completion verdict plus `pending_verification_gates`/triage enforcement, as at base — the design leaves `uncoveredRequiredGates`' route skip in place).

## Read-first

- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult`, `runVerificationGates`, `failGate`, `recordSkippedUnknowns`, `recordRunnerUnknown`, `problemRecordContext`, `resolveDispatchRoute`, `gateBindingMatches`, arg binding.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `GateRun`, `gateRunKey`, `PendingInlineCompletion`, `DeferredProgression`, `SkillDispatch`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` (writes + retirement tail to split), `claimDispatch`, `replayCommand`, `openPendingInlineCompletion`.
- `.claude/hooks/infrastructure/residue-triage.ts` — `runCoversFinding`, `checkerProblemGate`, `findingUnitIds`, `buildCurrent`, `buildTriageProblems` unrun shape.
- `.claude/hooks/pretool/pretool-skill.ts` — `reconcilePendingInline`, `reconcileOneInline`.
- `.claude/hooks/posttool/posttool-skill.ts` — pending-inline construction.
- `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/scripts/effort-evidence-reconcile.ts` — selector, replay kinds, drains.
- `.claude/workflow/scripts/advance-phase.ts` — `uncoveredRequiredGates`, `runArtifactsCurrent`, `triageRefusals`.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — spawned-hook fixture pattern (TEMP_ROOT skills, marker pattern, fork transcripts).
- `.claude/hooks/tests/residue-gate-runner.test.ts`, `residue-verdicts.test.ts`, `verification-gates.test.ts` — consume-semantics updates.
- `learnings/LESSONS.md` — read; relevant: `bun test` needs the `./` prefix (2026-09-13); env-pinned fixtures need `process.chdir` or explicit roots, not ambient env (2026-10-10).

## Interfaces

```ts
// hook-state-core.ts
interface GateAttempt { session: string; window_key: string; opened_at: number }
interface GateRun { /* ...existing... */
  session?: string; window_key?: string; opened_at?: number;
  outcome?: { kind: 'passed' } | { kind: 'failed'; output: string } }
interface PendingInlineCompletion { /* ...existing... */ gate_attempt?: GateAttempt }
interface DeferredProgression { /* ...existing... */ session_id?: string }

// infrastructure/verification-gates.ts (new)
type GateApplicability = { ok: true; gates: Record<string, unknown>[]; dispatchRoute: { route: string } | null }
  | { ok: false; gateId: string; detail: string };
resolveGateApplicability(skill: SkillInfo, skillName: string, handoff: ParsedHandoff | null, phase: string): GateApplicability;
executeVerificationGates(input: { skillName: string; handoff: ParsedHandoff | null; phase: string;
  attempt: GateAttempt; origin?: SignalOriginContext }): { ran: string[]; error: string | null };

// hook-state-tracking.ts
recordGateRun(skill, gateId, phase, now?, artifacts?, build?, work?: GateRunWork & { outcome?: GateRun['outcome'] },
  attempt?: GateAttempt): void;
consumeGateRunSideEffects(attempt: GateAttempt, produced: string[]): { retired: string[] };

// skill-completion.ts
CompleteDispatchContext += { gateAttempt?: GateAttempt; gateRecovery?: 'reconcile' };
consumeVerificationGates(skill, skillName, handoff, phase, attempt, recordCtx, signalOrigin):
  { produced: string[]; failedGate: FindingGate | null; unrun: { gateId: string; detail: string }[] };
CompletionFailureCode += 'GATE_UNRUN';

// run-verification-gates.ts (new CLI)
bun .claude/hooks/scripts/run-verification-gates.ts --handoff <path>
bun .claude/hooks/scripts/run-verification-gates.ts --step <name> --session <s> --window <p> --opened_at <ms>
```

Reused, not rebuilt: `claimDispatch`, `resolveDispatchByWindowKey`, `replayCommand`, `problemRecordContext`, `resolveDispatchRoute`, `gateBindingMatches`, `runCoversFinding`, `buildCurrent`, `buildTriageProblems`, `setPendingVerificationGate`, `parseHandoffFile`, `readResidueFreshness`, the residue-gate-runner test fixture pattern.

## Waves

- W1 U1 — Core engine + consume. Owns `.claude/hooks/infrastructure/hook-state-core.ts`, `hook-state-tracking.ts`, `residue-triage.ts`, `hook-state.ts` (facade), `infrastructure/verification-gates.ts` (new), `posttool/skill-completion.ts`, `posttool/posttool-skill.ts` (pending construction), `workflow/scripts/advance-phase.ts`. Lands first: every other unit consumes its types and entry points.
- W2 U2 — Runner command. Owns `.claude/hooks/scripts/run-verification-gates.ts` (new). Depends on U1's executor/state interfaces.
- W2 U3 — Recovery callers. Owns `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/scripts/recheck-completion.ts`, `.claude/hooks/scripts/effort-evidence-reconcile.ts`, `.claude/hooks/tests/effort-evidence-reconcile.test.ts`. Depends on U1 (`gate_attempt`, `GATE_UNRUN`, executor); disjoint paths from U2.
- W2 U4 — Consume-semantics test updates. Owns `.claude/hooks/tests/residue-gate-runner.test.ts`, `residue-verdicts.test.ts`, `residue-disposition-branches.test.ts`, `residue-repair.test.ts`, `verification-gates.test.ts`, `subagent-stop-completion.test.ts` (effort-g gate-pass assertion → GATE_UNRUN blocked assert). Depends on U1's consume semantics; disjoint paths from U2/U3.
- W3 U5 — Skill docs. Owns the seven `verification-gates.json` SKILL.md files (arch-create-analytics-config, design-create-design-system, design-satellite-homepage, dev-build-astro, dev-build-emdash, dev-create-pitch, write-satellite-content): the last-step runner line per D11. Depends on U2's final CLI syntax.

Shared test resource: none beyond each file's own temp roots. Criterion tests land at plan time in `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`, owned by no unit.

## Criterion proof map

Proof command for every criterion: `akrogon run-check --name 'gate-runs-outside-hooks' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` (runner and `bun:test` toolkit exist at base; `./` prefix avoids the name-filter trap). The tests spawn the real hooks and the real runner script against TEMP_ROOT fixture skills carrying marker-writing gate scripts — the real boundary, the consumer-visible result. No live model call, no new proof machinery; no `merge_checks` or whole-suite additions the brief does not name.

Fixture: `test-gate-plain` (unpinned, completes at PostToolUse), `test-gate-pinned` (effort-pinned, defers to pending_inline), each with `verification-gates.json` blocking gates `gate-a`/`gate-b` → `scripts/gate-*.ts` writing `$GATE_MARK_DIR/<id>` and exiting 0 (`marker-fail.ts` exits 1 for failed-run cases; `gate-kill.ts` kills its runner parent exactly once via a `killed-once` flag file so a rerun records it passed). All spawned hooks/runner run with `env: {..., GATE_MARK_DIR: <test dir>}` since gate children inherit `process.env`. Admission must not see a DONE log at the declared `log_path` (log-collision blocks pretool): tests write the success log after `runPretool` and before the completing spawn.

Reds observed at planning (captured check run): 19 of 20 tests red — the green is `t4d-close`, a relied-on close-coverage invariant that is green before and after (the leaf changes what produces the unrun state, not the refusal).

### Criterion 1 — no hook path executes a gate script

- Test `t1`: matrix over PostToolUse (plain skill, log present), SubagentStop (forked pinned worker, verified transcript + handback receipt), TaskStop (task-id match), PostToolUseFailure, and inline reconcile at admission (seeded `pending_inline_completions` + transcript with closed interval, next Skill pretool). Each asserts `GATE_MARK_DIR` contains no marker and `gate_runs` has no attempt-bound record — and, where the completion is blocked, the notice/unknown problem names a recovery command.
- Observation: marker absence + `gate_runs` state. Product failure caught: a gate script re-executing inside the 8 s hook budget (#488). Size: minutes (spawns). Rerun trigger: `completeDispatch`, any hook caller, the executor.
- Condition checks: PostToolUse/SubagentStop/TaskStop/PostToolUseFailure/inline-admission each execute nothing; base violates each except PostToolUseFailure (skill-failure short-circuit, which never ran gates — the command-naming assert keeps it red too).
- Red at planning: marker files `gate-a`/`gate-b` exist and `gate_runs` holds records after PostToolUse/SubagentStop/TaskStop/inline paths.

### Criterion 2 — runner resolves record, executes missing, records, refuses

- Test `t2`: `run-verification-gates.ts --handoff` on a live unclaimed record → both markers written, `gate_runs` entries carry `session`/`window_key`/`opened_at`/`outcome.kind === 'passed'`/artifacts. `--handoff` on no record → exit 1 `refused`; on a `claimed_at` record → exit 1 naming `recheck-completion.ts`.
- Observation: exit codes, stderr, `gate_runs` shape, marker files. Failure caught: wrong-attempt stamping or unguarded execution. Size: minutes. Rerun trigger: runner script, executor, `recordGateRun`.
- Condition checks: identity stamped at execution start; refusal classes (missing, claimed) both hit.
- Red at planning: script absent → `bun` exits 1 `Cannot find module` (recorded, acceptable red: the test's assertions fail before anything else runs).

### Criterion 3 — killed mid-suite reruns only the missing

- Test `t3`: gates `gate-a` (marker) then `gate-kill` (one-shot `process.kill(process.ppid)`) then `gate-b`. First runner invocation dies → `gate-a` run recorded, `gate-b` absent. Second invocation → only `gate-kill`/`gate-b` execute (the kill flag makes `gate-kill` exit 0); `gate-a`'s marker content is untouched (sentinel check), final exit 0 with all three recorded.
- Observation: marker write counts across two invocations + `gate_runs` contents. Failure caught: a runner that re-executes finished gates or leaves the suite unresumable. Size: seconds. Rerun trigger: executor resume logic.
- Condition checks: per-gate record-before-next ordering is what makes the second run skip `gate-a`.
- Red at planning: runner missing → first invocation already refuses.

### Criterion 4 — consume judges attempt-bound result set, names recovery

- Test `t4`: (a) seeded attempt-bound failed run for `gate-a` → `GATE_FAILED` block, `pending_verification_gates` entry + checker problem, marker absent; (b) no runs → `GATE_UNRUN` block, `unknown:` problems for both gates, notice/detail names `recheck-completion.ts` for the claimed record; (c) stale artifact (hash seeded then file rewritten) → gate becomes unrun; (d) `triageRefusals` with an unrun set returns `required gate gate-a`, probed through a spawned `bun -e` anchored at the fixture root (skill paths are repo-relative; an in-process call resolves against the test cwd and finds nothing — green before and after as a relied-on invariant).
- Observation: completion outcome codes, pending/triage state, notice text, `triageRefusals` output. Failure caught: consuming runs without verdict derivation, silent pass on missing gates. Size: minutes. Rerun trigger: `consumeVerificationGates`, `gateRecoveryCommand`.
- Condition checks: missing, stale (artifact drift), and failed outcomes each land their branch; the named command matches record state (claimed → replayCommand).
- Red at planning: (a) marker written + runs stamped without identity fields → unbound assertions fail; (b) `GATE_FAILED` arrives anyway (base executes) but `session`-field assertions fail; (c) base passes with `failure_evidence` absent → blocked asserts fail.

### Criterion 5 — another attempt's run is not consumed

- Test `t5`: seed a `gate-a` run stamped `{session: other, opened_at: dispatch.opened_at - 1}` for the same skill/phase/handoff-path family → completion blocks `GATE_UNRUN` for `gate-a` (foreign run untouched in `gate_runs`); then run the runner for attempt B → completion passes and the foreign run remains.
- Observation: blocked code + `gate_runs` keys/identity fields. Failure caught: key or identity collision letting attempt B consume attempt A's evidence. Size: seconds. Rerun trigger: `gateRunKey`, `gateRunCurrent`.
- Condition checks: same `skill::gate::phase` work, different `session`/`opened_at` → no consumption.
- Red at planning: base `gate_runs` key has no attempt component; the seeded run is overwritten or consumed by phase match alone → `GATE_UNRUN` assert fails.

### Criterion 6 — retirement/clearing happens at consume

- Test `t6`: seed an attempt-1 `gate-a` finding (pending gate + checker problem), seed attempt-2 passed runs for both gates, run attempt-2's completion → pending entry gone, problem `retired_at` set; before the completion (runs recorded, consume not yet happened) pending + problem live. The completion also asserts marker absence — consume is read-only; at base the hook executes the gates itself (marker present) which is what proves the split.
- Observation: pending map, `retired_at`, `retired_signals`, unknown-problem presence before/after consume. Failure caught: the runner silently retiring (criterion's own violation) or consume failing to retire. Size: seconds. Rerun trigger: `consumeGateRunSideEffects`, `recordGateRun`.
- Condition checks: side effects bound to the consuming attempt's runs; `produced` exclusion (a finding created this consume is not retired).
- Red at planning: base `recordGateRun` retires at write and the completion executes the gate itself — the marker-absence and "before consume" asserts fail.

### Criterion 7 — recordless inline recovery consumes retained evidence or names a path

- Test `t7`: seeded `pending_inline_completions` entry carrying `gate_attempt` + retained ctx; (a) attempt-bound passed `gate_run` seeded → pretool reconcile completes recordlessly, entry gone, no marker; (b) no run → completion `GATE_UNRUN`, entry re-stored, `unknown` problem names `effort-evidence-reconcile.ts`; then `run-verification-gates.ts --step --session --window --opened_at` with the entry's retained triple stamps runs under it.
- Observation: pending-entry presence, unknown-problem detail text, `gate_runs` identity. Failure caught: an unrun recordless obligation whose named recovery cannot execute (dead-end notice). Size: seconds. Rerun trigger: `gate_attempt` capture, `reconcileOneInline`, runner selector mode.
- Condition checks: retained `opened_at`/`window_key` match is what makes (a) consumable; entry retention keeps (b) recoverable.
- Red at planning: base executes the gate inline (marker present) and consumes the entry — all three asserts red.

### Criterion 8 — recheck and effort-reconcile execute gates themselves, outside the lease lock

- Test `t8`: (a) a `GATE_UNRUN`-blocked claimed record → `recheck-completion.ts --step ...` executes `marker-a`/`marker-b` (markers appear), exits with the completer verdict (passed → `completed`); the markers land before consume, proving in-script execution. (b) seeded pending entry with `gate_attempt`, no runs → `effort-evidence-reconcile.ts` executes the missing gates under the retained identity (markers appear, `gate_runs` stamped `session/opened_at` of the entry) and drains the entry.
- Observation: marker files, script stdout, `gate_runs` identity, pending-entry drain. Failure caught: recovery commands that only consume (unrun forever) or re-execute inside the lease lock. Size: minutes. Rerun trigger: recheck script, reconcile script, executor.
- Condition checks: gates run outside the lock (asserted by markers landing during the script run — inside-lock execution is a code-review invariant noted here, not asserted).
- Red at planning: recheck completes through base `runVerificationGates` → markers land but `session`/`outcome` stamp asserts fail; reconcile path executes through base too → same stamp failure.

### Criterion 9 — direct-mode recordless completion and the retained selector

- Test `t9`: `posttool-skill` for a fixture skill with no pretool dispatch record → `unknown:` problems recorded for both gates with the retained selector detail, marker absent, no phase progression (`step_commits` unchanged); then `run-verification-gates.ts --step <skill> --session <s> --window <handoff> --opened_at <t>` executes and stamps runs under the selector triple.
- Observation: unknown problems' detail naming the runner command, `gate_runs` stamped with the selector. Failure caught: a recordless completion that cannot name an executable path or whose selector the runner refuses. Size: seconds. Rerun trigger: consume recordless branch, runner selector mode.
- Condition checks: `step` resolves to the skill name in direct mode (no phase).
- Red at planning: base records `GateRun`s it executed (marker present) and writes no `unknown:` problems.

## Deliberate-break evidence at planning

All planned reds are base-behavior violations (the base executes, stamps nothing attempt-bound, never produces `GATE_UNRUN`); the red outputs above come from the real test run. Implementation-phase deliberate breaks:

- B1: drop the `session`/`opened_at` match in `gateRunCurrent` → `t5` must go red (foreign run consumed). Revert.
- B2: move `consumeGateRunSideEffects` back into `recordGateRun` → `t6` before-consume assert goes red. Revert.
- B3: runner writes no per-gate record until suite end → `t3` mid-kill resume assert goes red. Revert.

## Implementation-phase verification

1. `akrogon run-check --name 'gate-runs-outside-hooks' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` → green.
2. Deliberate breaks B1–B3 above.
3. `akrogon run-check --name 'residue-verdicts' -- bun test --timeout=180000 ./.claude/hooks/tests/residue-verdicts.test.ts ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/residue-disposition-branches.test.ts ./.claude/hooks/tests/residue-repair.test.ts` → green (consume-side effects through `consumeGateRunSideEffects`).
4. `akrogon run-check --name 'gate-suites' -- bun test --timeout=300000 ./.claude/hooks/tests/verification-gates.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts` → green.
5. `bun run hooks:typecheck`; repo `checks.cheap` at implement end.

## Docs

- `.claude/hooks/AREA.md` — one line for the runner script beside the gate-execution description if the wording requires it (it names no scripts today; likely a comment-level note only — verify at implementation).
- The seven `verification-gates.json` SKILL.md files — the D11 last-step line each.
- `.claude/hooks/posttool/skill-completion.ts` header — order paragraph updated for consume-only gates (code-adjacent doc).
- No agent, guide or operator doc names gate execution internals (grep over `docs/`, `.claude/**/*.md` for `verification-gates`/`runVerificationGates` confirms only skill-owned docs).

## Environment

No credentials named by the design; `env: []`, `env_names: []`; `akrogon status gate-runs-outside-hooks` prints no `Missing:` lines.

## Implementation notes

- 2026-10-29: U4's owned set gains `.claude/hooks/tests/gate-declared-type-binding.test.ts`, `gate-route-binding.test.ts`, `gate-route-binding-live-list.test.ts` — all exercise hook-path gate execution, which D1 removes; U1's worker flagged the gap. Same adaptation rule as the other U4 files (refines D12-adjacent test coverage; no decision changed).

- 2026-10-29 check.repair F2: retain the bare direct completion selector on its unrun evidence and reuse it when consuming recovery runs, as brief C9 and the design direct-mode correction require.
- 2026-10-29 check.repair F3: revalidate the captured attempt atomically with each gate-result write, as design Correction 2 (Attempt identity) requires.
- 2026-10-29 check.repair F1: bind non-unit gate inputs to their inspected revisions, as the design Q3 build-binding correction and brief C4 require.
- 2026-10-29 check.repair F4: require a failed close-coverage run's own accepted-current checker finding, preserving brief C4's existing verdicts and the design's consume-only finding derivation and unresolved-checker close guard.
