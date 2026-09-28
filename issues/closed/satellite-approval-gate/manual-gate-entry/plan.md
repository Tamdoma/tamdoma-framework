# Plan: manual-gate-entry

Direct synthesis from brief and design. Debate is off. Design wins on conflict.

Scope: one shared function arms `checkpoint_gate` when a blueprint enters a manual checkpoint phase. All production entry paths call it inside the existing progression transaction.

## Read-first

- `docs/reference-index.md`
- `.claude/hooks/AREA.md`
- `.claude/workflow/AREA.md`
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/hooks/posttool/posttool-core.ts`
- `.claude/workflow/scripts/advance-phase.ts`
- `.claude/workflow/scripts/enter-blueprint.ts`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `.claude/hooks/tests/resolve-gate.test.ts`
- `.claude/hooks/tests/phase-advance-replays.test.ts`
- `learnings/LESSONS.md`

## Decisions

D1: New function `armManualCheckpointGate` lives in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` and is re-exported from `.claude/hooks/infrastructure/hook-state.ts`. It takes `(state, blueprint, phases, enteredIndex)`, writes `state.checkpoint_gate` inline, does no locking and no file IO. Callers fold the pending-checkpoint block into their existing `write`.

D2: Arming predicate is `phases[enteredIndex].skill === 'manual' && phases[enteredIndex].checkpoint === true`. No other phase arms. The `actor` field is not read.

D3: Idempotency is exact match on `blueprint`, `phase`, `phaseIndex`, `skill: 'manual'`. Identical gate returns null and changes nothing. Non-identical gate is replaced. Out-of-range index and `completed` destination arm nothing.

D4: Four call sites, each inside its existing `withProgression` callback: `checkedProgression` advanced branch in `posttool-core.ts`, `decide` advanced branch in `advance-phase.ts`, `enterBlueprintChecked` entry branch in `hook-state-checkpoint.ts`, `approveCheckpoint` advancement branch in `hook-state-checkpoint.ts`. Each resolves the entered index from the advancement destination name, calls D1, and folds `applyPendingCheckpointToStateContent` into its returned `write` only when D1 returns a gate. Cohort paths arm only on the final completing member.

D5: The completing-skill arming at `posttool-core.ts:399-411` is unchanged for skill checkpoint phases. No skill named `manual` is created.

D6: Fixture `TO_GATE` branch seeds workspace `state.md` at `satellite-network-v2` `network-review-verify` (index 10) inside the run root, advances with `advanceFromChecked` plus D1 inside `withProgression`, asserts the armed gate record and the pre-gate STATUS, and deletes its direct `setCheckpointGate` call. The frozen v1 `execGate` call at `run-fixture-network.ts:499` is untouched.

D7: One new test file `.claude/hooks/tests/manual-gate-entry.test.ts` holds the replay, the consecutive-gate case, and the negatives. Passing approval evidence is staged with the minimal 2-site renderer pattern from `resolve-gate.test.ts`, not a full fixture run.

D8: `checksums.json` is updated surgically for touched hook files only with the exported `generateChecksum`, as the last write before commit.

## Needed interfaces

```ts
import type { CheckpointGateState, HookStateData } from './hook-state-core';
import type { ParsedPhase } from './phase-actor';

export function armManualCheckpointGate(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  enteredIndex: number
): CheckpointGateState | null;
```

Returns the new gate with `skill: 'manual'`, `status: 'awaiting_user'`, `scope: null` when armed, else null. Re-exported from `hook-state.ts` next to `setCheckpointGate`.

Caller pattern: resolve `enteredIndex` with `phases.findIndex((p) => p.name === advancement.to)`, call D1, then apply the pending block to the already-advanced content only when the return is non-null. `enterBlueprintChecked` uses `entry.phaseIndex` directly and replaces its `clearPendingCheckpointFromStateContent` with the apply when armed. `approveCheckpoint` replaces its clear with the apply when the destination arms.

## Acceptance criteria

AC1: One exported function arms `blueprint`, `phase`, `phaseIndex`, `skill: 'manual'`, `status: 'awaiting_user'` for an entered manual checkpoint phase. Identical re-entry is a no-op. Non-checkpoint entry arms nothing.

AC2: Posttool progression, explicit advance, blueprint entry including `--at`, and checkpoint approval into another manual checkpoint all arm through D1 inside the existing transaction. Completing-skill arming keeps its behavior.

AC3: `admin-satellite-approve` never calls `setCheckpointGate`. The `user-phase-gate` rule still refuses skill dispatches while the gate is armed.

AC4: Fixture v2 `TO_GATE` reaches `network-human-gate` through the production advance path, asserts the armed gate, and calls no direct `setCheckpointGate`. V1 `:499` untouched.

AC5: Replay advances a v2 workspace into `network-human-gate`, asserts the gate, runs the real `resolve-gate.ts` approval on passing fresh evidence with a ledger domain per site, and asserts approval is recorded. First of two consecutive manual checkpoints arms the second and keeps pending state. Negatives: stale evidence halts, non-checkpoint manual arms nothing, re-entry leaves one gate.

AC6: `bun run hooks:parity && bun run contracts:verify` passes.

## Ordered checklist

1. `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: add D1, wire `enterBlueprintChecked` and `approveCheckpoint` per D4. Covers AC1, AC2.
2. `.claude/hooks/infrastructure/hook-state.ts`: re-export D1. Covers AC1.
3. `.claude/hooks/posttool/posttool-core.ts`: arm destination phase in the advanced branch per D4. Covers AC2.
4. `.claude/workflow/scripts/advance-phase.ts`: arm destination phase in the advanced branch per D4. Covers AC2.
5. `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: rewrite `TO_GATE` per D6. Covers AC4.
6. `.claude/hooks/tests/manual-gate-entry.test.ts`: new replay plus consecutive plus negatives per D7. Covers AC5.
7. `.claude/hooks/checksums.json`: surgical update per D8. Covers AC6.
8. Verify AC3 by grep and existing tests with no code change.

No agent or human doc is affected.

## Verification

Run from the worktree root. Each command must exit 0 unless the expected halt is named.

1. `bun test --isolate ./.claude/hooks/tests/manual-gate-entry.test.ts` passes all cases.
2. `bun test --isolate ./.claude/hooks/tests/user-phase-gate.test.ts` passes, proving AC3 refusal still holds.
3. `grep -rn "setCheckpointGate" ./.claude/skills/admin-satellite-approve/` returns no match.
4. `grep -n "setCheckpointGate" ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` shows only the `:499` v1 line.
5. `bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts --to-gate` exits 0 and its report marks `network-human-gate` pass with an armed gate assertion.
6. `bun run hooks:parity && bun run contracts:verify` passes.
7. Stale-evidence negative asserts `SATELLITE_APPROVAL_STALE_AUDIT` or `SATELLITE_APPROVAL_BLOCKED` and a still-pending gate.

## Open limitation

An identical-gate no-op does not repair a missing pending-checkpoint block in `state.md`. The block is written only when the gate is newly armed.

## Dependencies

None.

## Notes for review

N1: Brief AC5 names the start phase `network-preapproval-status`. That is the fixture step producing `STATUS-preapproval.html`, not a v2 phase. The replay seeds `network-review-verify` (index 10) and advances into `network-human-gate` (index 11). The pre-gate STATUS assertion keeps the brief wording covered.

N2: `enter-blueprint.ts` needs no direct edit. Its path is covered by `enterBlueprintChecked`, which it already calls.

## Credentials

None. Brief and design name no variable, so no env presence check applies.
