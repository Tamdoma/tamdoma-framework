# Design: walk-rewind

## Binding decisions, verbatim

### Signposts (issues/chart/installed-site-recovery/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Recovery shape (issues/chart/installed-site-recovery/forks/recovery-shape.md, Taken and correction 2026-11-18)

A's picks under full autopilot, not operator words.

- 4a, rewind part: #678 `rewind-phase.ts --to <phase>` under `withProgression`, keeps blueprint, `selected_extension_ids` and bindings, fresh `phase_entered_at`, prunes dispatch records at and after the target, re-arms checkpoints, refuses with unfinished dispatches or across an active frame; `phase_reset` readers, `invoke-contract.md` Step 0a and the dangling `interaction-checkpoints.md` link deleted. No dissent.
- Findings carried: `hook-state-checkpoint.ts` raises `ENTRY_PHASE_NOT_DECLARED` and resets `selected_extension_ids` to `[]` on re-entry from index 0; an earlier-phase dispatch is admitted as "Returning to phase" (`validate-phase-sequence.ts`) but its completion cannot move the tuple (`posttool-core.ts`) (D).

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug. Criterion 5 is a deletion of readers with no test of their own (no test file names `phase_reset`, D); criterion 1 is the case that catches a walk that cannot go back.

## Leaf architecture

Owned:
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: a new `rewindChecked` beside `enterBlueprintChecked` and `reconcileChecked`, using the module's private helpers (`upsertProgressionField`, `armManualCheckpointGateForPhase`, the pending-checkpoint helpers); re-exported from `.claude/hooks/infrastructure/hook-state.ts` (C,D,E). It deletes, for phase index at or after the target, `skill_dispatches`, `attempt_records` (failed ones too), `deferred_progressions`, `triage_problems`, `residue_acceptances`, `hard_breaks`, `effort_failures`, `pending_verification_gates`, `gate_runs` and `checkpoint_outcomes`, drops `cohort_tracker` at or after the target slot, clears `checkpoint_gate`, and arms the manual checkpoint gate when the target is a manual checkpoint phase (C,D). It does not reuse the retention predicate of `deleteBlueprintPhaseRecords`, which keeps the target slot and drops the rest (B). `Open for the plan:` whether the deleted dispatches' files are staged in `held_files` as forward cleanup does (B) or left unstaged (C).
- New `.claude/workflow/scripts/rewind-phase.ts`, a thin CLI like `enter-blueprint.ts` and `reconcile-phase.ts`, under `withProgression` and `withLeaseLock`.
- `.claude/hooks/validation/validate-phase-sequence.ts`: the `phase_reset` reads, and the next-slot admission that accepts an old handoff and log, which requires evidence from after the current `phase_entered_at` (B).
- `.claude/hooks/validation/validate-progression-tuple.ts`: the operator-facing list of checked tuple writers names `rewind-phase.ts` (B).
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`: the `phase_reset` mention.
- `.claude/workflow/orchestrator/invoke-contract.md` Step 0a; `.claude/workflow/orchestrator/interaction-checkpoints.md` the Full Phase Reset Protocol link; the orchestrator text that tells the agent how to go back, naming `rewind-phase.ts`.
- Cases beside the existing progression tests (`phase-advance-replays.test.ts`, `validate-phase-sequence.test.ts`).

Consumers of the changed state:
- `advance-phase.ts`, `reconcile-phase.ts`, `enter-blueprint.ts` read the tuple and the records listed above; after pruning they see the state a first entry into the target phase leaves.
- The frame record is `blueprint_call:` on the root sentinel `rootSpecPath('orchestrator', 'state.md')` (`.claude/workflow/orchestrator/blueprint-call.md`), not the workspace state file; no hook reads it today (C).

Excluded:
- Rewinding into another blueprint, partial resets inside a phase, and the accepted-residue close (leaf `accepted-residue-close`).
