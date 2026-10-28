# Design: unrun-checkpoint-skip

## Binding decisions, verbatim

### Progression (issues/chart/progression-evidence/forks/progression.md, `## Taken`; A's autopilot picks, not operator words)

**Q4 (A's pick, A,B agree).** On SKIP only, when no live gate exists, `resolveGateTransition` derives a transient target from the locked snapshot: the current effective phase must be `checkpoint: true`, bound to its blueprint, index, phase, skill and `phase_entered_at`; then the same checked skip transition runs (`approval_required` refuses, phase match, skipped outcome recorded, advance once, next gate armed). Nothing is persisted as awaiting approval. The no-gate veto is removed from `handleCheckpointOverride` and from `resolveCheckpointGate` for skip; a present gate keeps its stopped, stale and entry refusals; APPROVE with no gate stays refused and arms nothing; the existing `deliverableRefusal` call stays. A running dispatch of the skipped phase later meets the existing stale-phase-completion refusal. Rejected: arming every checkpoint on entry (approval of unfinished work), hand edits or `skipped_phases` (bypass the checked transition), a separate skip script or persisted temporary gate (duplicate policy, stale gate), no-gate as a success no-op (reports success while blocked).

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1-Q3, Q5 (owned by pruned-child-terminal, verify-fail-blocks, worker-identity-replace, analytics-record-update). No change to when gates arm.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: proof is the hooks suite's own tests driving the real UserPromptSubmit control and `resolveCheckpointGate` in the existing sandbox harness, as `.claude/hooks/tests/checkpoint-skip.test.ts` does; its no-gate refusal expectation for a valid unrun checkpoint is deleted as outdated, with the reason, while the invalid and non-checkpoint refusals stay. Criterion 2's refusals are consequential negatives written at charting. The criterion-1 test fails before the change. A deliberate break (deriving a target for a non-checkpoint phase) must turn criterion 2 red. Criterion 5 is a doc edit with no test. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/hooks/userprompt/userprompt-controls.ts` (`handleCheckpointOverride`), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`resolveCheckpointGate` early return for skip, `resolveGateTransition` transient target), `.claude/workflow/orchestrator/interaction-checkpoints.md` and `.claude/workflow/orchestrator/invoke-contract.md` (SKIP lines), their tests.

- Transient target: built inside `resolveGateTransition`'s `withProgression` from `parseEffectivePhases` and the snapshot (`blueprint`, `currentPhaseIndex`, `phase`, the phase's `skill`, `phase_entered_at = snapshot.phaseEnteredAt`, `scope: null`), never written to `state.checkpoint_gate`. Only the `skipped` outcome takes this path.
- `handleCheckpointOverride` currently calls `deliverableRefusal(gate, ...)` before resolving; with no gate it calls it with the transient target's blueprint, phase and skill. With no completed dispatch, `deliverableRefusal` reads only recorded problems. Open for the plan: whether the prompt handler gets the target from a read-only resolver or from the transition's result, so the check and the transition read one snapshot.
- Consumers: `checkpoint_outcomes` records (skipped outcome bound to the phase entry), next-gate arming in `resolveGateTransition`, the photo/video intake checks inside it (they still apply on the intake phase).
- Unchanged: `armManualCheckpointGateForPhase`, posttool completion arming, approval, RESUME.
