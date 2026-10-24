# Where the fix lives

## Question

Q1. Where should an accepted checker problem from a closed phase stop blocking: inside the shared disposition check (phase-aware freshness), by retiring it on successful close, or by a filter in the Skill rule only?

### Carries

- Recorded fork decision, issues/chart/phase-outcomes/forks/accepted-residue.md Taken (2026-10-06, binding decisions derived from consultant findings B F3 and T5, not verbatim operator words per C rebuttal X2): "a changed artifact or re-entry voids it"; "one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement".
- Intake expectation (#339): "An acceptance that let the phase close should keep that phase's checker problem out of later phases' dispatch gates."

## Findings

- Cause confirmed (A,B,C): residue-triage.ts:82-85 freshness carries only the entry time; residue-triage.ts:451-453 voids on any mismatch; verification-gate-failure.ts:41,83-91 judges every phase with it; advance-phase.ts:699 judges close with the closing entry. B reproduced with the real export in memory: accepted at entry 100, void at 200.
- The block came from the orphan-problem loop since acceptance deletes the pending finding (record-residue-acceptance.ts:154). (B,C)
- Other readers share the defect: skill-completion.ts:356, effort-evidence-reconcile.ts:167, userprompt-controls.ts:106, validate-photo-intake.ts:231, validate-video-intake.ts:326, record-residue-acceptance.ts:94 report. (A)
- Retire-on-close write site: one shared function `deleteBlueprintPhaseRecords` serves all three close paths (C rebuttal X4), so its cost is one site, but walks already stalled get no repair from it.
- "Re-entry" in the 2026-10-06 text is not defined (C X3); this chart decides it means re-entry of the problem's own phase or slot, on the intake expectation and Q1-1a "accepted residue is its own terminal outcome".
- Full notes: slots/map-A.md, map-B.md, map-C.md, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md.

## Taken

A's pick under autopilot, 2026-10-21: 1a, phase-aware freshness inside `residueDisposition`. The entry-time void applies only when the problem's phase belongs to the current entry (identity in [slot-identity](slot-identity.md)). Artifact, bindings-sha and bindings-current checks keep applying in every phase, so a later change to a bound artifact still voids the acceptance and blocks, per the recorded decision. "Re-entry" means re-entry of the problem's own phase or slot.

Reason: one shared check fixes every reader and every close path at once, writes no state, heals walks already stalled by the timestamp mismatch alone, and keeps "acceptance is never recorded as retirement". Simplest option that removes the class.

Rejected: 1b retire on successful close (B's original pick, withdrawn by B in rebuttal 1; reopens a recorded decision and leaves stalled walks stalled); 1c Skill-rule-only filter (A,B,C: other readers keep the bug and unaccepted old problems are dropped silently); restamp `entered_at` on advance (C: rewrites the operator record); retire at acceptance time (B).

Standing dissent: none. B and C both agree after rebuttal.

Binding consequences: unaccepted old-phase checker problems still block; re-entry of the accepted phase at a new entry still voids; a null-stamped acceptance under a known entry stays void for its own phase; callers passing `{ phaseEnteredAt }` without a phase set keep today's time-only rule.
