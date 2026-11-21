# #792 cases beyond the Buffalo tests

## Question

Q8 Does a failed repair record close when gate runs share one run folder, including the unsplit envelope the rerun overwrote?

### Carries

Lock forks/decision-792.md.

## Findings

- Real gate runs share `<deliverable_dir>/_variant-review/` (`gateReceiptDirs`); Buffalo's cases give each run its own folder (D 4).
- T1 split: `repairs.dev-assemble-batch.json` keeps the first gate's id (live Buffalo shape). T2 unsplit: the repair record's manifest is the gate's `repairs.json`, overwritten by the rerun, so the origin lookup resolves to the rerun (D). Render-coverage rows carry no producer, so T2 is the common layout (B Q1).
- B rebuttal: refuse when the original gate cannot be recovered.

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 8a. Both T1 and T2 close as the lock's text reads (origin = the record whose handoff id equals the envelope's `gate_handoff_id`), each a done-criterion. Also done-criteria: an unresolved hard break still blocks; a candidate with a null parsed handoff never supersedes. Rejected 8b: every unsplit shared-folder round would block again, the defect #792 removes. Standing dissent: B (8b).

Correction 2026-11-20 (A's pick after the final-shape check, slots/final-check-B.md F1): the repair handoff carries no gate id (`batch-lane.ts repair` passes only `manifestRel`), so the origin rests on a file a later run can overwrite. The repair record's origin is fixed at staging: `batch-lane.ts repair` stages from a frozen copy of the envelope it validated, so `manifest_path` always parses to the issuing gate's envelope. T1 and T2 then close through the true origin, and an overwrite by a run of a different scope or route refuses (new done-criterion). Open for the plan: where the copy lives and that every reader of a repair record's `manifest_path` accepts it. B's dissent (8b) is resolved by this.

Correction 2026-11-20 (A's pick after the second check, slots/final-check-2-B.md F1, final-check-2-D.md N1): the frozen copy covers repairs staged after the leaf lands. A repair record staged before it whose issuing gate cannot be established from its `manifest_path` is never superseded and stays open (fails closed; the operator exits in forks/gate-exits.md apply). The copy sits in the gate's receipt directory (`gateReceiptDirs` binds the directory, not the basename) under a basename carrying the gate handoff id, so a later round cannot overwrite it. Readers of a repair record's `manifest_path` to keep working: `repairsEnvelopeFor` (advance-phase.ts), `check-batch-lane-trace.ts`, `lib/satellite-trial-ledger.ts`.

Correction 2026-11-20 (A's pick after leaf review, slots/leaf-review-B.md F1, F2, leaf-review-D.md F1 to F4): the frozen copy's basename is unique per `repair` call (gate handoff id plus source envelope basename), because Repair Lane step 4 calls `repair` several times per gate. The fail-closed rule is mechanical: a repair record whose `manifest_path` is not a frozen copy is never superseded by a gate rerun. The hard-break case refuses the close in `triageRefusals`, not at the gate rule. `check-batch-lane-trace.ts` is not a reader.
