# Brief 1: rewindChecked + rewind-phase.ts (U1, wave 1)

## 1. Goal

Add the checked rewind transition and its CLI: `rewindChecked` in
`.claude/hooks/infrastructure/hook-state-checkpoint.ts`, re-exported through
`.claude/hooks/infrastructure/hook-state.ts`, driven by the new
`.claude/workflow/scripts/rewind-phase.ts --to <phase>`. Plan decisions
D1, D2, D3, D4, D5, D6, D7.

## 2. Numbered acceptance criteria

From plan.md (leaf contract, criteria 1, 2, 4):

1. `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts`
   passes: RW1-RW9 green.
2. `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts`
   passes: the `rewind cli` test green.
3. No edits to either test file: the planned tests are red at base
   (`rewindChecked is not a function`, missing script) and go green on your
   code. A planned test that looks wrong is a mismatch, not a test fix.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — copy
  `enterBlueprintChecked` (~line 900) and `reconcileChecked` (~line 1050)
  shapes; reuse private helpers `upsertProgressionField`,
  `armManualCheckpointGateForPhase`, `applyPendingCheckpointToStateContent`,
  `clearPendingCheckpointFromStateContent`, `deleteBlueprintPhaseRecords`
  (~740), `withProgression` (~560).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` ~675,
  `SkillDispatch` ~452, `AttemptRecord` ~617, `DeferredProgression` ~385,
  `CohortTracker` ~334, `CheckpointGateState` ~51, `CheckpointOutcome` ~66.
- `.claude/hooks/infrastructure/step-baseline.ts` `commitSourcesFor` ~102 +
  `step-commit.ts` `applyHeldFiles` ~368 (the D4 staging block already lives
  inside `deleteBlueprintPhaseRecords` ~763 — extract it into a private
  helper both paths call).
- `.claude/hooks/infrastructure/walk-receipt.ts` `blueprintHandoffForRecord`
  ~41, `blueprint-resolution.ts` `sameBlueprintIdentity` ~361,
  `handoff.ts` `parseHandoffFile` ~74, `paths.ts` `rootSpecPath` ~75 +
  `activeWorkspace` ~160.
- `.claude/workflow/scripts/reconcile-phase.ts` — copy the CLI envelope
  (arg parse, withLeaseLock+withProgression, exits 0/1/2).
- `.claude/hooks/tests/manual-phase-close.test.ts` RW section (~line 1050+)
  and `phase-advance-replays.test.ts` rewind cli test (~line 2515) — read
  them: they are the contract.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

### `.claude/hooks/infrastructure/hook-state-checkpoint.ts`

New exported `RewindResult` type:

```ts
export type RewindResult =
  | { status: 'rewound'; from: string; to: string; phaseIndex: number; enteredAt: number; pruned: number }
  | { status: 'refused'; message: string }
  | Extract<EffectivePhasesResult, { status: 'unavailable' | 'invalid-selection' }>;
```

New exported function, signature exactly:

```ts
export function rewindChecked(
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string,
  targetPhase: string
): ProgressionOutcome<RewindResult>
```

Refusals before the first mutation, in this order:

1. `parseEffectivePhases(snapshot)` not `resolved` → passthrough result.
2. `snapshot.phase` or `snapshot.currentPhaseIndex` null/out of range →
   refused naming `enter-blueprint.ts`; stale tuple
   (`phases[index].name !== phase`) → refused naming `reconcile-phase.ts`
   (same policy as `validateResolvedTarget`'s message).
3. target absent or duplicate-named (`indicesOf` count 0 / >1) → refused.
4. `targetIndex >= snapshot.currentPhaseIndex` → refused (not earlier).
5. Unfinished blueprint-mode dispatch of the active blueprint → refused
   naming each key (same filter as `enterBlueprintChecked` plus
   `sameBlueprintIdentity` on the handoff blueprint).
6. Open `blueprint_call:` frame naming this walk → refused. Read
   `rootSpecPath('orchestrator', 'state.md')` (NOT `specPath`), extract
   frontmatter, refuse when `blueprint_call` is non-null and
   `frame.caller_workspace === activeWorkspace()` and
   `sameBlueprintIdentity(frame.caller_blueprint, snapshot.blueprint)`.
   Missing/unparseable sentinel or null/foreign frame does not refuse.

On success:

- `targetSet` = phase names at index `>= targetIndex` in the resolved phases.
- Prune (count deleted record keys into `pruned`; the exact count semantic
  is your judgment, RW3 only asserts classes):
  `skill_dispatches`/`attempt_records` attributed by handoff (`attributed`
  shape from `deleteBlueprintPhaseRecords`, but matching `targetSet` and
  **including failed attempts** — no `failure_evidence` skip),
  `deferred_progressions` attributed by `handoff_path` handoff
  (unattributable kept), `triage_problems`/`pending_verification_gates`/
  `gate_runs`/`hard_breaks`/`effort_failures` by `.phase`,
  `pending_verification_gate` singleton by `.phase`,
  `residue_acceptances` by `.phase` OR orphan rule (`acceptance.problem_id`
  resolves to no live `triage_problems` entry after problem deletion — same
  as the forward path), `checkpoint_outcomes` when
  `sameBlueprintIdentity(o.blueprint, blueprint) && o.phaseIndex >=
  targetIndex && phases[o.phaseIndex]?.name === o.phase`,
  `cohort_tracker` when the slot covering `tracker.phases` (reconcile's
  covering-slot find, not raw `slotIndex`) has `index >=` the target slot's
  index. `checkpoint_gate` clears unconditionally.
- D4 staging: extract the `loadGitConfig().enabled` staging block out of
  `deleteBlueprintPhaseRecords` into a private helper
  `stageDeletedDispatchFiles(state, key, record, reason)`; the forward path
  calls it with `'commit pending at phase close'`, rewind calls it with
  `'commit pending at rewind'` and `commit_key: rewind:<key>:<opened_at>`.
  `deleteBlueprintPhaseRecords` behavior stays identical.
- `enteredAt = Date.now()` always. Arm when the target phase is
  `skill === 'manual' && checkpoint === true` via
  `armManualCheckpointGateForPhase(state, blueprint, phases[targetIndex],
  targetIndex, enteredAt)`.
- Write transform: `rewriteFrontmatter` replaces `phase`,
  `current_phase_index`, blanks `active_skill`, sets `phase_entered_at`
  (advance's regexes + `upsertProgressionField`); then the armed gate folds
  `applyPendingCheckpointToStateContent`, otherwise
  `clearPendingCheckpointFromStateContent`. Never touch `blueprint`,
  `blueprint_bindings`, `selected_extension_ids`, `extension_selection_log`,
  `workflow_state`, `blocked`.

### `.claude/hooks/infrastructure/hook-state.ts`

Re-export `rewindChecked` beside `reconcileChecked` and add `RewindResult`
to the type export block from `./hook-state-checkpoint`.

### `.claude/workflow/scripts/rewind-phase.ts` (new)

Mirror `reconcile-phase.ts`/`enter-blueprint.ts` envelope: docstring header,
`--to <phase>` is the only flag, no `--to` or extra args → usage to stderr +
exit 2 (`usage: rewind-phase.ts --to <phase>`); `withLeaseLock(null, () =>
withProgression((state, snapshot, content) => rewindChecked(state,
snapshot, content, targetPhase)))`; `refused`/unavailable/invalid-selection →
stderr `rewind-phase: refused: <message>` exit 1; `rewound` → stdout
`rewind-phase: rewound <from> -> <to> (index <i>, entered_at <ms>)` plus a
`pruned: <n>` line, exit 0.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A red or wrong planned test is a mismatch
  returned with evidence; the exception is a revised brief from A.
- Do not touch `validate-phase-sequence.ts` or any `.md` doc — U2/U3 own
  them. RW5's validator refusal is U2's; your RW5 leg only needs `rewound`.
- Do not run `git stash` (every worktree shares one stash). To compare with
  base, use a second worktree. To set work aside: commit as WIP and
  `git reset --soft a6c0212e58` before your final commit so A's
  cherry-pick carries one commit.
- Do not add fallbacks: no optional-chaining guesses at untyped record
  fields beyond the shapes the seeded records use; sweep classes absent
  from state are already `?? {}` handled.
- Do not write a `phase_reset` or checkpoint-reset reader; the dead surface
  is being deleted, not re-created.
- Keep the diff inside the three named files only.

## 6. Ordered steps

Advisory size: ~3 files, ~20 turns.

1. Read the RW test block and the CLI test; they are the contract.
2. Extract the staging helper; run `bun test --isolate
   ./.claude/hooks/tests/manual-phase-close.test.ts` — C-suite stays green
   (the helper extraction alone must not break it).
3. Implement `rewindChecked` + the facade export.
4. Write `rewind-phase.ts`.
5. Run the two targeted commands (section 7). Iterate until green.

## 7. Commands

```bash
bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts
bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts
```

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the
printed `check <label>: <exit> <path>` lines. Install deps in the worker
worktree first if needed: `flock "$(git rev-parse --git-path
akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 8. Done-when, evidence and report

Both targeted commands exit 0 with the rewind tests green; one commit on the
worker worktree HEAD containing only the three named files; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
