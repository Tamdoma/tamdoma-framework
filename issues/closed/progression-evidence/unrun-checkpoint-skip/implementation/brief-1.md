# Unit T — transient skip target (unrun checkpoint SKIP)

Worktree: `/home/ivan/.akrogon/worktrees/framework/unrun-checkpoint-skip-u1`

## 1. Goal

`CHECKPOINT OVERRIDE: SKIP` with no live checkpoint gate resolves the current effective phase under the lock: when it is `checkpoint: true` with a phase entry time, a transient gate-shaped target is derived inside `resolveGateTransition` and the same checked skip transition runs (records `skipped`, advances once, arms the next manual gate). Nothing is persisted as awaiting approval. Approval is unchanged. Plan decisions D1–D6.

## 2. Acceptance criteria

- C1: unrun `checkpoint: true` phase → SKIP advances once, records `skipped` bound to the phase entry, arms the next phase's manual gate.
- C2: refused with a reason + zero state change when phase is `approval_required`, not checkpoint, has no `phase_entered_at`, or effective selection is invalid.
- C3: APPROVE with no gate advances nothing, arms nothing.
- Planned tests (already committed on the lane HEAD, red at base): `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts` — all 15 pass, you write/edit no test.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `resolveGateTransition`, `resolveCheckpointGate`, `withProgression`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpointOverride`, `deliverableRefusal`.
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`, `WorkspaceStateSnapshot`, `EffectivePhasesResult`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState`.
- `.claude/hooks/tests/checkpoint-skip.test.ts` — planned cases (read, never edit).
- This skill folder's `ponytail.md` (in your brief folder's skill dir — skip; the framework's own style rules apply: minimal diff, reuse existing helpers).

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`. No shared test resource beyond the already-committed `checkpoint-skip.test.ts`.

In `hook-state-checkpoint.ts`:

1. Add module-private `transientSkipTarget(phaseResolution: Extract<EffectivePhasesResult,{status:'resolved'}> | null, snapshot: WorkspaceStateSnapshot): CheckpointGateState | null` — returns null when resolution is null, `snapshot.currentPhaseIndex` is null, `phases[idx]` absent, or `phases[idx].checkpoint !== true`. Otherwise returns `{blueprint: resolution.blueprint, phase: phases[idx].name, phaseIndex: snapshot.currentPhaseIndex, skill: phases[idx].skill, scope: phases[idx].scope, status: 'awaiting_user', createdAt: Date.now(), resolvedAt: null, phase_entered_at: snapshot.phaseEnteredAt}`.
2. Add exported `unrunCheckpointSkipTarget(): CheckpointGateState | null` — read-only: `getStateMdPath()` exists? → `normalizeNewlines(fs.readFileSync)` → `parseWorkspaceStateSnapshot` → `parseEffectivePhases` → `transientSkipTarget(resolved ? resolution : null, snapshot)`.
3. In `resolveGateTransition` inside the `withProgression` callback:
   - `const persistedGate = state.checkpoint_gate;`
   - Early return only when `!persistedGate && outcome !== 'skipped'` → same resolved-null object as today.
   - Compute `phaseResolution` BEFORE gate handling; `invalid-selection` returns it verbatim (moved earlier, same code).
   - `const liveGate = persistedGate ?? transientSkipTarget(phaseResolution.status === 'resolved' ? phaseResolution : null, snapshot);`
   - The `unavailable` branch moves after `liveGate`: for `outcome === 'skipped' || !liveGate` → `invalid-gate` message `` `Checkpoint gate ${liveGate?.blueprint ?? 'unknown'}:${liveGate?.phaseIndex ?? snapshot.currentPhaseIndex ?? '?'}:${liveGate?.phase ?? snapshot.phase ?? 'none'} cannot skip: ${phaseResolution.reason}` ``; else `clearGate()` unchanged.
   - When `!liveGate` → `invalid-gate` message `` `Checkpoint ${phaseResolution.blueprint}:${snapshot.currentPhaseIndex ?? '?'}:${snapshot.phase ?? 'none'} cannot skip: the current effective phase is not a checkpoint phase` ``.
   - `clearGate` uses `persistedGate` (only callable on the approve path where persistedGate is non-null).
   - Everything downstream (`gatedPhase` match check, stopped/approval_required/entry refusals, `advanceFromChecked`, intake gates, outcome record, `armManualCheckpointGate`, step-commit tail) runs unchanged on `liveGate` — the transient gate is never written to `state.checkpoint_gate`.
4. In `resolveCheckpointGate`: `if (!gate && action !== 'approve' && action !== 'skip') return { status: 'resolved', gate: null, advancement: null };` — approve/skip fall through to the transition which re-reads under lock.

In `hook-state.ts`: re-export `unrunCheckpointSkipTarget` in the checkpoint block.

In `userprompt-controls.ts` `handleCheckpointOverride`:
- `gate?.status === 'approved'` → keep the "no live checkpoint gate to skip" refusal (narrowed from `!gate ||`).
- `gate?.status === 'stopped'` → keep stopped refusal.
- `const target = gate ?? controls.unrunCheckpointSkipTarget();` — when non-null run `deliverableRefusal(target, controls)`; emit fields `phase: target.phase, skill: target.skill`.
- `resolveCheckpointGate({action:'skip'})`; refusal rendering unchanged but emit fields `gate?.phase`/`gate?.skill` (gate may be null); success message keeps `resolution.advancement` shape, fallback `target?.phase ?? 'checkpoint'`; emit fields `target?.phase`/`target?.skill`.

Types: `unrunCheckpointSkipTarget` returns `CheckpointGateState | null`; `deliverableRefusal` accepts `{blueprint, phase, skill}` structurally.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — the planned tests are A's; a wrong or red planned test returns a mismatch, never a test fix.
- Do NOT persist the transient gate to `state.checkpoint_gate` or `checkpoint_outcomes` with a different key shape — persisted-as-awaiting-approval is the rejected design; the outcome record already binds `bp:idx:phase:enteredAt`.
- Do NOT change approval behavior — `approve` keeps `clearGate` on `unavailable` and resolved-null with no gate.
- Do NOT add fallbacks, new error types, or refusals beyond D2's list — `approval_required`, stale tuple and missing entry time reuse the existing shared checks.
- Do NOT touch docs — unit D owns them.
- Any conflict between this brief and live code returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Edit `hook-state-checkpoint.ts` per section 4 (≈60 lines new, reorder inside `resolveGateTransition`).
2. Re-export in `hook-state.ts`.
3. Edit `handleCheckpointOverride` in `userprompt-controls.ts`.
4. `bun run hooks:typecheck` — clean.
5. `bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts` — 15 pass.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `bun run hooks:typecheck`
- `akrogon run-check --name 'checkpoint-skip unit T' -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/checkpoint-skip.test.ts`
- Dependency install first if needed: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

## 8. Done-when, evidence and report

All 15 tests pass, typecheck clean, one commit on your detached HEAD carrying only the three owned files. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
