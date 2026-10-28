# Plan: unrun-checkpoint-skip

`CHECKPOINT OVERRIDE: SKIP` with no live gate resolves the current effective phase under the lock: a `checkpoint: true` phase with `phase_entered_at` gets a transient skip target built inside `resolveGateTransition`, and the same checked transition runs. No gate is persisted. Approval is unchanged.

## Read first

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `resolveGateTransition`, `resolveCheckpointGate`, `armManualCheckpointGateForPhase`, `advanceFromChecked`, `withProgression`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpointOverride`, `deliverableRefusal`, `handleCheckpoint`.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — sandbox harness, `skipCheckpoint`, existing refusal cases.
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `parseWorkspaceStateSnapshot`, `ParsedPhase.checkpoint`, `approval_required`, `EffectivePhasesResult`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState`.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` + `invoke-contract.md` — SKIP lines (criterion 5).

## Decisions

- **D1 — Transient target inside `resolveGateTransition` (design Q4, locked).** Reorder: compute `phaseResolution` first, then `liveGate = persistedGate ?? (outcome === 'skipped' ? transientSkipTarget(...) : null)`. When no gate survives, approve returns `{status:'resolved', gate:null, advancement:null}`; skip returns `invalid-gate` naming the phase. The transient gate is `CheckpointGateState`-shaped (`status: 'awaiting_user'`, `createdAt: Date.now()`, `resolvedAt: null`), bound to `snapshot.phaseEnteredAt`, and never written to `state.checkpoint_gate` — it is cleared and recorded as `skipped` like a live gate.
- **D2 — `transientSkipTarget(resolution|null, snapshot)` returns null (→ `invalid-gate` "the current effective phase is not a checkpoint phase") only when:** `resolution` is null/unavailable, `snapshot.currentPhaseIndex` is null, or `phases[idx]` is absent or `checkpoint !== true`. Every other refusal stays shared and untouched: `approval_required` (live `gatedPhase` check), stale tuple (`gatedPhase.name !== snapshot.phase` → "does not match" refusal), missing `phase_entered_at` (`advanceFromChecked` `missing-entry-time` after `null === null` passes the entry check). The transient gate binds `phase_entered_at: snapshot.phaseEnteredAt`, `status: 'awaiting_user'`, `resolvedAt: null`.
- **D3 — `invalid-selection` propagates before any gate handling** (refuses both shapes). `unavailable` refuses skip (`invalid-gate` "cannot skip") naming live gate or snapshot identity; approve keeps the legacy `clearGate` (liveGate is `persistedGate` there, provably non-null).
- **D4 — `resolveCheckpointGate` early return narrowed:** `if (!gate && action !== 'approve' && action !== 'skip')` → resolved-null. The approve/skip actions pass through to the transition, which re-reads `state.checkpoint_gate` under the lock.
- **D5 — `handleCheckpointOverride` (design's "Open for the plan" answered):** the prompt handler keeps `deliverableRefusal` before the transition, so it needs the target read-only. Both sides use one rule: `transientSkipTarget` is a pure helper; an exported `unrunCheckpointSkipTarget()` runs it over `readEffectivePhaseSnapshot()` (read-only, no lock); the transition runs the same function over its locked snapshot. The locked re-derivation is authoritative — a stale pre-check read can only pass a deliverable refusal the transition will still honor, never widen. `handleCheckpointOverride`: keep `gate?.status === 'approved'` refusal (a resolved-but-present gate is not "no gate"; refusal wording stays "no live checkpoint gate to skip"), keep stopped refusal, run `deliverableRefusal` on `gate ?? controls.unrunCheckpointSkipTarget()` (null → skip the check and let the transition refuse), then `resolveCheckpointGate({action:'skip'})` and render the refusal from `resolution`.
- **D6 — Reply fields under null gate:** the success branch derives `from`/`to` from `resolution.advancement`; emit fields use `target?.phase`/`target?.skill` (the gate or the read-only transient target); refusals keep `gate?.`-guarded emit fields.
- **D7 — Docs (criterion 5):** `interaction-checkpoints.md` line 288 bullet and `invoke-contract.md` line 115 table row gain "…also applies when the checkpoint skill never ran (no gate armed)". One sentence each; no other doc touched.
- **D8 — No `env` needed:** `env_names: []`, `akrogon status` `Missing:` empty — no credential checks apply.
- **D9 — Test-commit trailer:** the synthesis test commit edits the existing `checkpoint-skip.test.ts`; commit carries `Test-Change:` trailer describing the additions and the deletion of the outdated no-gate-refusal expectation.
- **D10 — Conflict note for review (design wins):** criterion 2 lists "invalid selection" as a refusal with no state change; implemented as the `invalid-selection` branch propagating before gate derivation — a stronger guarantee (no transient work at all) than the locked design's "same checked skip transition," noted for B.

## Interfaces used (existing, no new machinery)

- `parseEffectivePhases(snapshot)`, `readEffectivePhaseSnapshot()` — phase-actor.
- `advanceFromChecked`, `armManualCheckpointGate`, `withProgression`, `withLeaseLock` — checkpoint module.
- `CheckpointGateState` — hook-state-core (transient shape).
- `openDeliverableProblems`/`latestCompletedPhaseDispatch` via `deliverableRefusal` — with no completed dispatch it reads only recorded problems (unchanged).
- New export `unrunCheckpointSkipTarget(): {blueprint, phase, phaseIndex, skill, scope} | null` through `./hook-state` facade (module-internal `transientSkipTarget`).

## Waves

Serial-solo candidate — wave contents:

### Wave 1 — Unit T (product code)

Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`.
Changes: D1–D6. Shared test resource: `checkpoint-skip.test.ts` (committed ahead).

### Wave 1 — Unit D (docs)

Owns: `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/invoke-contract.md`.
Change: D7. No shared path or test resource with T → same wave.

## Doc checklist

- Agent docs: none.
- Human docs: `interaction-checkpoints.md`, `invoke-contract.md` — one SKIP sentence each.

## Condition trace (done-criteria → decision → case)

- C1 "advance once / record skipped / arm next manual gate": transient gate (D1) feeds `advanceFromChecked` + `armManualCheckpointGate` + outcome record — existing code paths. Deliberate-break cases: (a) recording `approved` → `outcome` assertion fails; (b) double advance → caught by `advanceFromChecked` single-rewrite + C1's index/entry assertions.
- C2 "approval_required": D2 refusal — red case `t2` (seo `backlink-review`, checkpoint+approval_required, no gate).
- C2 "not a checkpoint": D2 refusal — red case `t3` (`free`, index 2).
- C2 "no phase entry time": `missingEntryTimeStop` (D2) — red case `t4` (`phase_entered_at` omitted). No violation patch needed: the stop exists and cannot be bypassed by the new code since derivation runs before it and the transient gate still flows through `advanceFromChecked`. Traced.
- C2 "invalid selection": `parseEffectivePhases` returns `invalid-selection` before any gate derivation — the new code cannot produce a gate on this branch. Traced; case `t5` selects an unoffered extension id on the test blueprint.
- C2 "stale tuple" (index/name mismatch): D2 refusal — red case `t6` (phase `worker_gate` with index 1).
- C3 "APPROVE with no gate": `handleCheckpoint` requires an actionable gate; falls through with no mutation. Case `t7`: state.md byte-identical, `checkpoint_outcomes` empty, no gate armed.
- C4: existing tests `stopped` and `armed under a previous phase entry` (lines ~533, ~557) — kept verbatim.
- C5: docs.

## Criterion proofs

| Crit | Proof command (via `akrogon run-check --name <label> --`) | Observation | Size | Rerun trigger |
|------|-----|--------------|------|----------------|
| 1 | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'unrun checkpoint'` | state.md phase/index advanced once; `checkpoint_outcomes` `skipped` bound to entry; next manual gate armed | minutes | any change to the four owned files |
| 2 | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'refus'` | reply refuses with a reason; state.md byte-identical; no outcome | minutes | same |
| 3 | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'no live gate'` | APPROVE prints nothing, writes nothing | minutes | same |
| 4 | `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts -t 'stopped\|previous phase entry'` | stopped/stale-entry gates survive, state unchanged | minutes | same |
| 5 | `grep -n 'never ran' .claude/workflow/orchestrator/interaction-checkpoints.md .claude/workflow/orchestrator/invoke-contract.md` | doc lines present | seconds | doc edit |

Proof machinery: all commands exist at base (`bun test` + `grep`). No new machinery.

New tests in `.claude/hooks/tests/checkpoint-skip.test.ts`:

- `t1` 'SKIP on an unrun checkpoint phase advances once, records skipped, and arms the next manual gate' (C1).
- `t2` 'SKIP on an unrun approval_required phase refuses' (C2a).
- `t3` 'SKIP on a non-checkpoint phase refuses unchanged' (C2b).
- `t4` 'SKIP on an unrun checkpoint with no phase entry time refuses unchanged' (C2c).
- `t5` 'SKIP refuses unchanged when the effective phase selection is invalid' (C2d).
- `t6` 'SKIP on an unrun phase whose saved tuple does not match the effective phase refuses' (C2e).
- `t7` 'APPROVE with no live gate advances nothing and arms nothing' (C3).

`blueprintState` gains an optional `extras` arg: `{ omitEnteredAt?: boolean; selectedExtensionIds?: string[] }`.

Deleted expectation: the test 'SKIP with no live gate refuses with a reason and changes nothing' (line ~497) expects refusal for the exact setup criterion 1 now requires to advance — outdated by design's standing-design note; deleted with reason.

## Deliberate-break plan and recorded evidence

- `b1` (non-checkpoint derivation, violates D2/C2): temp patch removed the `checkpoint !== true` guard in `transientSkipTarget` → `SKIP on a non-checkpoint phase refuses unchanged` went red (state advanced `free` → `completed`). Log: `implementation/check-b1%20non-checkpoint%20derivation%20break-1793134649659-1644991.log`. Reverted.
- `b2` (approval_required, violates C2): temp patch made the `gatedPhase.approval_required` refusal live-gate-only → `SKIP on an unrun approval_required phase refuses unchanged` went red (`Checkpoint skipped for "backlink-review" — advanced to "backlink-promote"`). Log: `implementation/check-b2%20approval_required%20transient%20break-1793134661574-1648795.log`. Reverted.
- `t4`, `t5`, `t6` (missing entry time, invalid selection, stale tuple): refused by existing machinery (`missingEntryTimeStop`, `invalid-selection` early return, shared tuple match check) that the transient gate cannot bypass — traced; baseline red not producible for unchanged behavior.
- C1 case red at baseline for missing behavior: `Expected to contain: "worker_gate" / Received: "CHECKPOINT OVERRIDE: SKIP refused: no live checkpoint gate to skip."` — log `implementation/check-baseline%20red%20unrun%20checkpoint-1793134668880-1650872.log` (also shows t2's approve-or-stop assertion red at baseline).
- C3 case green at baseline: the observed behavior (APPROVE with no gate advances nothing, arms nothing) is the criterion itself, unchanged by this leaf.
- Green check: `check checkpoint-skip full file: 0` → `implementation/check-checkpoint-skip%20full%20file-1793134673834-1651633.log` (15 pass).
- Regression: `check adjacent checkpoint suites: 0` → `implementation/check-adjacent%20checkpoint%20suites-1793134699826-1652513.log` (resolve-gate, manual-phase-close, phase-advance-replays, userprompt-deliverable-gate, manual-gate-entry, hook-state: 124 pass).
