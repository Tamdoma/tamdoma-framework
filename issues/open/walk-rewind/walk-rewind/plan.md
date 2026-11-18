# Plan: walk-rewind

Slot A synthesis from `brief.md` + `design.md` (recovery-shape 4a, leaf split
7a, standing design). No grants, no env vars (`env_names: []`, `akrogon
status` shows no `Missing:` lines), no paid or live operations. Repo checks:
`cheap` only; the brief names no whole-run requirement.

## Root mechanism (seed #678)

No supported path back: `phase_reset` is read by `validate-phase-sequence.ts`
and `invoke-contract.md` Step 0a but nothing writes it, the Full Phase Reset
Protocol link in `interaction-checkpoints.md` resolves to no section
(verified: `state-and-modes.md` contains neither the section nor the string
`phase_reset`), and re-entering at index 0 clears `selected_extension_ids`.
The fix is one checked re-entry, `rewindChecked`, under `withProgression`,
plus the deletion of the dead readers.

## Decisions

- **D1** `rewindChecked(state, snapshot, content, targetPhase)` in
  `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, same module as
  `enterBlueprintChecked`/`reconcileChecked`, reusing its private helpers
  (`upsertProgressionField`, `armManualCheckpointGateForPhase`,
  `applyPendingCheckpointToStateContent`, `clearPendingCheckpointFromStateContent`)
  and returning `{ result, write }`. Result type `RewindResult`:
  `{status:'rewound'; from; to; phaseIndex; enteredAt; pruned:number}`
  | `{status:'refused'; message}` | `EffectivePhasesResult` unavailable/
  invalid-selection. Refusals run before the first mutation:
  non-blueprint/unresolvable state (passthrough status), stale tuple
  (`phases[currentPhaseIndex]?.name !== phase` → name reconcile-phase),
  `snapshot.phase`/index unset, `--to` absent or ambiguous, target index not
  strictly earlier, any unfinished blueprint-mode dispatch of the active
  blueprint (`blueprintHandoffForRecord`, keys named, same as
  `enterBlueprintChecked`'s refusal shape), and an open root-sentinel
  `blueprint_call:` frame this walk called (D5).
- **D2** Record pruning scope: phase index `>= targetIndex` in the effective
  sequence (`targetSet` of names). Deletes: `skill_dispatches` and
  `attempt_records` attributed by their handoff (failed attempts deleted too —
  design's explicit override of the forward skip), `deferred_progressions`
  attributed by their `handoff_path` (unattributable kept, same as forward),
  `triage_problems`, `residue_acceptances` (phase sweep plus the orphan rule:
  acceptance whose `problem_id` resolves to no live problem is deleted),
  `hard_breaks`, `effort_failures`, `pending_verification_gates` plus the
  legacy `pending_verification_gate` singleton, `gate_runs`, and
  `checkpoint_outcomes` guarded by `sameBlueprintIdentity(o.blueprint,
  blueprint) && o.phaseIndex >= targetIndex && phases[o.phaseIndex]?.name ===
  o.phase` (index+name pins the record to this blueprint's sequence). A
  `cohort_tracker` drops when the slot covering `tracker.phases` (reconcile's
  covering-slot lookup, not raw `slotIndex`) has index >= the target slot's
  index; an earlier-slot tracker stays. `checkpoint_gate` clears
  unconditionally.
- **D3** Checkpoint re-arming: a manual target (`skill: 'manual' &&
  checkpoint: true`) arms via `armManualCheckpointGateForPhase` with the
  fresh `enteredAt`, folded into the one state.md write; a non-manual target
  arms nothing — its checkpoint stops again on the re-run's completion.
  `workflow_state`, `blocked`, `blueprint`, `blueprint_bindings`,
  `selected_extension_ids`, `extension_selection_log` are preserved (the
  frontmatter write touches only the tuple + `active_skill` blank).
- **D4** (answers the design's `Open for the plan:`) Deleted dispatches' files
  stage in `held_files` (option B), same shape as the forward path: frozen
  files → file entries, unproven roots → root entries, `replace:false`,
  reason `'commit pending at rewind'`, `commit_key:
  rewind:<key>:<record.opened_at>`, gated on `loadGitConfig().enabled`. The
  staging block is extracted into a module-private helper shared by
  `deleteBlueprintPhaseRecords` and `rewindChecked` — one code path, no drift
  between forward and backward deletion. Chosen over unstaged (C): rewind
  does not touch the worktree, so the same abandoned-output evidence exists
  and silently dropping it forks behavior the shared helper was built to keep
  identical.
- **D5** Frame refusal reads `rootSpecPath('orchestrator', 'state.md')` (the
  design's named location, never `specPath`) inside the progression callback;
  it refuses when `blueprint_call:` is non-null and the frame names this walk:
  `frame.caller_workspace === activeWorkspace()` and
  `sameBlueprintIdentity(frame.caller_blueprint, snapshot.blueprint)`.
  Unparseable/missing sentinel or a null/foreign frame does not refuse.
- **D6** `state.md` write transform: `rewriteFrontmatter` → `phase`,
  `current_phase_index` replaced (advance's regex shape), `active_skill`
  blanked and `phase_entered_at` set via `upsertProgressionField`; `enteredAt
  = Date.now()` always (a null `phaseEnteredAt` is a fresh entry, like
  reconcile), pending-checkpoint block applied for an armed manual target
  else cleared.
- **D7** `rewind-phase.ts` CLI mirrors `reconcile-phase.ts`/`enter-blueprint.ts`:
  `--to <phase>` only, `withLeaseLock(null, () => withProgression(...))`,
  usage → exit 2, refused/unavailable/invalid-selection → exit 1 stderr
  `rewind-phase: refused: <message>`, rewound → exit 0 stdout
  `rewind-phase: rewound <from> -> <to> (index <i>, entered_at <ms>)` +
  `pruned: <n>` line.
- **D8** `validate-phase-sequence.ts`: delete `PhaseResetBlock`,
  `checkPhaseResetInvariants`, the `state.phase_reset` guard inside
  `checkRevisionScope`, the `phase_reset` field on `StateFrontmatter`, and
  the phase-reset clause in `phaseRequest`'s doc surface
  (`enforcement/rules/phase-sequence.ts` header loses "contradictory
  phase_reset state"). `StateFrontmatter` gains `phase_entered_at?: number`;
  `currentPhaseDoneLogPath` additionally requires the matching handoff file's
  `statSync().mtimeMs` and the log file's `mtimeMs` to be `>=
  state.phase_entered_at` when `phase_entered_at` is a finite number —
  absent/none keeps today's admission (legacy pre-tuple states). Old evidence
  survives the scan but fails the freshness gate.
- **D9** Docs: `invoke-contract.md` — Step 0a deleted; Step 8's checked-writer
  list gains `rewind-phase.ts --to <phase>` with one line: a blueprint walk
  goes back to an earlier phase only through it (same tuple rule).
  `interaction-checkpoints.md` — the `phase_reset`/Full Phase Reset Protocol
  bullet deleted. `parallel.md:125` — tuple-writer enumeration gains
  `rewind-phase.ts`. `validate-progression-tuple.ts` — docstring and both
  refusal strings name `rewind-phase.ts`. `orchestrator.md`, `startup.md`,
  `state-and-modes.md` carry no `phase_reset`/reset text and stay untouched.
- **D10** Tuple-stale handling: rewind refuses on an index/name mismatch
  naming `reconcile-phase.ts` (same policy as the validator), rather than
  silently realigning or rewinding against a stale index.

## Read-first paths

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`enterBlueprintChecked`
  ~900, `reconcileChecked` ~1050, `deleteBlueprintPhaseRecords` ~740,
  `armManualCheckpointGateForPhase` ~205, `withProgression` ~560)
- `.claude/hooks/infrastructure/hook-state.ts` facade exports ~195-215
- `.claude/hooks/infrastructure/hook-state-core.ts` (`HookStateData` ~675,
  `SkillDispatch` ~452, `AttemptRecord` ~617, `DeferredProgression` ~385,
  `CohortTracker` ~334, `CheckpointGateState` ~51, `CheckpointOutcome` ~66,
  `FindingGate` ~116, `GateRun` ~155)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase` ~47,
  `parseEffectivePhases` ~577, `computePhaseSlots` ~621,
  `getSlotForPhaseIndex` ~654, `WorkspaceStateSnapshot` ~87)
- `.claude/hooks/infrastructure/step-commit.ts` (`applyHeldFiles` ~368),
  `step-baseline.ts` (`commitSourcesFor` ~102, `resolveStepOutputs` ~65)
- `.claude/hooks/infrastructure/walk-receipt.ts` (`blueprintHandoffForRecord` ~41),
  `blueprint-resolution.ts` (`sameBlueprintIdentity` ~361),
  `handoff.ts` (`parseHandoffFile` ~74), `paths.ts` (`rootSpecPath` ~75,
  `activeWorkspace` ~160, `workspaceSpecDir` ~204)
- `.claude/hooks/validation/validate-phase-sequence.ts`
  (`currentPhaseDoneLogPath` ~385, `checkPhaseResetInvariants` ~475,
  `validateResolvedTarget` ~560)
- `.claude/hooks/validation/validate-progression-tuple.ts`,
  `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`
- `.claude/workflow/scripts/{enter-blueprint,reconcile-phase,advance-phase}.ts`
- `.claude/workflow/orchestrator/{invoke-contract,interaction-checkpoints,
  parallel,blueprint-call,state-and-modes}.md`
- Tests: `.claude/hooks/tests/manual-phase-close.test.ts` (harness reused),
  `phase-advance-replays.test.ts` (spawned CLI), `validate-phase-sequence.test.ts`
  (done-log suite)
- Lessons consulted: `2026-09-13-leaf-artifacts-authoritative-checkout`
  (this file lives in the issues tree, not the worktree),
  `2026-09-13-bun-test-path-needs-dot-slash` (all proof commands use `./`),
  `2026-09-29-bare-blueprint-name-needs-workspace` (records seed qualified
  blueprint names), `2026-10-18-outcome-store-attempt-idempotent` (stale
  records must be pruned store-wide — D2's class list),
  `2026-09-26-bun-test-shared-process-ordering` (all runs `--isolate`).

## Waves (file/criterion checklist)

Run shape: one wave of three units — `implement: subagents` spawns workers
(waves hold >1 unit, so not serial-solo).

### Wave 1 (parallel — disjoint owned paths, no shared test resource, no ordering)

- **U1** Rewind state transition + CLI. Owns
  `.claude/hooks/infrastructure/hook-state-checkpoint.ts`,
  `.claude/hooks/infrastructure/hook-state.ts` (re-export block),
  `.claude/workflow/scripts/rewind-phase.ts` (new). Criteria: 1, 2, 4
  (state-side). Proven by `manual-phase-close.test.ts` RW1-RW9 +
  `phase-advance-replays.test.ts` rewind cli.
- **U2** Validator update. Owns
  `.claude/hooks/validation/validate-phase-sequence.ts`,
  `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` (comment),
  `.claude/hooks/validation/validate-progression-tuple.ts` (docstring+strings).
  Criteria: 3, 5 (validator half). Proven by
  `validate-phase-sequence.test.ts` cases 15-17.
- **U3** Orchestrator docs. Owns
  `.claude/workflow/orchestrator/invoke-contract.md`,
  `.claude/workflow/orchestrator/interaction-checkpoints.md`,
  `.claude/workflow/orchestrator/parallel.md`. Criteria: 5 (doc half),
  rewind guidance. Proven by the criterion-5 grep commands below.

Doc checklist (one line each, agent+human): `invoke-contract.md` — Step 0a
deleted, Step 8 writer list gains `rewind-phase.ts`; `interaction-checkpoints.md`
— `phase_reset` bullet deleted; `parallel.md` — writer enumeration gains
`rewind-phase.ts`; `validate-progression-tuple.ts` — writer strings gain
`rewind-phase.ts`. `orchestrator.md`, `startup.md`, `state-and-modes.md`,
`handoff-schema.md`: no reset/go-back text exists; unaffected.

## Criterion proofs

Proof commands use runners existing at `AKROGON_BASE`
(9ed11cb185) or one direct product invocation; the test contents are new in
this leaf's test commit.

| # | Test / file | Proof command | Boundary, state before→after, failure caught | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | `manual-phase-close.test.ts` RW1 + RW2; `phase-advance-replays.test.ts` rewind cli | `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts` and `bun test --isolate ./.claude/hooks/tests/phase-advance-replays.test.ts` | Hook-state + state.md at `p5` → `rewindChecked` → tuple at `p2` with fresh `enteredAt`, same blueprint/extensions, `validatePhaseSequence({skillName:'manual',phaseName:'p2'})` allowed; CLI exits 0/2/1 through a spawned `bun` process — catches rewind writing wrong fields, no fresh stamp, dropped extensions, wrong exit codes | seconds (replays ~20s) | `hook-state-checkpoint.ts`, `rewind-phase.ts` edits |
| 2 | `manual-phase-close.test.ts` RW3, RW4, RW9 | same first command | Every record class seeded at `p1` (kept) and `p5` (pruned) plus a w4 gate and a target-slot tracker → after rewind, `p2` manual gate armed, pending-checkpoint body present, cohort drop vs keep verified — catches over/under-pruning, missed arming, stale gate | seconds | `hook-state-checkpoint.ts` |
| 3 | `validate-phase-sequence.test.ts` cases 15-17 + `manual-phase-close.test.ts` RW5 | `bun test --isolate ./.claude/hooks/tests/validate-phase-sequence.test.ts` | Handoff/log mtimes pinned below and above `phase_entered_at` → stale pair refuses the next slot naming skips, fresh pair admits — catches stale DONE evidence admitting post-rewind | seconds | `validate-phase-sequence.ts` |
| 4 | `manual-phase-close.test.ts` RW6-RW8 (+CLI refusal in criterion 1) | same first command | Unfinished dispatch / equal-later-absent targets / open `blueprint_call` frame → `status:'refused'`, state.md bytes and hook-state unchanged — catches mutation-before-refusal, missed refusal class | seconds | `hook-state-checkpoint.ts` |
| 5 | No new test — deletion, design-recorded "no test file names `phase_reset`" | `grep -rln 'phase_reset' .claude/hooks .claude/workflow docs \| grep -v 'tests/'` → empty; `grep -n 'Step 0a\|phase_reset\|Full Phase Reset' .claude/workflow/orchestrator/invoke-contract.md .claude/workflow/orchestrator/interaction-checkpoints.md` → empty | File contents at the leaf's head; catches a surviving reader, Step 0a remnant, or dangling protocol link | seconds | validator/doc edits |

Criterion 5 note: the test files legitimately contain no `phase_reset`
literal either (the grep includes tests and must come back empty; if a test
needs to pin the absence it builds the literal by concatenation).

## Condition checks (decisions vs criterion conditions)

- **C1 "fresh `phase_entered_at`"** (D1,D6): RW1 asserts `phase_entered_at`
  strictly greater than the seeded value. Condition-case plan: at plan time
  the mechanism is absent so red is `rewindChecked is not a function` — the
  same case discriminates post-landing (a write that reuses the old stamp
  fails that assert). A state at a fresh-entry rewind with null
  `phaseEnteredAt` traces to D6's always-`Date.now()` — the greater-than
  assert cannot be weakened.
- **C1 "same blueprint and `selected_extension_ids`"** (D3): RW2 pins
  `blueprint_bindings` content + `selected_extension_ids` text unchanged —
  an upsert that dropped either field fails. Traced: `advanceFromChecked`'s
  managed-field list (which resets extensions at index-0 entry) is not
  reused; the rewind write touches only tuple+`active_skill`.
- **C2 "at and after gone, earlier kept, checkpoint stops again"** (D2,D3):
  RW3 asserts per class one early entry kept + one late entry gone
  (including a *failed* `attempt_record` and the orphan `residue_acceptance`
  rule — deleting `prob-late` or `acc-late` alone would leave the sibling
  caught by the second half of the assert), plus armed manual gate and
  pending-checkpoint body. RW4 covers the tracker keep leg. RW9 covers the
  non-manual checkpoint target (re-stops via re-run, gate null now).
- **C3 "until the target phase completes again"** (D8): cases 15/16 hold one
  file fresh and the other stale — an implementation that checks only the
  log (or only the handoff) fails one of the two; case 17 fails if the guard
  over-refuses fresh evidence; RW5 shows the refusal end-to-end on a real
  rewound state. A count-over-passing-cases proof is not used.
- **C4 "refuses, changing nothing"** (D1,D5): RW6/RW7/RW8 each snapshot
  state.md bytes before and compare after — a refusal that partially wrote
  fails bytes-equal. RW6 also asserts the unfinished record survives. RW8's
  second leg (foreign frame → rewound) fails if the frame check over-matches
  (e.g. any non-null frame).
- **C5 "no document reads or names"** (D8,D9): grep proof is existential —
  a surviving literal fails; no decision can reachably weaken it.

## Plan-time red runs (observed)

- `red-manual-phase-close` exit 1 — RW1-RW9 fail `TypeError: rewindChecked is
  not a function` (undefined through the facade); the file's 17 existing
  tests stay green. Log:
  `implementation/check-red-manual-phase-close-1794993940228-3692103.log`.
- `red-validate-phase-seq` exit 1 — cases 15, 16 fail `Expected: false /
  Received: true` (stale evidence admitted today — the discriminating red:
  the mechanism exists and passes broken work); case 17 passes. Log:
  `implementation/check-red-validate-phase-seq-1794993943799-3693310.log`.
- `red-phase-advance-replays` exit 1 — `rewind cli` fails
  `Expected: 2 / Received: 1` (`bun rewind-phase.ts` exits 1, file absent);
  the other 49 tests green. Log:
  `implementation/check-red-phase-advance-replays-1794993965703-3693997.log`.
- Baselines before the additions (all exit 0):
  `check-baseline-manual-phase-close-1794993746789-3575106.log`,
  `check-baseline-validate-phase-seq-1794993751805-3586331.log`,
  `check-baseline-phase-advance-replays-1794993774310-3588333.log`;
  `check-setup-install-1794993741803-3570225.log` (bun install).

Post-landing deliberate-break runs the implementer must record in
`implementation/report.md`: (a) revert the D8 freshness check in
`validate-phase-sequence.ts` → cases 15-16 go red, restore; (b) revert the
D5 frame refusal → RW8 leg 1 goes red, restore. These are the discriminative
reruns the plan's red cannot show while `rewindChecked` is absent.

## Test commit (landed before product code)

Three files, all test-side; the commit carries `Test-Change` trailers:

- `manual-phase-close.test.ts` — `test-rewind` fixture blueprint in
  `beforeAll`, rewind record-seeding helpers, RW1-RW9 (criteria 1, 2, 4 plus
  the cross-boundary admission half of 3).
- `validate-phase-sequence.test.ts` — cases 15-17 in `phase-sequence-done-log`
  (criterion 3's freshness boundary).
- `phase-advance-replays.test.ts` — `rewind cli` spawned-process boundary
  (usage/refusal/success exit codes + stdout).

## Notes for review

- Brief/design agreement: none conflict; the `Open for the plan:` question is
  resolved as D4 (stage).
- RW5's stale mtime relies on file mtimes surviving the in-process rewind;
  `phase_entered_at` is seeded fixed (1750000000000) so the check is
  clock-free.
- The validator freshness gate uses filesystem mtimes because log facts
  carry no timestamp field — the only evidence-boundary clock available.
- `phase_reset` frontmatter on old states becomes ignored text (never
  written); criterion 5 bans reads/names in hook and orchestrator docs only —
  `state.md` files in the wild are untouched.
- Serial-run note: `manual-phase-close.test.ts` shares the temp root across
  tests; rewind tests reseed via `resetRuntime`/`writeSentinel` per
  `beforeEach`, same as existing tests.
