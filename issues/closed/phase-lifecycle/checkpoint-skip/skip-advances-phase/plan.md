# Plan: skip-advances-phase

`CHECKPOINT OVERRIDE: SKIP` advances a live checkpoint gate once through approval's checked transition, records a durable `skipped` outcome, and refuses everything approval would refuse plus `approval_required` phases. Forward fix only (design 2a); no old-run recovery.

## Decisions

- **D1** — One checked-resolution core, two outcomes. Extract the withProgression callback inside `approveCheckpoint` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts` ~257–385) into a shared core parameterized by outcome (`'approved' | 'skipped'`). Both outcomes run the same checks in the same order inside the single lock: live-gate exists → `parseEffectivePhases` → blueprint/phase/index/entry match → `advanceFromChecked` → photo/video intake gates → delete leaving-phase records → set `gate.status = outcome`, `resolvedAt` → clear `checkpoint_gate` → `armManualCheckpointGate` for the entered phase → record outcome → deferred state.md write. Refusals happen before any mutation, so state stays unchanged.
- **D2** — Durable outcome record in hook-state. Add `CheckpointOutcome { blueprint, phase, phaseIndex, outcome: 'approved' | 'skipped', origin: 'user-command', resolvedAt: number }` to `hook-state-core.ts`, stored under `state.checkpoint_outcomes` keyed `<blueprint>:<phaseIndex>:<phase>:<phase_entered_at>`. Written inside the progression callback so it survives `checkpoint_gate` removal and is bound to blueprint, phase, and phase entry. Approvals write `approved` too, so "no record shows that phase as approved" is provable.
- **D3** — SKIP routes through `resolveCheckpointGate({action: 'skip'})`. The action branches to `skipCheckpoint()` (the shared core with outcome `skipped`), which adds two refusal checks approval does not have: gate `status === 'stopped'` and `gatedPhase.approval_required === true`, each refused as `invalid-gate` with a reason naming approve or stop. `review`/`changes`/`stop` keep the existing status-update path; `setCheckpointOverride` is deleted.
- **D4** — `approval_required` is a parsed, schema'd phase field. Add `approval_required?: boolean` to `ParsedPhase`, normalize via `phase.approval_required === true` in `normalizePhase` (covers baseline and extension-inserted phases). Add the field to `phases.item_fields` in `blueprint.schema.yaml` and `extension.schema.yaml`. Mark `backlink-review` in `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
- **D5** — Unknown phase keys fail validation. In `validate-yaml-frontmatter.ts` `item_fields` handling, apply only when the array field is named `phases`: any item key outside `item_fields` names pushes an error. A misspelled `approval_required` then blocks at write time instead of being silently dropped by `normalizePhase`.
- **D6** — Override flag removed. Delete `hasValidOverride` from `checkpoint-gate.ts` (~69–71) and `override`/`overrideAt` from `CheckpointGateState`; delete `setCheckpointOverride` and its facade export; drop `override: null` at the three gate literals (`setCheckpointGate`, `armManualCheckpointGateForPhase`, `posttool-core.ts` ~417). Replay protection is that SKIP resolves only the live gate inside the locked transition and leaves no flag; a second SKIP acts on the newly armed gate as a new command (narrows the leaf-review replay rule).
- **D7** — `userprompt-controls.ts` `handleCheckpointOverride` becomes the checked SKIP entry: still matches `CHECKPOINT OVERRIDE: SKIP`; no gate → refusal reply; gate `status === 'stopped'` → refusal naming RESUME/STOP; gate `status === 'approved'` → untouched return-true; otherwise `deliverableRefusal` (same as approve), then `resolveCheckpointGate({action: 'skip'})`. Success reply states `from`/`to` only after `resolved` (e.g., `Checkpoint skipped for "<from>" — advanced to "<to>"`); every refusal replies with the reason and changes nothing.
- **D8** — Step commit identical to approval. The post-lock `commitStepOutputs` tail of `approveCheckpoint` (frozen list from `commitSourcesFor`/`resolveStepOutputs`, key `phase:<blueprint>:<phase>:<phase_entered_at>`, same index/total) runs for skip unchanged. No structural sharing needed; the ~15-line tail is duplicated exactly, and the `commitKey === null` / empty-lists guard means a phase with no worker outputs never commits.
- **D9** — Docs aligned to the explicit waiver: `interaction-checkpoints.md` (~15, 32–40, 275–290) gains SKIP as the operator waiver that advances the phase once and records `skipped`, with `approval_required` phases exempt; `invoke-contract.md` row ~119 says SKIP advances the gate (refused at approval-required checkpoints), line ~131 names `approval_required` where checkpoint behavior is described; `.claude/docs/phase-lifecycle.md` Checkpoints section names the field.
- **D10** — Test placement: new `.claude/hooks/tests/checkpoint-skip.test.ts` (spawned hooks at UserPromptSubmit/completion boundaries, `phase-advance-replays.test.ts` harness pattern, git-enabled temp root for the step-commit surface); two new cases appended to `step-commit-baseline.test.ts` (frozen-list commit + no-outputs skip through `resolveCheckpointGate({action:'skip'})`); no changes to `blueprint-checkpoint-cadence.test.ts` (`approval_required` does not alter `checkpoint` sets).

## Read-first

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `approveCheckpoint` (~257–385), `resolveCheckpointGate`, `setCheckpointOverride`, `armManualCheckpointGate*`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint`, `deliverableRefusal`, `handleCheckpointOverride` (~204–219).
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — override bypass (~60–71).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState` (~48), `HookStateData` (~435).
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` (~47), `normalizePhase` (~271).
- `.claude/hooks/posttool/posttool-core.ts` — completion crediting (~330–356), gate literal (~417).
- `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/extension.schema.yaml` — `phases.item_fields`.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — item_fields loop (~301–365).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — spawned-hook harness and blueprint fixtures (copy pattern for `checkpoint-skip.test.ts`).
- `.claude/hooks/tests/step-commit-baseline.test.ts` — git repo, frozen-list commit assertions (C3a shape).
- `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` — spawned prompt hook + `recordDeliverableOutcome` seeding.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `.claude/workspaces/seo/manifest.yaml`.
- `.claude/workflow/orchestrator/interaction-checkpoints.md`, `invoke-contract.md`, `.claude/docs/phase-lifecycle.md`.
- `learnings/LESSONS.md` — 2026-10-10 env-pin lesson (fixtures pin `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`).

## Interfaces

```ts
// hook-state-core.ts
interface CheckpointOutcome {
  blueprint: string;
  phase: string;
  phaseIndex: number;
  outcome: 'approved' | 'skipped';
  origin: 'user-command';
  resolvedAt: number;
}
// HookStateData: checkpoint_outcomes?: Record<string, CheckpointOutcome>
//   key: `<blueprint>:<phaseIndex>:<phase>:<phase_entered_at>`
// CheckpointGateState: drop `override?: string | null; overrideAt?: number;`

// phase-actor.ts
// ParsedPhase: approval_required?: boolean
// normalizePhase: approval_required: phase.approval_required === true

// hook-state-checkpoint.ts
// resolveCheckpointGate({action}) accepts 'skip' -> skipCheckpoint()
// skipCheckpoint(): CheckpointResolutionResult
//   refusals: no gate -> resolved/null (handler refuses first);
//             stopped gate / stale or mismatched gate / approval_required /
//             unavailable phases / failed advance / intake -> invalid-gate w/ message
// delete setCheckpointOverride + facade export
```

## Waves

### Wave 1

- **U1 — SKIP resolves through the checked transition.**
  Owns: `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`, `.claude/hooks/posttool/posttool-core.ts` (one line: `override: null` removal), `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/phase-lifecycle.md`.
  Implements D1, D2, D3, D6, D7, D8, D9. Prerequisite: none.
- **U2 — `approval_required` field declaration path.**
  Owns: `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/extension.schema.yaml`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`.
  Implements D4, D5. Prerequisite: none. (U1 reads `gatedPhase.approval_required`, so its C5 test lands green only after both land; unit code does not depend on U2.)

Shared test resource: both units verify through `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts` (and `step-commit-baseline.test.ts` for U1); no worker-owned fixture files cross.

## Done-criteria verification

| # | Criterion | Proof | Test (intended red on base) | Size | Rerun trigger |
|---|-----------|-------|------------------------------|------|---------------|
| 1 | SKIP advances, clears gate, arms next manual gate, next-phase dispatch credited; base leaves phase unchanged and uncredited | `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts`; leaf `selftest` | `checkpoint-skip.test.ts` `SKIP advances…` — base: gate gains `override` flag only, `state.md` still `manual_gate`, `free` completion refused (opened before entered) | minutes | skip/approval resolution edits |
| 2 | Durable entry-bound `skipped` record, never `approved` | same file | `…records outcome skipped…` — base: `checkpoint_outcomes` absent, `override === 'skip'` on cleared flag | seconds | record shape or key changes |
| 3 | Refusals: stopped, no gate, mismatched gate, deliverable failures; state unchanged | same file | `…refuses…` cases — base: stopped refused already (gate not actionable) but mismatched-index gate silently sets override, deliverable path skipped by SKIP | seconds | refusal order changes |
| 4 | One SKIP resolves only the live gate; next gate stays armed; no override state | same file | `…second SKIP resolves only the newly armed gate…` — base: second SKIP just sets `override` on manual gate | seconds | replay/arming changes |
| 5 | `approval_required` refusal naming approve/stop; `backlink-review` marked; approve still advances to `backlink-promote` | same file; `bun test ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` (regression) | `…approval_required refuses…` — base: SKIP sets override and lies "Next phase may proceed" | seconds | field or blueprint mark changes |
| 6 | Skipped phase's step commit uses approval's entry, same commit key; no commit without worker outputs | `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` | `…skip commits the frozen list…` and `…skip without worker outputs commits nothing…` — base: action `skip` maps to no-op, phase stuck at `gate-phase`, `step_commits` empty | minutes | commit entry or key changes |
| 7 | Reply names from/to only after transition; refusal states reason | `bun test ./.claude/hooks/tests/checkpoint-skip.test.ts` | stdout assertions in C1/C3/C5 cases — base: `Next phase may proceed` contains no phase names | seconds | reply text changes |

Blocking leaf check: `checks.selftest` = `akrogon run-check --name 'selftest' -- sh -c '…bun run hooks:selftest'` (whole hooks test dir, 30s timeout, `--parallel=8`). Also run `hooks:typecheck` region via `checks.cheap` during implementation; whole `framework:verify` is merge-stage only, not a leaf proof.

## Planned tests (committed before product code)

`.claude/hooks/tests/checkpoint-skip.test.ts` — new file, `phase-advance-replays.test.ts` pattern: `CLAUDE_PROJECT_DIR`+`TAMDOMA_TEST_SPEC_ROOT` temp root, `git init`, `git-config.yaml` enabled, global `test-skip-bp` fixture blueprint (`worker_gate checkpoint:true → manual_gate (manual, checkpoint:true) → free`), seo package + real `backlink-portfolio-audit` copied for C5, fixture blueprint `test-skip-req` with `approval_required: true`.

1. `SKIP advances…`: complete worker dispatch at `worker_gate`, prompt `CHECKPOINT OVERRIDE: SKIP` → phase `manual_gate`, gate armed awaiting_user, `checkpoint_outcomes` skipped; complete `manual_gate` wait, SKIP again → `free`; admit + complete `free` dispatch opened after entry → `completed_at` set and phase `completed` (credited). Covers C1, C2, C4, C7.
2. `SKIP refuses when stopped / no gate / stale index`: prompts against each gate state, stdout reason + `state.md` and hook-state byte-equal. Covers C3, C7.
3. `SKIP refuses on open deliverable failure`: seeded `recordDeliverableOutcome` failure for the gate phase → refusal naming phase and check, gate and phase unchanged. Covers C3.
4. `SKIP refuses at approval_required`: real `seo/backlink-portfolio-audit` at `backlink-review` (armed manual gate) → refusal naming approve/stop, state unchanged; then `A` approves → `backlink-promote`. Also fixture `test-skip-req`. Covers C5.
5. `approval_required parses`: `parseBlueprintPhases('seo/backlink-portfolio-audit')` phase `backlink-review` has `approval_required === true`. Covers C5 mark.

`.claude/hooks/tests/step-commit-baseline.test.ts` — append `C3c: skip at a checkpoint commits the frozen list through the approve entry` (mirrors C3a: drift held, late file uncommitted, `step_commits` holds `phase:test-baseline-bp:gate-phase:1`) and `C3d: skip with no worker outputs commits nothing` (gate at `gate-phase`, no dispatch records → `step_commits` empty). Cover C6.

Verified red on base (`bun test --isolate`, 2026-10-12): `checkpoint-skip.test.ts` 0 pass / 7 fail — SKIP reply `Checkpoint override accepted … Next phase may proceed` with phase unchanged, no `checkpoint_outcomes`, stale-index and stopped gates overridden instead of refused, `backlink-review.approval_required` undefined; `step-commit-baseline.test.ts` C3c/C3d fail at `advancement.status` (undefined — `skip` is a no-op action), the other 10 cases still pass. `bun run hooks:typecheck` clean.

## Acceptance notes / limitations

- A repeated SKIP after a successful skip is a new operator command against the newly armed gate; there is no prompt identity to distinguish replays (binding decision, narrowed replay rule).
- `unavailable` (non-blueprint or unreadable phases) at SKIP is refused, not cleared — unlike approve, which has no next phase to compute; a skip that cannot advance must not clear the gate.
- No recovery of pre-fix stuck runs (design 2a); `advance-phase.ts` refusal of checkpoint phases unchanged.
- Old hook-state files may carry `override` fields; they are dead weight, unread after D6.

## Implementation notes

2026-10-12:
- `hook-state.test.ts` carries three tests asserting the deleted override mechanism (`Override field null by default`, `setCheckpointOverride sets override`, `Override requires hook-state entry`) plus the import. A deletes them in its own commit with a `Test-Change:` trailer citing design "remove the bare override flag path", since workers write no tests.
- Gate literals in `hook-state.test.ts`, `checkpoint-skip.test.ts` and other test files may carry `override: null`; the field stays accepted structurally nowhere — `CheckpointGateState` drops it, so literals lose the key where they set it; worker U1 updates any non-test literal it owns, A adjusts test literals that break.
- Schema edits require a top-level `version` bump (`test:schema-version-bumps`): blueprint.schema.yaml and extension.schema.yaml go 1.0.1 → 1.0.2.
- SKIP on `unavailable` (non-blueprint mode or unreadable phases) refuses as `invalid-gate`, unlike approve which clears the gate: a skip that cannot compute a next phase must not clear.

## Docs affected

`.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/docs/phase-lifecycle.md` (D9). No agent docs affected.

## Implementation notes (check.fix, 2026-10-12 — F2 plan correction)

Review F2 found the gate bound only by `blueprint:phaseIndex:phase`, not the phase entry: a gate surviving a re-entry resolves against the new entry and stamps `checkpoint_outcomes` with it. Correction: gates capture the entry they are armed under.

- `CheckpointGateState` gains optional `phase_entered_at` (the `state.md` entry timestamp the gate is armed under).
- `advanceFromChecked` exposes its generated `enteredAt` on the `advanced` result so armed gates can carry the exact timestamp the write transform lands in `state.md`.
- Binding sites: `checkedProgression` gate literal takes `snapshot.phaseEnteredAt`; `armManualCheckpointGate`/`armManualCheckpointGateForPhase` take the entry `enteredAt` from `resolveGateTransition` (`advancement.enteredAt`), `advance-phase.ts` (same), `enterBlueprint` (its own `enteredAt`, computed before arming) and `posttool-core.ts` (`advancement.enteredAt`); `setCheckpointGate` gains optional `phaseEnteredAt` (script fixtures need no binding).
- SKIP refuses when `liveGate.phase_entered_at !== snapshot.phaseEnteredAt` — unbound or predated gates refuse; the design's approval-semantics exclusion keeps approve unchanged. Refusal names the entry mismatch; gate stays live.
- Regression: `checkpoint-skip.test.ts` case seeds a matching gate with `phase_entered_at` older than the live entry; SKIP refuses, phase unchanged, gate intact, no outcome record.
