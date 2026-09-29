# Rebuttal C: batch-pool-merged

Slot C, 2026-09-29. One dispute.

## X1. "Repair lanes could overlap" (Facts, A) and the hard total cap it motivates (Q2, B)

Claim: repair dispatches can run alongside another group's dispatches, so the session needs a hard total of 5 active forks enforced at claim time.

Evidence: the repair lane is a `repairs_with` sub-phase that runs after its gate phase writes `repairs.json` (`parallel.md:180-184`), and sub-phases advance one at a time through `advance-phase.ts` (`parallel.md:412`). A repair round dispatches the one batch skill named by `repairs_with` (`parallel.md:182`). No path in `parallel.md` dispatches two skills in one round, and `claimSlotDispatch` (`hook-state-tracking.ts:181-201`) keys claims by slot only, so nothing today allows or needs a cross-group count.

Correction: drop "Repair lanes could overlap" from Facts. Record Q2 as "5 per group, no new cap" with the sequential phase model as the reason. B's hard cap is a guard for a state the orchestrator cannot reach, and it would block a legitimate future case (two groups in one round) without an operator decision. If the operator wants a cap anyway, it belongs in the same claim mutation as B says, but it is not required by anything in the current code.
