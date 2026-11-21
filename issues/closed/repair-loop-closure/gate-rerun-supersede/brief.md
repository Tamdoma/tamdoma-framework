# Brief: gate-rerun-supersede

## What

Change `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts` and `.claude/skills/_shared/scripts/batch-lane.ts` so that:

- a failed repair-lane record is superseded by a later clean run of the gate that issued its repairs (`repairAcceptedByGateRerun`, called from `recordSuperseded`; `boundGateRepairs` extracted from `checkGateRule`), adapted to main's `HandoffView` (#792 item 1);
- `finalizeDispatch` keeps `completed_at` on a same-outcome recheck and restamps on an outcome change (#792 item 2);
- `batch-lane.ts repair` stages each repair handoff from a frozen copy of the envelope it validated, kept in the gate's receipt directory under a basename unique per `repair` call (the gate handoff id plus the source envelope's basename), so a repair record always resolves to its issuing gate and its own entries (A's correction, forks/supersede-cases.md) (A,B,D).

Observable outcome: a render-verify repair round that the parent finishes outside the batch closes on the clean gate rerun with no operator answer, and nothing else closes.

## Why

On Buffalo Exterminators the render gate passed with `repairs: []` after a shared-file fix, but `advance-phase.ts --gate-handoff` still refused because the failed `dev-assemble-batch` records were neither superseded nor accepted; a recheck also restamped them past the rerun. Gate runs share one receipt folder, so a repair record that points at the live `repairs.json` can resolve to the rerun instead of the gate that issued it.

## Done-criteria

1. #792 `Done when:` "a #778 shared-file repair round (repair batch reports failed, parent repairs via apply-change, rebuild, gate rerun passes with `repairs: []`) closes with `advance-phase.ts --gate-handoff <rerun>` and no operator answer, including after the failed record was rechecked": a synthetic state with a failed `dev-assemble-batch` repair record, a later bound gate rerun with `repairs: []` on the same skill, scope, route, phase and blueprint, and one same-outcome recheck of the failed record advances the phase with no acceptance record; the fixture also seeds a dispatch-attributed leftover of that batch, so the gate-rule loop and `triageRefusals` must both drop it (A,B). The positive case fails with `repairAcceptedByGateRerun` removed. Proof: own hook test.
2. Both receipt layouts close through the issuing gate in one shared receipt folder (door's, forks/supersede-cases.md): a repair staged from a split `repairs.dev-assemble-batch.json`, and one staged from an unsplit `repairs.json` that the rerun then overwrote. Proof: own hook test.
3. Each of these refuses at the gate rule (door's, forks/supersede-cases.md): a rerun that still lists repairs; a rerun over a different scope or route, including one that overwrote the live `repairs.json`; a later success of a different producer; a candidate whose parsed handoff is null; a repair record whose `manifest_path` is not a frozen copy, which is never superseded by a gate rerun (A,D). A failed record with an unresolved hard break keeps the close refused, with the hard-break problem still open in triage (A,B,D). Proof: own hook test.
4. `finalizeDispatch` keeps the first `completed_at` when a record is rechecked with the same outcome, and restamps when the outcome changes. Proof: own hook test.
5. Two `repair` calls for the same gate with different filtered envelopes, and a second repair round in the same receipt folder, each leave every earlier frozen envelope unchanged, and each staged handoff's `manifest_path` parses to the contents that call validated (A,B,D); `batch-lane.ts repair` still refuses `GATE_HANDOFF_ID_MISMATCH` and `GATE_RECEIPT_UNBOUND`; a repair unit staged from a frozen copy that completes reads complete at close (A,D); `repairsEnvelopeFor` and `lib/satellite-trial-ledger.ts` `linksOf` read a frozen-copy `manifest_path` as before (A,B,D). Proof: own tests at those scripts' existing test boundaries.
