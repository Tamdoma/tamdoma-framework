# Brief: gate-run-receipts

## What
Each test-verify gate run writes its `findings.json` and `repairs.json` under its own declared directory. That directory is bound to the gate handoff, phase, scope and artifact revision. The producer (test-verify's repairs epilogue and `gate-repairs.ts`) and both readers (batch-lane repair and advance-phase's gate rule) change together. Existing stale-envelope rejection stays.

## Why
#164: test-verify writes fixed basenames `<log_dir>/findings.json` and `repairs.json` (test-verify SKILL.md:214, 231-233). Every gate sharing a logs folder overwrites the evidence of the earlier gates. Safety already holds, because a stale envelope is rejected (batch-lane.ts:362, advance-phase.ts:347-388). The loss is the evidence of which run found and repaired what.

## Done-criteria
1. Two test-verify gate runs whose logs share one folder both keep their findings and repairs, each under its own run directory, and each receipt names its gate handoff, phase, scope and artifact revision.
2. batch-lane repair and advance-phase read the receipt from the directory bound to the gate handoff they are given. A receipt from another gate run is refused with the existing `GATE_HANDOFF_ID_MISMATCH` (or advance-phase's equivalent no-bound-receipt message), never read as that gate's.
3. A gate that accepts still writes `repairs: []` in its own run directory and advance-phase accepts it. A halted gate still writes no `repairs.json`.
4. Gates that already write to their own declared directory (content-quality, variant review, composition audit) keep working unchanged through the same readers.
5. One real test-verify run on a repairs-gate handoff, with a known failing finding and a prior gate's receipt already in the same logs folder, writes its findings and repairs into its own run directory with every receipt field filled and leaves the prior receipt intact. That recording replays through batch-lane repair and advance-phase in a blocking check. (B)
