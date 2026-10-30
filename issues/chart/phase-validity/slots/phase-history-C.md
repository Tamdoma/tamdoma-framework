# Blind notes, slot C: phase-history (Q1-Q4)

Evidence tiers used below: E1 = live framework source read at HEAD 4561e7959c, 2026-10-29. E2 = field report in INTAKE.md, unverified, consumer release 7427df8. E3 = prior chart decision carried in the fork file.

## Q1. What a refused dispatch leaves behind

### Pick

Delete the `recordHardBreak('contract-input', ...)` call in `handoff-schema.ts` `refuse()` for every refusal code. Keep `pushBlock`, which already writes the block-ledger line. A refusal runs nothing, so there is no broken work for a rerun to replace. The hard-break contract only makes sense for work that started and broke. The dispatcher gets the block message at dispatch time and must fix the handoff before anything can run, so no silent loss needs a phase-level blocker.

Cost: one call deleted. Readers must also ignore already-recorded `contract-input` breaks, or walks already stalled stay stalled. `triageRefusals` already skips `fact.boundary === 'effort'`, so skipping `contract-input` there and in `problemBlocking` follows an existing shape. Q3 then deletes the stored facts when their phase leaves.

### Rejected

1. Keep the break, clear it when the phase's assigned skill completes clean. Adds a new clearing rule to keep a record that has no use. It also leaves the phase blocked between the refusal and that completion for no reason.
2. Exempt only `skill-not-allowed-in-phase`. The same trap stays armed for every other refusal whose replacement run can never happen, such as a missing or deleted handoff where `factSkill` reads null. A code list is form over function.
3. Let the operator accept a hard-break. Adds an answer path and an operator round to bless an event where nothing ran. The workaround in #486 (hand-editing `retired_at`) shows this path would get used as a bypass, not as judgment.

### Evidence

- E1, `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` refuse helper, 2026-10-29: every refusal both `pushBlock`s and records a `contract-input` break with the handoff's own phase. This is the only `recordHardBreak` call in admission. The only other production caller is `skill-completion.ts` (`context-delivery`, a dispatch that did open).
- E1, `residue-triage.ts` `hardBreakReplaced`, 2026-10-29: a cross-window replacement needs a later completed dispatch with the same skill, phase, blueprint and units, read from handoff files on disk. A skill barred from the phase, or a deleted handoff file, makes replacement impossible by construction.
- E1, `hook-logger.ts`, 2026-10-29: `pushBlock` already appends to the block ledger, so deleting the break loses no record of the refusal.
- E2, #486 in INTAKE.md: a passing gate close was refused only by this break, and the walk moved again only after a hand edit to hook state.

### Pitfalls

- P1: already-recorded contract-input breaks still block stalled walks. Removed by the reader skip named in the pick, plus Q3 deletion at phase leave.
- P2: a genuinely bad handoff for the assigned skill loses its phase-level forcing function. Removed by the admission block itself: the skill cannot run until the handoff is fixed, and the phase cannot close without its gate evidence.
- P3: tests assert the recording exists. Removed by updating those tests to assert the ledger line and no break, in the same leaf.

### Unasked question

Does any reader use the block ledger today to spot repeated refusals of the same kind? If not, the ledger is write-only and the refusal pattern that produced #486 stays invisible until the next field report.

## Q2. What happens to a closed phase's residue

### Pick

A closed phase's residue is history by reading. A triage problem blocks admission or close only while its phase sits in the current slot. Implement inside the existing single disposition rule: in `residueDisposition`, an accepted problem whose phase is outside `fresh.currentSlotPhases` returns accepted-current without the artifact, bindings-sha or `bindingsCurrent` re-checks, and `verification-gate-failure.ts` skips findings and checker problems whose phase is outside the current slot. No write, no migration, and walks already stalled by #492 free on their next dispatch.

Reason: phase close is the judgment point. `advance-phase.ts` already runs `triageRefusals` for the closing phase at close time. Re-judging that phase forever against artifacts that later phases are prescribed to change creates a block whose only named recovery, rerun the owning skill in its phase, is illegal once the walk has advanced. The entry-time check in `residueDisposition` is already scoped to the current slot for exactly this reason, with the comment that an accepted phase-A problem keeps admitting in B. The bindings checks defeat that stated intent. Generalizing the slot scope removes the special case instead of adding a re-bind mechanism.

Cost: a later phase could break a closed phase's artifact and no residue reader reports it. That regression belongs to the later phase's own gates, which check the current build. The accepted complaint was already judged good enough once.

### Rejected

1. Retire residue at close. A write that does not free already-stalled walks, and it records acceptance as retirement, which the 2026-10-06 decision forbids. Rejected in 2026-10-21 for the same two reasons.
2. Repair records re-bind acceptances, with the affected checks rerun. New mechanism, new code, and rerun cost in time and money on every prescribed rebuild. A rerun can also raise new findings against a closed phase that no legal dispatch can then address, recreating the trap one level down.
3. The prescribed lane re-binds dist-bound acceptances on rebuild. Covers only the build binding. #493 shows a manifest rewrite voids acceptances the same way, so this buys a special case and keeps the class.

### Evidence

- E1, `residue-triage.ts` `residueDisposition`, 2026-10-29: the `entered_at` void applies only when the problem's phase is in the current slot, then `artifactCurrent`, bindings-sha and `bindingsCurrent` (including `buildCurrent`) apply in every phase.
- E1, `verification-gate-failure.ts`, 2026-10-29: both the pending-findings branch and the unmatched checker-problem sweep block every Skill dispatch on any phase's non-accepted-current problem, with same-skill same-phase rerun as the only admission.
- E1, `advance-phase.ts` `triageRefusals`, 2026-10-29: close already checks only `problem.phase === from`, so close-time judgment is already phase-scoped. Admission is the reader that is not.
- E2, #492 and #493 in INTAKE.md: a prescribed repair rebuild and a `batch-lane.ts sync` manifest rewrite each voided closed-phase acceptances and blocked all dispatches, with re-recording the same operator answers changing nothing.
- E3, 2026-10-21 Taken in Carries: the every-phase bindings check was kept when a bindings change after close "has not been observed". #492 and #493 are that observation, twice.

### Pitfalls

- P1: when the current slot is unknown, everything could read as out of slot and nothing would block. Removed by mirroring the existing rule: absent `currentSlotPhases` means treat the problem as in slot and run the full checks.
- P2: a walk re-enters the phase later. Removed by reading instead of writing: once the phase is back in the current slot, the full checks apply again with no state to undo.
- P3: an unaccepted closed-phase problem (a close that should not have passed) also stops blocking. Accepted as part of the pick: blocking forever with no legal rerun fixes nothing. Reporting readers still show the problem and its disposition.
- P4: parallel slots hold several phases at once. Removed by using the existing slot set from `readResidueFreshness`, which already carries every phase in the slot.

### Unasked question

What owns a checker problem recorded after its phase has closed, for example from a late gate run under the hook-budget gate-runner? History by reading makes it report-only from birth. If that is wrong, the fork needs a rule for late findings, not for closed-phase residue in general.

## Q3. How long hot state keeps attempt records and closed-phase residue

### Pick

Drop a blueprint phase's `attempt_records`, triage problems, hard-break facts and residue acceptances when the phase leaves the slot, in the mutation that already advances the walk. Records with no blueprint phase fall under the existing one-hour TTL horizon, applied to `attempt_records` itself in the existing prune pass.

Reason: every functional reader needs these records only while the phase is open. Close proof is read before the advance writes. After Q2, closed-phase residue blocks nothing, so keeping it in the file every hook mutation parses and rewrites buys nothing. The growth event today is phase close itself: `deleteBlueprintPhaseRecords` preserves each closing phase's dispatches into append-only `attempt_records`. Replacing preserve-on-leave with delete-on-leave bounds hot state by the open phases plus one TTL window, with no new file and no new reader.

Cost: post-close diagnosis loses the in-state copy. The handoff files, logs and block ledger remain on disk. Three diagnostic readers (replay outcome, design-step elapsed time, recheck's archived-attempt wording) must be checked in the leaf and, where they only read within an open phase, left unchanged.

### Rejected

1. Move history to a cold append-only file outside hook state. A new storage format plus migration of roughly seven readers, to preserve data no reader needs after close. The cold file also grows without bound, just somewhere cheaper. Adding over removing.
2. A count cap on `attempt_records`. An invented number. A long parallelizable phase legitimately accumulates attempts across rounds, and evicting the oldest can delete proof a later close needs. The bound should be the phase lifetime, which the system already knows.

### Evidence

- E1, `hook-state-tracking.ts` `preserveAttemptRecord`, 2026-10-29: copies a dispatch, with admission baseline and terminal snapshot, into append-only `state.attempt_records` on replacement, TTL prune and host denial. Nothing ever deletes from `attempt_records`. The one-hour `DECLARED_OUTPUT_WINDOW_TTL_MS` prunes `skill_dispatches` into `attempt_records`, not out of state.
- E1, `hook-state-checkpoint.ts` `deleteBlueprintPhaseRecords`, 2026-10-29: on phase advance it preserves the leaving phase's dispatch records into `attempt_records` and deletes only the hot entries. Triage problems and acceptances are untouched at close.
- E1, readers, 2026-10-29: `step-commit.ts` `resolveRetryTransfers` reads attempts of the same window for a retry inside the phase. `run-satellite-live-replay.ts` `dispatchOutcome` and `record-design-step.ts` (run "after each returned dispatch" per its skill) read outcome and elapsed time during the phase. `recheck-completion.ts` reads presence only to word a refusal.
- E1, `hook-state-core.ts`, 2026-10-29: every mutation rewrites the whole state with `JSON.stringify(state, null, 2)`, so retained history is paid on every hook write.
- E2, #476 via the fork file: `.hook-state.json` reached 10.6 MB.

### Pitfalls

- P1: a named reader turns out to need an attempt after its phase leaves (live replay across a phase boundary is the candidate). Removed by a leaf step that greps every `attempt_records` reader, proves its read window, and covers it with the existing close-attempt-records, replay and design-step tests before deletion lands. If one reader truly needs post-close data, that reader's two fields are the whole justification for a cold copy, and the leaf should come back rather than keep everything.
- P2: deletion at leave races a cohort slot where a sibling phase is still open. Removed by deleting per phase name when that phase leaves, the same key `deleteBlueprintPhaseRecords` already matches on, not per slot.
- P3: a phase that never closes (abandoned walk) keeps its records. Bounded by the walk's workspace lifetime, and the TTL arm covers records with no blueprint phase. An abandoned walk's state file is deleted with its workspace, not pruned record by record.

### Unasked question

What bounds the other hot-state maps that are not attempt records or triage problems, such as completion notices and pending gates for non-blueprint work? This fork bounds the two named classes. If a third map grows the same way, the 10.6 MB file returns by another route.

## Q4. How a `parallelizable` + `repairs_with` phase closes

### Pick

Remove `parallelizable: true` from `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md`, make a phase declaring both flags an invalid blueprint, and delete the dual-flag branches in `advance-phase.ts` `decide`. After an empty-repairs pass the phase closes the way every other `repairs_with` gate phase closes: `advance-phase.ts --from development-render-verify --gate-handoff <passing test-verify handoff>`, no manifest.

Reason: the manifest rule proves batch unit coverage. `test-verify` owns no manifest and produces no unit outcomes, so the rule can only be satisfied by rerunning the generation batches of an earlier phase. That is the whole cost reported in #493: an 18-page generation round with no intended changes, after every shared-component repair. Two live blueprints already run this exact phase with `repairs_with` only, so the simpler shape is proven in production, not proposed. Making the pair invalid removes the class: a phase either executes units against a manifest or gates with a repair lane. It does not do both.

Cost: a consumer blueprint someone hand-edited to declare both now refuses at load with a message naming the fix, instead of stalling at close. That is the same failure moved earlier and made readable.

### Rejected

1. Remove only the two flags. Leaves the dual-flag branches in `decide` and the trap armed for the next blueprint author. The flags arrived by copy-paste in two blueprints already, which is how the third would arrive.
2. Repair records satisfy manifest coverage. Teaches the coverage evaluator to accept repair batches as generation proof, weakening what coverage means for real batch phases, and it still fails #493's case: a shared-component repair invalidates the recorded revisions of pages the repair never touched, so those units read unfinished either way.

### Evidence

- E1, the three website blueprints, 2026-10-29: `national-brand-website.md` and `ecommerce-website.md` declare `parallelizable: true` plus `repairs_with: dev-assemble-batch` on `development-render-verify` (skill `test-verify`). `local-business-website.md`, and `advertising-landing-page.md` in landing-pages, declare the same phase and skill with `repairs_with` only.
- E1, `advance-phase.ts` `decide` and `checkManifestRule`, 2026-10-29: both flags demand `--manifest`, and the manifest must match a generation (non-repair) record's `inputs.manifest_path`. No `test-verify` handoff carries one.
- E1, `posttool-core.ts`, 2026-10-29: `parallelizable` and `repairs_with` each independently stop the hook from auto-advancing the phase. Removing `parallelizable` changes nothing about auto-advance, because `repairs_with` still returns the repairs status.
- E2, #493 in INTAKE.md: after a passing empty-repairs run, close demanded a manifest, then full unit coverage, then an 18-page generation round with no intended page changes.
- E3, fork file: the phase flag predates `repairs_with` (2026-09-13) and `test-verify` declares no `unit_execution`, so the flag never had a unit lane to point at.

### Pitfalls

- P1: an in-flight walk on an old release still carries the dual-flag blueprint until it updates. Not removable from framework source. The updated blueprint plus the invalid-pair rule means the stall ends at update instead of repeating per repair.
- P2: the invalid-pair check lands in a loader some path bypasses, so a dual-flag phase still reaches `decide`. Removed by putting the check where effective phases are resolved (`parseEffectivePhases`, which already returns `invalid-selection` failures that `advance-phase.ts` refuses on) and by a blueprint test over every shipped blueprint.
- P3: some other shipped blueprint declares both flags on a different phase. Removed by the same shipped-blueprint sweep in the leaf, before the check turns on.

### Unasked question

Should blueprint validation also refuse `parallelizable: true` on any phase whose skill declares no `unit_execution`, dual-flag or not? The root mismatch in #493 is a phase claiming a unit lane its skill does not have. The dual-flag rule closes the reported case. The wider rule closes the class, at the price of coupling blueprint validation to the skill registry.
