# Design: phase-aware-acceptance

## Binding decisions, verbatim

### Where the fix lives (issues/chart/accepted-residue-phase/forks/fix-location.md)

A's pick under autopilot, 2026-10-21: 1a, phase-aware freshness inside `residueDisposition`. The entry-time void applies only when the problem's phase belongs to the current entry (identity below). Artifact, bindings-sha and bindings-current checks keep applying in every phase, so a later change to a bound artifact still voids the acceptance and blocks, per the recorded decision. "Re-entry" means re-entry of the problem's own phase or slot.

Reason: one shared check fixes every reader and every close path at once, writes no state, heals walks already stalled by the timestamp mismatch alone, and keeps "acceptance is never recorded as retirement".

Foreclosed: retire on successful close; Skill-rule-only filter; restamping `entered_at` on advance; retiring at acceptance time.

Binding consequences: unaccepted old-phase checker problems still block; re-entry of the accepted phase at a new entry still voids; a null-stamped acceptance under a known entry stays void for its own phase; callers passing `{ phaseEnteredAt }` without a phase set keep today's time-only rule.

Carried recorded decision (issues/chart/phase-outcomes/forks/accepted-residue.md Taken, 2026-10-06): "a changed artifact or re-entry voids it"; "one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement".

### What counts as the current entry's phase (issues/chart/accepted-residue-phase/forks/slot-identity.md)

A's pick under autopilot, 2026-10-21: 1a, the current slot's phase-name set, derived from the effective phase resolution and `computePhaseSlots`/`getSlotForPhaseIndex` at the same read `readResidueFreshness` already makes. When the slot cannot be derived cleanly, freshness keeps today's time-only void for every problem (fail closed), never an empty set.

Foreclosed: snapshot phase name only (breaks cohort re-entry); blueprint plus phase identity (state-shape change; same-name phase in another walk stays a named residual risk).

### Block advice (issues/chart/accepted-residue-phase/forks/block-message.md)

Excluded from this leaf: the "Re-run its skill to resolve it" message in `verification-gate-failure.ts` stays unchanged.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: this is a bug fix, so criterion 1 is shown red before the change and green after; the other criteria guard consequential edges decided at charting. Proof is the leaf's own tests beside the existing residue suites (`.claude/hooks/tests/residue-disposition-branches.test.ts`, `residue-verdicts.test.ts`, `verification-gates.test.ts`, the `seedCheckerComplaint` pattern in `effort-failures.test.ts`), driving the real acceptance script, the real advance decision and the real Skill rule over a temporary workspace state. No browser, model call, outside call or new machinery. The existing pinned re-entry expectation at `residue-disposition-branches.test.ts` (own phase, later entry, `void`) stays.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/residue-triage.ts`: `DispositionFreshness` gains an optional current-slot phase set; `readResidueFreshness` fills it from `readEffectivePhaseSnapshot`, the effective phase resolution and the slot helpers, leaving it absent when the slot cannot be derived; `residueDisposition` applies the entry-time void only when the set is absent or contains the problem's phase.
- Tests beside the existing residue suites.

Consumers relying on the changed precondition (the disposition's `void` on entry mismatch):
- `verification-gate-failure.ts` rule `run` (both the pending-findings loop and the orphan-problem loop): gets the new set through `readResidueFreshness`; decided to change.
- `skill-completion.ts` (gate excuse at the completion read and the `enteredAt` problem context): `Open for the plan:` confirm the gate-excuse read wants the same verdict; the `enteredAt` field it takes is unchanged.
- `effort-evidence-reconcile.ts` / `reconcileBlocked`: reads freshness and calls `residueDisposition` directly; gets the new verdict. (B)
- `userprompt-controls.ts` / `deliverableRefusal` → `deliverable-verification.ts` / `openDeliverableProblems`: passes freshness into the deliverable acceptance filter. `Open for the plan:` confirm checkpoint approval should inherit the phase-aware verdict while its phase, skill and dispatch filters remain unchanged. (B)
- `validate-photo-intake.ts` / `evaluatePhotoIntakeGate` and `validate-video-intake.ts` / `evaluateVideoIntakeGate`: read freshness and call `residueDisposition` directly; gets the new verdict. (B)
- `record-residue-acceptance.ts` / `main` (`--print-report`): uses `problemBlocking` with the freshness context; decided to change (criterion 7). (B)
- `Open for the plan:` confirm none of the readers above relies on a cross-phase void. (A,B)
- `advance-phase.ts` (`triageRefusals`, `recordExcusedByAcceptance`, `acceptedCoverageUnits`, `dispatchClear`, close loops): pass `{ phaseEnteredAt }` literals with no set and judge only the closing phase's problems; behavior unchanged by decision.
- `record-residue-acceptance.ts` stamping of `phase` and `entered_at`: unchanged.

Exclusions: retirement on close, the block message, the effort-failure leg of the Skill rule, blueprint identity in problems, and the #338 producer defect.

Dependencies: none.
