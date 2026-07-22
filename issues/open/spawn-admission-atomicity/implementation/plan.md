# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Land the approved two-workstream repair — a discriminated implicit-gate selector plus block-time pointer re-arm (confirmability), and two-phase provisional-then-finalized spawn admission (atomicity) — inside the existing hook infrastructure.
- Execution outcome sought: One typed `PROCEED` always reaches the gate the spawn rule is blocking on; a spawn denied after PreToolUse admission retries at any later time without `.hook-state.json` surgery and without a second `PROCEED`; a handoff whose spawn demonstrably ran still hard-gates on re-dispatch.
- Why this implementation matters now: Both failure modes reproduced live, twice, in one dispatch; each recovery required hand-editing hook state.
- Constraints and exclusions: No time-based expiry anywhere (operator override — provisional records persist until superseded or finalized). No new PROCEED prompt in any flow. The typed-PROCEED mechanism, hard-gate tier, and utility allowlist stay. No declared-output-window second finalization channel. Harness auto-mode classifier untouched.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Operator approval of this synthesis (`I-synth` → `I-ready`).

## Implementation Scope

- `.claude/hooks/infrastructure/hook-state-core.ts` — provisional record type and map, normalization mirror, strict-owned preserve-merge extension.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — implicit-gate selector, pointer re-arm, admission writers retargeted to provisional state, reclaim/finalize helpers.
- `.claude/hooks/infrastructure/hook-state.ts` — facade re-export updates only.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — three-state admission input, classifier front-loading, run-level reclaim, block-time re-arm.
- `.claude/hooks/userprompt/userprompt-controls.ts` — ambiguity branch in `handleAcceptedProceed`.
- `.claude/hooks/posttool/posttool-task.ts` — PostToolUse finalization before the empty-output exit.
- `.claude/docs/reference-index.md`, `.claude/workflow/orchestrator/invoke-contract.md` — contract text updated in the same change.
- `.claude/hooks/tests/test-spawn-gate-rule.ts`, `.claude/hooks/tests/test-spawn-authorization-controls.ts` — extended, not paralleled.

## Non-Goals

- No change to hard-gate tier model, typed-PROCEED requirement, or utility allowlist semantics.
- No expiry, cleanup, sweeper, or pruning logic of any kind; `admittedAt` is provenance and test observability only.
- No class, repository abstraction, timer service, or migration of legacy `authorized_handoffs` records.
- No change to the near-miss PROCEED hint path (`handleProceed`'s broad `getDefaultPendingIntentGate()` presence check gates only a hint message).
- No park/resume shape work (`resume-dispatch-semantics`) and no cadence policy change (`reduce-proceed-cadence`).

## Deliverables

- `ProvisionalSpawnAdmissionRecord` type and `provisional_spawn_admissions` map as strict-owned hook state.
- Discriminated implicit-gate selector with pointer repair, `ambiguous_pending_gates` failure reason, and `rearmPendingSpawnGate` mutation.
- Atomic admission writers with discriminated `admitted | reclaimed | duplicate` outcomes; `recordProvisionalSpawnAdmission` (renamed from `recordAuthorizedHandoff`).
- Three-state classifier input with front-loaded admission-state branches and a `provisional-reclaim` tier; run-level reclaim emitting `spawn-reclaimed`.
- `finalizeProvisionalSpawnAdmission` wired into `posttool-task.ts` ahead of the empty-output exit, with the `spawn-finalization-missing-provisional` diagnostic.
- Updated `reference-index.md` rows and `invoke-contract.md` spawn steps.
- Regression coverage for every item in the Regression Checklist.

## Risks

1. **Strict-migration failure mode change.** Moving the admission writers onto `mutateHookStateStrict` makes lock-acquisition failure throw instead of degrade — the correct fail-closed posture for an admission ledger, but every PreToolUse caller must surface it as a block, not a crash-open. Verify `hooks:verify` exercises lock contention.
2. **Preserve-merge silent no-op.** Once `provisional_spawn_admissions` is preserve-merged in `writeHookState`, an accidental legacy-path write to the map is silently discarded. Intended protection; mitigated by an ownership doc comment on the `HookStateData` key and the clobber regression test.
3. **Reclaim pre-empts checkpoint re-evaluation.** A provisional retry rides the original authority without re-consulting phase/checkpoint state — the widest behavioral consequence of the no-TTL override. Accepted by the approved plan; recorded in Rollout Notes.
4. **Classifier reason changes for admitted IDs.** Front-loading admission state means a finalized duplicate on a checkpoint phase now classifies as `duplicate-handoff-id` rather than `checkpoint`. Runtime blocking behavior is unchanged (run already pre-empted with the duplicate block); only log/test reasons shift. Fixtures asserting reason strings need deliberate updates.
5. **Double-consume race closed in-lock.** A pre-read `none` can go stale before the strict lock is acquired; each admission mutation must re-check both maps inside the lock before consuming gate/override capacity, else a concurrent same-ID retry consumes twice.
6. **PostToolUse handoff re-parse can miss.** A prompt-extraction or handoff-file miss leaves the row provisional forever (no TTL); the next same-ID dispatch reclaims and the following PostToolUse finalizes. Permanent residue is bounded to abandoned handoffs — accepted.
7. **Tier-union and rename ripple.** `provisional-reclaim` breaks exhaustive tier switches (typecheck finds them); the `recordProvisionalSpawnAdmission` rename touches the facade export and four fixture call sites in `test-spawn-gate-rule.ts`, which must compose provisional insert + finalize to seed finalized rows.

## Ordered Execution Structure

**Step 1 — state core (`hook-state-core.ts`).**
- Add `ProvisionalSpawnAdmissionRecord` (`source`; optional `parentHandoffId`, `sessionId`; `admittedAt: number`) and `provisional_spawn_admissions?: Record<string, ProvisionalSpawnAdmissionRecord>` on `HookStateData`, with an ownership doc comment naming the strict-owned convention.
- Add `normalizeProvisionalSpawnAdmissions` mirroring `normalizeAuthorizedHandoffs` (null-prototype copy, records carried unchanged); call from `normalizeHookState`.
- Rename `preserveDeclaredOutputWindows` → `preserveStrictOwnedState` and carry `provisional_spawn_admissions` from the lock-time disk state exactly as `active_declared_output_windows` is carried, so legacy `writeHookState` callers can never clobber the map.

**Step 2 — gates module (`hook-state-gates.ts`).**
- Private `selectImplicitIntentGate(state)`: valid `pending_spawn_gate_id` target → sole unconsumed alias-less gate (fallback) → `none` / `ambiguous`. `confirmIntentGate`'s implicit branch uses it; a fallback hit sets `state.pending_spawn_gate_id = gate.id` in the same confirmation write; `ambiguous` returns `{ ok: false, reason: 'ambiguous_pending_gates' }`. Explicit-ID and alias branches untouched.
- Exported `rearmPendingSpawnGate(gateId)`: verifies the gate exists, is alias-less and unconsumed, then sets the pointer.
- Admission writers: rename `recordAuthorizedHandoff` → `recordProvisionalSpawnAdmission`; it and `consumeIntentGateAndAuthorize` / `consumeSpawnOverrideAndAuthorize` run their full read-modify-write inside `mutateHookStateStrict`. Inside the lock, before consuming any gate or override: finalized-map hit → `duplicate` (no consumption); provisional-map hit → `reclaimed` (refresh `admittedAt`, no consumption); true absence → consume authority and insert the provisional row, `admitted`. `consumeConfirmedGate` remains the sole consume-accounting operation, called within the same mutation; batch `consumeCount`/`consumeLimit` behavior unchanged.
- Reads and transitions: `getAuthorizedHandoff` stays finalized-only; add `getProvisionalSpawnAdmission(handoffId)`, `reclaimProvisionalSpawnAdmission(handoffId)` (strict refresh-and-return, null when absent), and `finalizeProvisionalSpawnAdmission(handoffId)` (strict move of the provisional row into `authorized_handoffs`, provenance carried, `authorizedAt` = original `admittedAt`; outcome `finalized` or `missing-provisional` — an existing finalized row without a provisional is still `missing-provisional`, never a silent success, and no ledger is ever written without a matching provisional).
- Update `hook-state.ts` facade re-exports for the renamed and new symbols.

**Step 3 — spawn rule (`spawn-gate.ts`).**
- `SpawnAuthorizationInput.currentHandoffAuthorized: boolean` → `currentHandoffAdmission: 'none' | 'provisional' | 'finalized'`; `resolveRuntimeAuthorization` computes it from `getAuthorizedHandoff` then `getProvisionalSpawnAdmission`; `deltaParentAuthorized` keeps calling `getAuthorizedHandoff` only (finalized-only parent trust).
- `classifySpawnAuthorization` front-loads admission state ahead of the phase-target branches: `finalized` → `{ tier: 'hard-gate', reason: 'duplicate-handoff-id' }`; `provisional` → `{ tier: 'provisional-reclaim', reason: 'stranded-admission' }` (new non-hard-gate tier); only `none` proceeds to checkpoint/resolved/unresolved classification. This aligns the pure contract with existing run-level precedence, which already pre-empts lanes with the duplicate block.
- `run` executes the classifier result: `finalized` → `blockDuplicateHandoff` unchanged; `provisional-reclaim` → `reclaimProvisionalSpawnAdmission(handoff.id)` + `pushNotice('spawn-reclaimed', …)` carrying `handoffId`, original `source`, original `admittedAt`, then allow without consuming any gate, grant, or override.
- Admission lanes call the renamed provisional writer and branch on its discriminated outcome (`duplicate` → duplicate block; `reclaimed` → `spawn-reclaimed` notice; `admitted` → existing `spawn-authorized` notice).
- `blockPendingGate` calls `rearmPendingSpawnGate(pendingGate.id)` before `pushBlock` when the gate is alias-less, making "Type PROCEED to continue" honest.

**Step 4 — PROCEED surface (`userprompt-controls.ts`).**
- `handleAcceptedProceed` grows one branch: `reason === 'ambiguous_pending_gates'` emits a distinct WARN (`proceed-ambiguous-gates`) telling the operator multiple alias-less confirmations are pending and a spawn re-attempt will re-arm the pointer; never downgraded to `proceed-no-gate`.

**Step 5 — PostToolUse finalization (`posttool-task.ts`).**
- In `main`, immediately after `closeDetectedDeclaredOutputWindow(taskPrompt(toolInput))` and before the empty-output `drainAndExitAllow()`: reuse the handoff path that call returns (prompt-derived — the window is not a second identity source), parse with the already-imported `parseHandoffFile`, call `finalizeProvisionalSpawnAdmission(handoff.id)`.
- `missing-provisional` (including finalized-already-present) → structured WARN `spawn-finalization-missing-provisional` with `handoffId` and `handoffPath`; unparseable/missing handoff file or strict persistence failure → observational diagnostic through the file's existing fail-open boundary. Finalization failures never block the drain path and never produce success-shaped state.

**Step 6 — contract docs.**
- `reference-index.md` rows for `hook-state-core.ts`, `hook-state-gates.ts`, `spawn-gate.ts`, `posttool-task.ts` reworded to provisional-then-finalized admission; `invoke-contract.md` `Step 4: Spawn Authority Classification` and `Step 6: Spawn` updated in the same change; spot-check rows against resulting symbols.

**Step 7 — tests and verification.**
- Extend `test-spawn-gate-rule.ts` and `test-spawn-authorization-controls.ts` per the Regression Checklist; migrate the four `recordAuthorizedHandoff` fixture sites to provisional-insert-plus-finalize composition; run focused spawn suites, then `bun run hooks:typecheck` and `bun run hooks:verify`.

## Review Addendum

None yet; populated by check-issue.

## Regression Checklist

- Workstream A — confirmability
  - [ ] Orphaned-pointer confirmation (gate present, pointer absent) and dangling-pointer confirmation (pointer names a consumed/missing gate) both confirm via fallback with pointer repair.
  - [ ] Block-time re-arm: a blocked alias-less spawn restores `pending_spawn_gate_id`.
  - [ ] Multiple alias-less gates → `ambiguous_pending_gates` → `proceed-ambiguous-gates`; batch `B<n>` aliases unaffected and never confirmable by bare `PROCEED`.
  - [ ] `proceed-no-gate` reachable only with zero alias-less pending gates.
- Workstream B — two-phase admission
  - [ ] Every admission lane (continuation, delta, session-grant, utility, override, confirmed-gate) writes provisional, not finalized.
  - [ ] Authority consumption and provisional insertion persist in one strict mutation; in-lock dual-map check precedes consumption (no double gate consume on concurrent same-ID retry).
  - [ ] Partial batch gates keep `consumeCount`/`consumeLimit` accounting; provisionalizing never deletes a multi-consume gate early.
  - [ ] Denied-after-admission retry succeeds at any later delay without a second PROCEED, emits `spawn-reclaimed`, and consumes no new authority (stale `admittedAt` fixture — no expiry behavior).
  - [ ] Finalized replay rejection: executed handoff re-dispatch blocks as `duplicate-handoff-id`.
  - [ ] Classifier front-load: finalized/provisional discrimination precedes checkpoint/resolved/unresolved branches; reason-string fixtures updated deliberately.
  - [ ] Delta trust: finalized parent authorizes; provisional-only parent does not.
  - [ ] PostToolUse finalization for ordinary, empty, HALT, and failure-text outputs: exactly one finalized row, zero provisional rows after observed completion; `authorizedAt` equals the original `admittedAt`.
  - [ ] `spawn-finalization-missing-provisional` emitted (ledgers unchanged) when no provisional matches, including when a finalized row already exists.
  - [ ] Strict-write clobber regression: a legacy `readHookState`/`writeHookState` round-trip cannot erase or resurrect a provisional row.
- Verification
  - [ ] `bun run hooks:typecheck` passes (tier-union exhaustiveness surfaced and resolved).
  - [ ] `bun run hooks:verify` passes, including lock-contention behavior of the strict writers.

## Rollout Notes

- Reclaim pre-empts checkpoint re-evaluation: a provisional retry rides the original PROCEED even if phase/checkpoint state changed between denial and retry. This is the widest consequence of the operator's no-TTL override and is accepted.
- Classifier reasons shift for already-admitted IDs (`duplicate-handoff-id`/`stranded-admission` now reported ahead of `checkpoint`); runtime blocking behavior is unchanged.
- Abandoned provisional rows persist in hook state indefinitely (no expiry); bounded to abandoned handoffs, reclaimed or finalized on any later same-ID activity.
- Admission writers now fail closed on lock acquisition (throw → block), matching the declared-output-window posture.

## Done Means

A hard-gated spawn confirmed by one typed `PROCEED` is admitted exactly once, survives any post-hook denial with a working retry at any later time, never requires hand-editing `.hook-state.json`, and a spawn that demonstrably ran still hard-gates on replay.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; hook/spawn/test rows consulted; scheduled for update in Step 6.
- `.claude/hooks/infrastructure/hook-state-core.ts` - `HookStateData`, `normalizeAuthorizedHandoffs`, `preserveDeclaredOutputWindows`/`writeHookState` single-key preserve-merge, `mutateHookStateStrict` lock contract.
- `.claude/hooks/infrastructure/hook-state-gates.ts` - `confirmIntentGate` implicit branch, admission writers, `consumeConfirmedGate`, `getAuthorizedHandoff`.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - `classifySpawnAuthorization` branch order, `resolveRuntimeAuthorization`, `run` duplicate pre-emption, `blockPendingGate`, admission lanes.
- `.claude/hooks/userprompt/userprompt-controls.ts` - `handleAcceptedProceed` / `handleProceed` PROCEED branches.
- `.claude/hooks/posttool/posttool-task.ts` - `main` ordering (`closeDetectedDeclaredOutputWindow` before the empty-output drain), `parseHandoffFile` import.
- `.claude/hooks/infrastructure/hook-state.ts` - facade export list carrying `recordAuthorizedHandoff` (rename site).
- `.claude/hooks/tests/test-spawn-gate-rule.ts` - four `recordAuthorizedHandoff` fixture call sites to migrate.
- `issues/.scripts/lifecycle.ts` - phase derivation and transitions.

## Doc/Code Tensions

- Live-code internal tension confirmed this pass: `classifySpawnAuthorization` orders phase-target branches ahead of the `currentHandoffAuthorized` branch, while `run` pre-empts all lanes with the duplicate block — the pure classifier and runtime precedence already disagree for admitted IDs. Step 3's front-loading resolves it rather than extending it.
- `reference-index.md` and `invoke-contract.md` accurately describe the current immediate-ledger admission; they diverge when this lands unless Step 6 ships in the same change.
- Inherited from planning, still standing: `hook-state.ts:7` documents the state file at a root path while the live file is workspace-scoped; `spawn-gate.ts` block messaging promises "Type PROCEED to continue" which the current implicit path cannot honor with a lost pointer (repaired by Steps 2–3).

## Addendum Log

- 2026-07-22: Scaffold created at import.
- 2026-07-22: Implementation synthesis — merged both consultant positions and rebuttals: strict-owned provisional map with preserve-merge protection (Claude, conceded by Codex); classifier front-loading of admission state (Codex, grounded against the live branch order); `recordProvisionalSpawnAdmission` rename (Codex, contained at eight references); in-lock dual-map check before authority consumption (Codex); `missing-provisional` covers finalized-already-present — no silent success (Codex); finalization identity from the window-close prompt extraction (Claude, endorsed by Codex); `spawn-reclaimed` visibility (Claude). No open forks.
