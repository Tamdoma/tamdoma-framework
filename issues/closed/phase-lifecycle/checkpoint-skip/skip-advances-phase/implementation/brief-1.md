# Sub-brief U1: SKIP resolves through the checked transition

Worktree: `/home/ivan/.akrogon/worktrees/framework/skip-advances-phase-u1`

## 1. Goal

`CHECKPOINT OVERRIDE: SKIP` advances the live checkpoint gate once through the same checked transition approval uses, records a durable `skipped` outcome, and refuses everything approval would refuse. Plan decisions D1, D2, D3, D6, D7, D8, D9.

## 2. Numbered acceptance criteria

1. `resolveCheckpointGate({action: 'skip'})` on a live actionable gate runs approval's checked transition: `state.md` phase/current_phase_index/phase_entered_at advance once, `checkpoint_gate` clears, the next phase's `skill: manual`+`checkpoint: true` gate is armed, and a `checkpoint_outcomes` record `{blueprint, phase, phaseIndex, outcome: 'skipped', origin: 'user-command', resolvedAt}` is written keyed `<blueprint>:<phaseIndex>:<phase>:<phase_entered_at>`. Approvals write the same record with `outcome: 'approved'`.
2. SKIP refuses (result `invalid-gate` with a reason message, zero state mutation) when: gate `status === 'stopped'`; the gate does not match blueprint/phase/index/entry of the snapshot; `parseEffectivePhases` returns `unavailable` (non-blueprint or unreadable — unlike approve, SKIP must not clear when it cannot compute a next phase); the gated phase's `approval_required` field is true (reason names approve or stop); `advanceFromChecked` does not return `advanced` (missing entry time, noop); photo/video intake gates refuse.
3. `resolveCheckpointGate({action: 'skip'})` with no live gate returns `{status: 'resolved', gate: null, advancement: null}` like approve does; the refusal reply for that case lives in the handler below.
4. `userprompt-controls.ts` `handleCheckpointOverride`: no gate or `status === 'approved'` → emit BLOCK with a refusal reason and reply it (never silent); `status === 'stopped'` → refusal naming the stopped gate and RESUME/stop; otherwise run `deliverableRefusal` exactly as approve does, then `resolveCheckpointGate({action: 'skip'})`. Resolved-with-advancement replies `Checkpoint skipped for "<from>" — advanced to "<to>".` (or equivalent naming both); any other resolution replies the failure reason. Success is reported only after the transition.
5. The post-lock `commitStepOutputs` tail of `approveCheckpoint` (frozen list via `commitSourcesFor`/`resolveStepOutputs`, `commitKey = phase:<blueprint>:<phase>:<phase_entered_at>`, same index/total, same "no completed dispatch outputs" log when lists are empty) runs identically after a skip.
6. Override flag removed: `hasValidOverride` gone from `checkpoint-gate.ts`; `override`/`overrideAt` fields gone from `CheckpointGateState`; `setCheckpointOverride` deleted and its facade export in `hook-state.ts` removed; `override: null` dropped from the three gate literals (`setCheckpointGate`, `armManualCheckpointGateForPhase`, `posttool-core.ts` gate literal ~line 417). Any leftover `override` key in old state files is simply unread.
7. Docs: `.claude/workflow/orchestrator/interaction-checkpoints.md` — the post-phase checkpoint section (~15, 32–40, ~275–290) names `CHECKPOINT OVERRIDE: SKIP` as the explicit operator waiver that advances the phase once through the same checks as approval, records `skipped` durably, and is refused at phases marked `approval_required` (which reply names approve or stop). `.claude/workflow/orchestrator/invoke-contract.md` — line ~77/`checkpoint-gate` mention stays accurate; row ~119 becomes "Advance the checkpoint gate once, recording `skipped` (refused at `approval_required` phases)"; line ~131 gains a clause that SKIP advances through the same transition and records `skipped`. `.claude/docs/phase-lifecycle.md` Checkpoints section — one sentence that `approval_required: true` on a checkpoint phase makes it approval-only (SKIP refused).

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `approveCheckpoint` (~257–385) is the transition to extract; `resolveCheckpointGate`, `setCheckpointOverride`, `armManualCheckpointGate`, `withProgression`, `advanceFromChecked`.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint` (approve shape to mirror), `deliverableRefusal`, `handleCheckpointOverride` (~204–219).
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts` — `hasValidOverride` block (~60–71) to delete.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `CheckpointGateState` (~48), `HookStateData` (~435), `SkillDispatch.frozen`.
- `.claude/hooks/posttool/posttool-core.ts` — gate literal ~417.
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`/`normalizePhase` (a parallel unit adds `approval_required`; read `gatedPhase?.approval_required` where the parsed phase is already loaded — do NOT add the field yourself).
- `.claude/hooks/tests/checkpoint-skip.test.ts` and `step-commit-baseline.test.ts` C3c/C3d — the planned tests you must satisfy (read, never edit).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/userprompt/userprompt-controls.ts`
- `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts`
- `.claude/hooks/posttool/posttool-core.ts` (one field literal only)
- `.claude/workflow/orchestrator/interaction-checkpoints.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/docs/phase-lifecycle.md`

Interfaces (consumed, already landed or parallel):
```ts
interface CheckpointOutcome {
  blueprint: string; phase: string; phaseIndex: number;
  outcome: 'approved' | 'skipped'; origin: 'user-command'; resolvedAt: number;
}
// HookStateData gains: checkpoint_outcomes?: Record<string, CheckpointOutcome>
// key: `${blueprint}:${phaseIndex}:${phase}:${snapshot.phaseEnteredAt}`
// ParsedPhase.approval_required: boolean | undefined — read only, added by another unit.
// CheckpointGateState loses: override, overrideAt.
// skipCheckpoint() internal; resolveCheckpointGate branches on action 'skip'.
```

Extraction shape: pull the whole `withProgression` callback of `approveCheckpoint` into a module-local `resolveGateTransition(state, snapshot, content, outcome)` returning the same `ApprovalOutcome`-shaped result; `approveCheckpoint` and `skipCheckpoint` are the two ~10-line wrappers (plus the shared post-lock commit tail). Inside the callback add to the shared check sequence, after gate-match and before `advanceFromChecked` is consumed: `outcome === 'skipped'` and (`liveGate.status === 'stopped'` → invalid-gate; `gatedPhase?.approval_required === true` → invalid-gate naming approve or stop; `phaseResolution.status === 'unavailable'` → invalid-gate). Keep approve's `unavailable → clearGate` branch for `outcome === 'approved'` only.

Prerequisites: none (parallel unit U2 adds `approval_required` to `ParsedPhase`; if absent your code compiles anyway — the property read is optional). Shared test resource with U2: both verify against the leaf tests; run only your changed-test command from section 7.

## 5. Do-not, reasons and exceptions

- Do not write or edit any `*.test.ts` or fixture: the leaf's tests are already committed and workers write no tests. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A. Exception: none.
- Do not add `approval_required` to `ParsedPhase`, schemas, validators or blueprints: unit U2 owns those paths; adding them collides. Exception: a revised brief from A.
- Do not keep `setCheckpointOverride` or a deprecated wrapper: the design removes the flag path entirely (criterion 4 forbids any override state outliving the command). Exception: a revised brief.
- Do not change `advance-phase.ts`, approve semantics, step-commit selection, or recovery of old runs: design exclusions. Exception: none.
- Do not write a `skipped` record on refusal paths, and never write `approved` for a skip: criteria 2–3. Exception: none.
- Return a mismatch (conflicting requirement + evidence + smallest brief correction) instead of widening scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `hook-state-core.ts`: add `CheckpointOutcome`, `checkpoint_outcomes` on `HookStateData`; drop `override`/`overrideAt` from `CheckpointGateState`. Criteria 1, 6.
2. `hook-state-checkpoint.ts`: extract the shared transition core; add `skipCheckpoint` with the three extra refusals; write the outcome record inside the callback; route `action === 'skip'`; delete `setCheckpointOverride`; drop `override: null` from gate literals. Criteria 1–3, 5.
3. `hook-state.ts`: drop the `setCheckpointOverride` export. Criterion 6.
4. `checkpoint-gate.ts`: delete `hasValidOverride`. `posttool-core.ts`: drop `override: null` from the gate literal. Criterion 6.
5. `userprompt-controls.ts`: rewrite `handleCheckpointOverride` per criterion 4. Criteria 3, 4 (reply text).
6. Docs: three files per criterion 7.
7. Run section 7 command; report reds as mismatch only when the test expectation is wrong.

Advisory size: ~7 code files + 3 docs, under 60 turns.

## 7. Commands

```sh
cd /home/ivan/.akrogon/worktrees/framework/skip-advances-phase-u1
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=9ac6e93c798e0c7a43cd64f58ef172c1ba64d4e3 bun run test:changed
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/checkpoint-skip.test.ts ./.claude/hooks/tests/step-commit-baseline.test.ts
```

## 8. Done-when, evidence and report

Acceptance criteria 1–7 hold; the two named test files turn green where they assert SKIP behavior (a failing expectation you believe is wrong is a mismatch, not a fix); typecheck clean. Commit only your owned files in one commit, message `feat(skip-advances-phase): SKIP resolves checkpoint through checked transition` (or similar), and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
