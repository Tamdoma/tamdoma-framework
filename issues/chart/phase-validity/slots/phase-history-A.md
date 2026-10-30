# Fork notes, slot A: phase-history (written before reading B and C)

Evidence tier for all source lines: better-than-training, HEAD 4561e7959c source read 2026-10-29.

## Q1 refused dispatch
- Pick: delete `recordHardBreak` from `handoff-schema.ts` `refuse`; the block push and its ledger line stay. Then `contract-input` has no producer: drop it from `HardBreakBoundary` and its test pins. Reason: a refusal that ran nothing creates no obligation; removes the class (any refusal code, any missing handoff). Cost: e901cd1c97's negative tests change.
- Rejected: clear on assigned-skill completion (adds a third replacement path, keeps missing-handoff case live); exempt one code (other codes keep the trap, e.g. handoff-invalid with a real phase).
- Pitfalls: existing state holds live contract-input breaks; the Q2 read rule or a one-time retire handles them. Refusal visibility stays via ledger.
- Open: the remaining producer (`skill-completion.ts` context-delivery) still goes permanent when its handoff file is deleted (`factSkill` null). Not reported; record only.

## Q2 closed-phase residue
- Pick: history by reading. One predicate "problem's phase is open" (in current slot and not cohort-completed; unknown slot keeps today's every-phase rule) used by `verification-gate-failure.ts` and `residueDisposition`'s existing `currentSlotPhases` path; closed-phase problems neither block nor need current bindings. Frees stalled walks with no write. Reverses 2026-10-21 lock "bindings checks in every phase" with the evidence it lacked (#492, #493).
- Rejected: retire on close alone (stalled walks stay stalled, as 2026-10-21 said); re-bind via repair records (adds a mechanism and reruns closed-phase checks whose skill cannot run out of phase); lane re-binds dist acceptances (special case per lane).
- Pitfalls: rewind into a closed phase: re-entry already voids by entry time. Late findings for a closed phase: close refuses unfinished records, so none expected.

## Q3 retention
- Pick: the close mutation that already calls `deleteBlueprintPhaseRecords` drops the departed phases' attempt records, residue (problems, acceptances, pending findings, hard-break facts, gate runs) instead of preserving them; attempt records with no blueprint phase keep the existing TTL; legacy closed-phase entries go at the next close (all phases not in the new slot). Reason: every listed reader needs only open-phase or same-window history.
- Rejected: cold file (adds a store no reader needs); count cap (drops live history by number).
- Pitfall: check `record-design-step.ts` and live-replay timing against close.

## Q4 dual close
- Pick: remove `parallelizable` from both render-verify phases and make a phase declaring both invalid at blueprint parse/validation; delete advance-phase's dual-flag branches (`needsGate && needsManifest`, the units-length-0 dual-flag branch in `checkManifestRule`).
- Rejected: flags only (illegal state stays representable); repair records satisfy coverage (keeps a contract test-verify cannot produce).
