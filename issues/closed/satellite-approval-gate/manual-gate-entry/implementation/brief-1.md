# Brief-1: core manual-gate arming (U1)

## 1. Goal

Implement plan D1–D5: one shared `armManualCheckpointGate` function plus its four production call sites and facade export. Covers AC1 and AC2.

Binding facts: gate record is `blueprint`, `phase`, `phaseIndex`, `skill: 'manual'`, `scope: null`, `status: 'awaiting_user'`, `createdAt: Date.now()`, `resolvedAt: null`, `override: null`. Arming runs inline inside the existing `withProgression` callback. No new locking, no file IO inside the function.

## 2. Numbered acceptance criteria

U1-1: `armManualCheckpointGate(state, blueprint, phases, enteredIndex)` is exported from `.claude/hooks/infrastructure/hook-state-checkpoint.ts` and re-exported from `.claude/hooks/infrastructure/hook-state.ts`. It arms only when `phases[enteredIndex]` has `skill === 'manual'` and `checkpoint === true`. Out-of-range index arms nothing.
U1-2: Identical gate (same blueprint, phase, phaseIndex, skill manual) returns null and changes nothing, including `createdAt`. Non-identical gate is replaced.
U1-3: `checkedProgression` in `posttool-core.ts` arms the destination manual checkpoint in the advanced branch only, after cohort completion. The completing-skill block for skill checkpoint phases is byte-unchanged in behavior.
U1-4: `decide` in `advance-phase.ts` arms the destination manual checkpoint in the advanced branch only.
U1-5: `enterBlueprintChecked` arms the entry phase (index 0 or `--at` target) and writes the pending-checkpoint block instead of clearing it when armed.
U1-6: `approveCheckpoint` arms the destination manual checkpoint when approval advances into one, writing the pending block for the new gate instead of clearing.
U1-7: `checksums.json` entries change only for touched hook files. Section 7 commands pass.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (add function near `setCheckpointGate`; wire `enterBlueprintChecked` and `approveCheckpoint`)
- `.claude/hooks/infrastructure/hook-state.ts` (re-export block)
- `.claude/hooks/posttool/posttool-core.ts` (pattern to copy: completing-skill arming plus `applyPendingCheckpointToStateContent` write folding)
- `.claude/workflow/scripts/advance-phase.ts` (`decide` advanced branch)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase`, `advanceFromChecked` destination names)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open `docs/reference-index.md` only for a gap in this list.

## 4. Change list and needed interfaces

Files and changes:

1. `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: add the function below; in `enterBlueprintChecked` call it with `entry.phaseIndex` after the `delete state.checkpoint_gate` line and fold the apply into the returned `write`; in `approveCheckpoint` after `advanceFromChecked` succeeds resolve the destination index with `phaseResolution.phases.findIndex((p) => p.name === advancement.to)` (skip when -1, which is `completed`), call the function, and apply the new gate block instead of clearing when non-null.
2. `.claude/hooks/infrastructure/hook-state.ts`: add `armManualCheckpointGate` to the `hook-state-checkpoint` re-export list.
3. `.claude/hooks/posttool/posttool-core.ts`: in the advanced branch after cohort handling and `deleteBlueprintPhaseRecords`, resolve the entered index from `advancement.to`, call the function, and chain the apply after `advancement.write` when non-null.
4. `.claude/workflow/scripts/advance-phase.ts`: same pattern in the advanced branch after `deleteBlueprintPhaseRecords`.
5. `.claude/hooks/checksums.json`: surgical entries for files 1–4 only, via the exported `generateChecksum`, as the last edit.

```ts
export function armManualCheckpointGate(
  state: HookStateData,
  blueprint: string,
  phases: ParsedPhase[],
  enteredIndex: number
): CheckpointGateState | null;
```

Returns the new gate when armed, else null. Caller pattern:

```ts
const enteredIndex = phases.findIndex((p) => p.name === advancement.to);
const armed = enteredIndex < 0 ? null : armManualCheckpointGate(state, blueprint, phases, enteredIndex);
write: (c) => {
  const next = advancement.write!(c);
  if (next === null) return null;
  return armed ? applyPendingCheckpointToStateContent(next, armed) : next;
}
```

Chunks that must land first: none. Paths this unit owns: the five files above. Shared test resource: `checksums.json` entries for owned hook files only. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not change `resolve-gate.ts` logic; approval behavior is locked and tested elsewhere. Exception: none.
- Do not touch the v1 blueprint or `execGate`; v1 is frozen. Exception: none.
- Do not create a skill named `manual`; entry arming replaces dispatch. Exception: none.
- Do not alter the completing-skill arming behavior for skill checkpoint phases. Exception: none.
- Do not regenerate all of `checksums.json`; full regen commits upstream drift on a stale base. Exception: none.
- Do not edit docs, the fixture runner, or any test file; other units own them. Exception: none.
- Do not open or write `.env` files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Reasons restated: locked approval behavior, frozen v1, no fake skill, no drifted checksums, clean unit boundaries, no secrets in worktrees. Exceptions restated: only a revised brief from B changes scope or an interface.

## 6. Ordered steps

Step 0 names no criterion: run `bun install` in the worktree, then show red with `bun -e "import('./.claude/hooks/infrastructure/hook-state.ts').then(m => { if (typeof (m as any).armManualCheckpointGate !== 'function') throw new Error('RED: arming function missing'); })"` expecting the RED error.
Step 1 (hook-state-checkpoint.ts, U1-1, U1-2): add the function with the D2 predicate and D3 idempotency.
Step 2 (hook-state.ts, U1-1): re-export it; rerun the step-0 check expecting pass.
Step 3 (posttool-core.ts, U1-3): wire the advanced branch.
Step 4 (advance-phase.ts, U1-4): wire the advanced branch.
Step 5 (hook-state-checkpoint.ts, U1-5, U1-6): wire entry and approval branches.
Step 6 (checksums.json, U1-7): surgical update with `generateChecksum` for the four touched hook files only.
Step 7: run section 7 commands, fix within this brief, then commit only the five owned files.

Advisory size: about 5 files and under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Targeted checks first, each from the worktree root with the `./` prefix:

```text
bun test --isolate ./.claude/hooks/tests/posttool-progression.test.ts
bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts
bun test --isolate ./.claude/hooks/tests/user-phase-gate.test.ts
```

Then the changed-test command with the supplied base:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
bun run hooks:parity && bun run contracts:verify
```

Use a 600s timeout for slow suites. Do not run the full selftest; B runs it.

## 8. Done-when, evidence and report

Done when U1-1 through U1-7 hold with pasted command results and one commit on the worker worktree containing only the five owned files. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
