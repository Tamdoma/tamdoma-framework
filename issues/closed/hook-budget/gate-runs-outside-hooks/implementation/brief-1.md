# Unit 1 — Core engine + consume

## 1. Goal

Move verification-gate execution out of `completeDispatch`: the completer becomes a read-only consumer of attempt-bound `GateRun` records; execution lives in a new shared executor. Plan decisions D1, D2, D3, D4, D5, D6, D10, D12 and the U1 slice of D7 (`gate_attempt` capture at `openPendingInlineCompletion`, `session_id` on `DeferredProgression`, ctx fields). Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — read it; this brief restates the binding decisions for your scope.

## 2. Numbered acceptance criteria

1. `GateRun` carries optional `session`, `window_key`, `opened_at`, `outcome: {kind:'passed'} | {kind:'failed', output:string}`; `gateRunKey` gains `::${session}:${opened_at}` when the record is attempt-stamped. `GateAttempt = {session: string; window_key: string; opened_at: number}` exported from `hook-state-core.ts`.
2. `recordGateRun` writes run records only — unknown-problem clearing, the finding/problem retirement loop and the retired-signal append move to `consumeGateRunSideEffects(attempt, producedKeys): {retired: string[]}` in `hook-state-tracking.ts`, called from `completeDispatch`'s consume, preserving `runCoversFinding` same-work semantics and the `produced` exclusion.
3. `runVerificationGates` splits into `resolveGateApplicability` and `executeVerificationGates` in new `.claude/hooks/infrastructure/verification-gates.ts` (no `posttool` imports; `problemRecordContext`, `resolveDispatchRoute`, `gateBindingMatches`, arg-binding and `gateBuild`/`resolveRunBuild` helpers move with it). The executor records each gate's `GateRun` immediately after it finishes and skips gates already holding a `gateRunCurrent` record bound to `attempt`.
4. `consumeVerificationGates` in `skill-completion.ts` replaces the gate execution call: per applicable enabled blocking gate — applicability error → `failGate` as today; attempt-bound current failed run → derive the finding with the unchanged recipe and `setPendingVerificationGate` + checker problem (`entered_at`/`unit_ids` from the run's work scope); attempt-bound current passed/absent-outcome run → counted; missing or stale → `unrun` list + `unknown` problem `unknown:<skill>:<gateId>:<phase>` with `detail: 'unrun: <command>'` from `gateRecoveryCommand`. After the loop `consumeGateRunSideEffects` runs only when `attempt !== null`. `GATE_UNRUN` joins `CompletionFailureCode`.
5. `gateRecoveryCommand({dispatch, gateAttempt, gateRecovery})`: live `dispatch` → `replayCommand(dispatch)`; `gateRecovery === 'reconcile'` → `bun .claude/hooks/scripts/effort-evidence-reconcile.ts`; `gateAttempt` set → `bun .claude/hooks/scripts/run-verification-gates.ts --step <name> --session <s> --window <w> --opened_at <t>`; else literal `rerun skill <skillName>`. `recordSkippedUnknowns` appends `; unrun: <command>` to its `skipped:` detail.
6. `PendingInlineCompletion.gate_attempt` captured at `openPendingInlineCompletion` (from the live record, else `{session: deferSession, window_key: normalizeRepoRelative(argsPath), opened_at: Date.now()}`); `DeferredProgression.session_id` written by `putDeferredProgression` from the completing dispatch's `session_id`. `CompleteDispatchContext += {gateAttempt?: GateAttempt; gateRecovery?: 'reconcile'}`.
7. `uncoveredRequiredGates` in `advance-phase.ts` gains `run.outcome?.kind !== 'failed'`; `runArtifactsCurrent` moves to `residue-triage.ts` (exported) and `advance-phase`/`skill-completion` import it.
8. `recordRunnerUnknown` and its now-dead call sites are removed (`unknown:<skill>:runner:<phase>` clearing stays in `consumeGateRunSideEffects`).
9. `bun run hooks:typecheck` clean; the criterion test file `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — committed at base red — shows progress (the consume tests t1a–t1e, t4 family, t5, t6, t9b should go green with your diff; tests needing the runner script (t2, t3, t5b), `gate_attempt` reconcile handling (t7, t8b, t9), or U3 scripts (t8a) stay red and are NOT your job to green).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/gate-runs-outside-hooks/plan.md` — Decisions D1–D12 and Interfaces block (binding).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult`, `runVerificationGates` (the function you split), `failGate`, `recordSkippedUnknowns`, `recordRunnerUnknown`, `problemRecordContext`, `resolveDispatchRoute`, `gateBindingMatches`, `resolveGateArg`, `resolveRunBuild`/`gateBuild`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `GateRun`, `gateRunKey`, `PendingInlineCompletion`, `DeferredProgression`, `SkillDispatch`, `CompletionFailureCode`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` (writes + retirement tail you split out), `claimDispatch`, `replayCommand`, `openPendingInlineCompletion`, `putDeferredProgression`, `runCoversFinding` usage.
- `.claude/hooks/infrastructure/residue-triage.ts` — `checkerProblemGate`, `findingUnitIds`, `buildCurrent`, `buildTriageProblems` unrun problem shape.
- `.claude/hooks/posttool/posttool-skill.ts` — pending-inline construction (where `gate_attempt` is captured).
- `.claude/workflow/scripts/advance-phase.ts` — `uncoveredRequiredGates`, `runArtifactsCurrent`.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — the contract (do not edit).
- `ponytail.md` in the skill folder.
- One existing pattern to copy: `failGate` + `problemRecordContext` for how a finding/problem is written.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these):

- `.claude/hooks/infrastructure/hook-state-core.ts` — types per Interfaces.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordGateRun` slimmed (signature gains optional `work.outcome` + trailing `attempt`); `consumeGateRunSideEffects`; `gateRunKey` overload/fields.
- `.claude/hooks/infrastructure/residue-triage.ts` — `runArtifactsCurrent` moved here and exported.
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-exports if needed.
- `.claude/hooks/infrastructure/verification-gates.ts` (new) — `resolveGateApplicability`, `executeVerificationGates`, `gateRunCurrent`.
- `.claude/hooks/posttool/skill-completion.ts` — executor extraction (gate machinery moves out), `consumeVerificationGates`, `gateRecoveryCommand`, `GATE_UNRUN` wiring, ctx fields.
- `.claude/hooks/posttool/posttool-skill.ts` — `gate_attempt` capture at pending-inline construction.
- `.claude/workflow/scripts/advance-phase.ts` — `uncoveredRequiredGates` outcome check; `runArtifactsCurrent` import.

Interfaces (binding, from plan.md):

```ts
interface GateAttempt { session: string; window_key: string; opened_at: number }
interface GateRun { session?: string; window_key?: string; opened_at?: number;
  outcome?: { kind: 'passed' } | { kind: 'failed'; output: string } }
interface PendingInlineCompletion { gate_attempt?: GateAttempt }
interface DeferredProgression { session_id?: string }

type GateApplicability = { ok: true; gates: Record<string, unknown>[]; dispatchRoute: { route: string } | null }
  | { ok: false; gateId: string; detail: string };
resolveGateApplicability(skill: SkillInfo, skillName: string, handoff: ParsedHandoff | null, phase: string): GateApplicability;
executeVerificationGates(input: { skillName: string; handoff: ParsedHandoff | null; phase: string;
  attempt: GateAttempt; origin?: SignalOriginContext }): { ran: string[]; error: string | null };
recordGateRun(skill, gateId, phase, now?, artifacts?, build?, work?: GateRunWork & { outcome?: GateRun['outcome'] }, attempt?: GateAttempt): void;
consumeGateRunSideEffects(attempt: GateAttempt, produced: string[]): { retired: string[] };
CompleteDispatchContext += { gateAttempt?: GateAttempt; gateRecovery?: 'reconcile' };
consumeVerificationGates(skill, skillName, handoff, phase, attempt, recordCtx, signalOrigin):
  { produced: string[]; failedGate: FindingGate | null; unrun: { gateId: string; detail: string }[] };
```

File-level applicability errors return `{ok:false, gateId, detail}`; the executor's caller prints and exits 1 writing no run, consume derives the same `failGate` finding as today. Per-gate errors and nonzero script exits record `{kind:'failed', output}` runs; zero exit records `{kind:'passed'}`. `gateRunCurrent(run, attempt)` = field triple match + `runArtifactsCurrent(run.artifacts)` + `buildCurrent` when `run.build` set. The completing dispatch's attempt is `{session: record.session_id, window_key: record.window_key, opened_at: record.opened_at}`; recordless consumes use `ctx.gateAttempt` when present else `attempt === null` (unknowns still written, side effects skipped).

## 5. Do-not, reasons and exceptions

- Do NOT write or edit any test file. `gate-runs-outside-hooks.test.ts` is the committed contract; red tests you did not cause go into your report as expected-red, never fixed. Exception: none — a planned test you believe is wrong returns as a mismatch to A.
- Do NOT create `run-verification-gates.ts` (unit 2) or touch `pretool-skill.ts`, `recheck-completion.ts`, `effort-evidence-reconcile.ts` (unit 3) or the residue/verification test files (unit 4). Your interfaces must compile so those units can land on top.
- Do NOT change `SkillDispatch` shape beyond adding nothing (dispatch already carries session_id/window_key/opened_at — verify before assuming a gap; a gap is a mismatch).
- Do NOT weaken `uncoveredRequiredGates` or drop findings; semantics move, they don't shrink. Exception: a locked decision you believe is wrong is a mismatch, not an edit.
- Restated: scope, interfaces and test files are fixed; conflicts return as mismatches with evidence, never local fixes.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Read plan.md + the read-first files; trace `completeDispatchResult`'s gate call and `recordGateRun`'s retirement tail.
3. `hook-state-core.ts`: `GateAttempt`, `GateRun` fields, `PendingInlineCompletion.gate_attempt`, `DeferredProgression.session_id`, `CompletionFailureCode` `GATE_UNRUN`; `gateRunKey` attempt suffix.
4. `residue-triage.ts`: move `runArtifactsCurrent`; fix `advance-phase` import.
5. `hook-state-tracking.ts`: `recordGateRun` slim + `attempt`; `consumeGateRunSideEffects`; `putDeferredProgression` `session_id`.
6. `verification-gates.ts` new: move applicability + execution machinery; `resolveGateApplicability`, `executeVerificationGates` (per-gate record immediately, skip `gateRunCurrent`-bound), `gateRunCurrent`.
7. `skill-completion.ts`: `consumeVerificationGates`, `gateRecoveryCommand`, ctx fields, `GATE_UNRUN` wiring into `completeDispatchResult` (blocked outcome naming the recovery command; unrun `unknown` problems), remove `recordRunnerUnknown` and the inline executor.
8. `posttool-skill.ts`: `gate_attempt` capture.
9. `advance-phase.ts`: `uncoveredRequiredGates` outcome predicate.
10. `bun run hooks:typecheck` → clean. Run criterion file per section 7; report which tests turned green.

Advisory size: ~8 files, under 80 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first).
- `bun run hooks:typecheck` — must be clean.
- `akrogon run-check --name 'u1-gates' -- bun test --timeout=180000 ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — record green/red per test; do not edit the file.

## 8. Done-when, evidence and report

Acceptance criteria 1–9 hold; commits land on your worktree (one or few, message `feat(hooks): gate consume-only core + attempt-bound runs` or equivalent; no `Test-Change:` trailer needed unless you touch a test file, which you must not). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
