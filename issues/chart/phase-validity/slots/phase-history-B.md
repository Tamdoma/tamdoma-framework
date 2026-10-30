# Phase history: blind notes, slot B

Inspected 2026-10-29 at `4561e7959c8530d6afbb64efd35ec554e64ed151`. No other slot's file in this chart was read. These are recommendations, not recorded operator decisions. No implementation or measurement was performed.

## Q1. What should a refused Skill dispatch leave behind?

### Pick, reason and cost

**D1: keep the admission refusal and block ledger, remove the phase-blocking hard-break recording for every handoff-schema refusal.** Admission already prevents invalid inputs from running. A second obligation requiring the refused dispatch to complete adds no protection and can have no legal resolution.

Include existing stalls: the current producer's recorded `contract-input` facts must become refusal history rather than close obligations. A source-only deletion fixes new calls but leaves #486 blocked. Use the structured boundary attribution, not the message text or continued existence of the handoff. The inspected production source has exactly one `contract-input` producer, `handoff-schema.ts`. Keep execution, context-delivery and effort breaks.

Cost: delete the recording/import, account for already-persisted refusal facts in the shared blocking path, and verify both new refusal and existing-stall cases. No replacement completion detector or new acceptance route.

### Rejected options

- **O1: clear the break after the assigned skill passes.** This connects two different dispatches and requires replacement rules for something that never executed. The admission block already prevents the failure.
- **O2: exempt only `skill-not-allowed-in-phase`.** Missing, malformed and invalid handoffs also never ran. This preserves the same problem for other refusal codes.
- **O3: remove all refusal evidence.** The block ledger already supplies the audit trail. Keep it.

### Evidence, tier, source and date

- **E1, operator-provided reports and values, 2026-10-29:** INTAKE #486 records a refused wrong-skill dispatch, deleted handoff and passing legitimate gate, followed by a permanent close block. The operator asks to remove redundant machinery.
- **E2, primary repository code, inspected 2026-10-29:** `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:61-71` combines `pushBlock` with `recordHardBreak`; all refusal cases use it. `.claude/hooks/infrastructure/hook-logger.ts:260-264` records blocking exits in the ledger, and `:289-292` emits and collects the structured diagnostic.
- **E2, same date:** `residue-triage.ts:224-228` prohibits accepting hard breaks. `hardBreakReplaced` at `:654-717` requires completion and matching work, with a missing handoff preventing cross-window replacement. `advance-phase.ts:744-771` still blocks on the stored problem. Production-call search found no other `contract-input` writer.

### Pitfalls and what removes them

- **R1: existing consumers stay trapped after updating.** Exclude the already-recorded admission obligation through the same blocking policy used by close and reports. Check a fixture with the refused handoff absent.
- **R2: real execution failures disappear.** Limit this change to admission-created contract-input facts. Prove an execution break still refuses close.
- **R3: diagnostics disappear with the redundant state write.** Retain `pushBlock` and the ledger exit path and check that the refusal is still recorded.

### Questions missing from the fork

None. Healing already-persisted #486 state is part of D1, not optional migration work.

## Q2. What happens to residue after phase close?

### Pick, reason and cost

**D2: a successfully closed phase's residue becomes history and loses its runtime veto.** Derive this in the shared blocking policy before doing artifact/build freshness work. Keep acceptance recorded as acceptance of that occurrence, never as a passing checker result or a newly current acceptance of changed bytes.

This explicitly supersedes the 2026-10-21 choice that bound-artifact changes continue blocking in every phase. #492 supplies the previously unobserved failure: a required later repair changes the build, and the only offered recovery is prohibited by phase admission. Rebinding the earlier acceptance would also misstate what the operator accepted.

Apply the rule to pending findings, checker problems, leftovers, hard-break obligations and phase-attributed effort vetoes. Filtering only the checker loop leaves other ways to reproduce the same deadlock. All obligations of an open phase retain their present freshness and close requirements. New downstream findings remain new obligations.

Use checked phase/entry identity and cohort completion to identify closed work. Mere inequality with the current phase string is insufficient. In a cohort, a completed member is closed while its siblings remain open. Unknown scope and direct-mode failures are not evidence of successful phase close. On re-entry, require fresh work and fresh acceptance for that entry. Cold history must not become a veto again merely because the phase name recurs.

Cost: one shared liveness decision used by every blocking reader, updates to readers that bypass it, and coverage for cohorts, re-entry and unknown/direct scope. A read-time rule frees existing #492 stalls without rewriting operator answers.

### Rejected options

- **O4: write retirement only when advancing.** Does not heal already-stalled walks. It also conflates closure with the existing retirement event, which means a later run replaced a finding.
- **O5: repair records rerun affected earlier checks and rebind acceptance.** Requires dependency mapping, extra checker execution and authority over closed phases. A repair record proves the repair attempt, not continued operator approval of an earlier finding on different bytes.
- **O6: restamp dist-bound acceptances whenever the prescribed lane rebuilds.** Converts an old answer into approval of uninspected changes. It also misses manifest and other artifact bindings.
- **O7: filter only Skill admission.** Close, effort reconciliation and reports can retain contradictory blocking judgments.

### Evidence, tier, source and date

- **E1, operator-provided report, 2026-10-29:** INTAKE #492 identifies accepted finalize findings becoming void after the prescribed render-repair rebuild. Re-recording the answers does not change the old build bindings. #493 supplies the analogous manifest-hash change.
- **E2, primary repository code, inspected 2026-10-29:** `residue-triage.ts:459-493` checks artifacts and bindings for every accepted problem, and returns hard-break before acceptance logic. `verification-gate-failure.ts:55-99` reads all pending findings and checker problems. Its effort-failure branch at `:102` onward independently scans mismatches. `recheck-completion.ts:576-585` rejects completion replay when its phase is no longer current.
- **E2, same date:** `readResidueFreshness`, `residue-triage.ts:88`, already derives the execution slot. `advance-phase.ts:893-920` records completed cohort members before leaving the whole slot. `problemBlocking`, `residue-triage.ts:725-736`, is an existing shared policy surface, but several readers directly call `residueDisposition` instead.
- **E1, recorded decisions, read 2026-10-29:** `phase-outcomes/forks/accepted-residue.md`, Taken, requires operator-per-occurrence acceptance and distinguishes acceptance from pass/retirement. `accepted-residue-phase/forks/fix-location.md`, Taken, deliberately preserves the cross-phase artifact veto. D2 changes that latter policy and must be recorded as such.

### Pitfalls and what removes them

- **R4: every noncurrent phase, including unresolved direct work, is silently forgiven.** Establish closed identity from the effective walk and completion state. Do not interpret missing phase context as an empty set of obligations.
- **R5: a closed cohort member blocks its still-open sibling after a rebuild.** Exclude completed members using `cohort_tracker.completed`, while preserving siblings' obligations until their own close.
- **R6: re-entry revives or reuses old decisions.** Scope runtime residue to the current entry and do not reload cold history into the active obligation set.
- **R7: closing a phase silently disables later validation.** Preserve downstream gates and their new findings. D2 changes the lifetime of a recorded occurrence, not which later checks run.

### Questions missing from the fork

**Q5:** Does “closed” include a cohort member that has completed before its slot advances? My answer is yes. Record this explicitly, along with the completed-walk case, so the implementation does not equate closed with “outside the current slot.”

## Q3. How long does hot state keep attempts and residue?

### Pick, reason and cost

**D3: retain evidence needed by open work in hot state, and move closed history into one cold append-only file.** Evict a phase entry's attempts and residue when its close succeeds, including the final phase. For cohorts, retain anything an open sibling still needs, then evict it when that dependency ends. Retain active retry baselines and terminal snapshots until ownership and close checks have consumed them.

Apply the existing one-hour horizon explicitly to terminal history without a blueprint phase, rather than TTL-pruning a live dispatch only to copy it into an immortal `attempt_records` map. TTL must not erase an unresolved direct-mode failure or evidence still required by live recovery. Those are active work, not historical retention.

The cold file preserves the existing post-close replay/timing reads and operator decisions. Admission and active close do not read or merge it. Active replacement and retry-ownership readers continue using hot state. Historical CLI readers consult cold history explicitly. Give archived entries a stable attempt/entry identity and preserve original verdicts and timestamps.

This bounds historical data in hot state by work lifetime, not total project age. It does **not** impose a fixed byte or count limit on a phase that never closes. Do not claim that it alone guarantees an 8-second admission budget.

Cost: one archive writer/reader, removal of evicted hot entries, updates to the two genuine historical consumers, and an outside-hook migration for existing accumulated state. Archive successfully before deleting the hot source. Repeated archive rows after an interrupted transition can be recognized by identity. A failed archive must surface and retain the source, not silently lose history. Keep migration and whole-history scans outside hook execution.

### Rejected options

- **O8: drop every closed-phase record without a replacement.** Existing replay and elapsed-time readers require some post-close history. It also loses operator acceptance evidence, whose complete contents are not supplied by the block ledger.
- **O9: keep every attempt in `.hook-state.json`.** Every later mutation pays again to parse and rewrite old baselines and snapshots.
- **O10: a count cap.** Evicts by volume rather than dependency. It can discard the one predecessor a current retry needs while retaining unrelated newer entries.
- **O11: put all attempts only in the cold file and make every existing reader load it.** Moves the growing scan into replacement and ownership checks. Keep current-work evidence hot.

### Evidence, tier, source and date

- **E1, assigned scope, recorded 2026-10-29:** `hook-budget/forks/hook-work.md`, Taken Q2, assigns historical attempt retention here. Its three open leaf designs explicitly exclude it. Their transcript and gate-run changes should keep their own independent scope.
- **E2, primary repository code, inspected 2026-10-29:** `hook-state-tracking.ts:401-448` appends baseline, terminal snapshot and work identity to `attempt_records`. `:451-469` TTL-prunes live records by first preserving them. `:55` sets `DECLARED_OUTPUT_WINDOW_TTL_MS = 3_600_000`. There is no attempt-history prune in that path.
- **E2, same date:** `hook-state-checkpoint.ts:723-742` copies departing dispatches into history rather than deleting the history. `advance-phase.ts:923-927` and checkpoint transition `hook-state-checkpoint.ts:462-464` skip dispatch cleanup on transition to `completed`, so final-phase handling needs explicit coverage.
- **E2, same date:** `step-commit.ts:99-189` uses predecessor baselines, snapshots, identity and verified units for retry ownership. `residue-triage.ts:704-715` and `advance-phase.ts:244-278` use preserved attempts for replacement proofs. These readers justify keeping active evidence.
- **E2, same date:** `run-satellite-live-replay.ts:730-752` reads archived outcomes after the live record disappears. `record-design-step.ts:96-106` derives elapsed time from attempt history. `recheck-completion.ts:162-179` uses history only to improve an archived-attempt refusal, not to replay it. These consumers have different needs and must not all inherit an unbounded hot-state requirement.

### Pitfalls and what removes them

- **R8: pruning breaks a retry's ownership proof or changes held files into committable files.** Preserve required predecessor evidence through freeze/close. Verify the existing retry-ownership behaviors before and after eviction.
- **R9: archive failure or an interrupted close loses the only record.** Archive before eviction, preserve stable identity and leave the source on write failure. Do not add silent success or an in-hook archive rebuild.
- **R10: upgrade still parses a 10.6 MB legacy state indefinitely.** Supply explicit outside-hook migration, with archive/read-back and retained active evidence. Runtime cleanup alone does not clean old finished phases that never close again.
- **R11: storage relocation reintroduces admission growth.** Keep archive reads out of admission and out of the active replacement scans. Verify that increasing closed history leaves the active input set unchanged.

### Questions missing from the fork

**Q6:** Is a strict maximum for a never-ending open phase required? My answer is no for this fork. D3 removes historical growth. A hard cap on active evidence would need a separate decision about which live proof may be discarded, and none of the inspected contracts supplies that permission.

## Q4. How should a dual-close phase close?

### Pick, reason and cost

**D4: remove `parallelizable` from the two `development-render-verify` declarations, make the unsupported combination with `repairs_with` invalid at the blueprint contract boundary, and remove logic used exclusively for dual close.** This verifier owns acceptance through a fresh, completed gate run and its bound empty repair envelope. The repair worker's ability to batch does not make the verifier a manifest-producing generation phase.

Use the existing blueprint validation mechanism to reject the incompatible declaration. Do not silently drop the phase during normalization. No parallelizability field or unit-output protocol belongs on `test-verify` to satisfy this accidental contract.

Cost: two declaration edits, a functional compatibility rule in existing validation and removal of the dual-specific requirement/tests. Keep ordinary generation manifest coverage, repair-batch execution and the existing gate-close rules.

### Rejected options

- **O12: remove only the two flags.** Fixes these sites but leaves an unsupported combination and its close branches available to recreate the problem.
- **O13: make repair records satisfy generation coverage.** Changes what manifest completion proves and expands retry/revision rules to compensate for a verifier that never owned generation coverage.
- **O14: rerun all page-assembly batches.** Pays for unrelated work and can trigger another build/acceptance cycle. The fresh render acceptance is the intended close artifact.

### Evidence, tier, source and date

- **E1, operator-provided report, 2026-10-29:** INTAKE #493 reports empty repairs after shared-component repair, followed by the extra manifest requirement and all 18 units appearing unfinished.
- **E2, primary repository declarations, inspected 2026-10-29:** `national-brand-website.md:196-208` and the equivalent `ecommerce-website.md` phase declare both flags. The equivalent local-business phase has `repairs_with` alone. `test-verify/SKILL.md` frontmatter declares neither `parallelizable` nor `unit_execution`.
- **E2, primary code, same date:** `advance-phase.ts:837-847` requires both arguments for dual phases. `checkManifestRule`, `:449-481`, requires a non-repair admitted record naming the manifest plus current generation coverage. `checkGateRule`, `:521-602`, already validates latest admission, completion, supersession, gate-bound repairs and empty active repairs. `phase-actor.ts:301-322` currently normalizes the flags independently without rejecting their combination.
- **E2, process contract, same date:** `workflow/orchestrator/parallel.md`, Repair Lane, `:190-199`, says acceptance is a fresh check with `repairs: []` closed using `--gate-handoff`, and repairs rerun only flagged parts. Existing `phase-advance-decisions.test.ts:704` and `:1033` deliberately test dual-close support, so declaration-only changes leave that supported contract behind.

### Pitfalls and what removes them

- **R12: the new validation silently removes a malformed phase.** Report an invalid blueprint through the existing contract-error route. Keep phase positions intact until correction.
- **R13: deletion weakens genuine batch coverage.** Remove only branches exclusive to the incompatible combination. Keep manifest checks for generation phases and verify an incomplete generation manifest still refuses.
- **R14: an old or nonempty repair envelope closes the verifier.** Preserve `checkGateRule` and verify stale-bound and nonempty envelopes still refuse, while a fresh empty one closes without manifest generation.

### Questions missing from the fork

None. Gate acceptance and generation coverage already have separate producers and proofs. The faulty declaration combined them.
