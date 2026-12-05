# Final-shape check, slot C: exits (round 2)

Two failures found in "Correction 2026-12-03" (Q1 and Q3 clean):

1. **Q2 — `applyDilutorSwaps` on an already-dropped snapshot halts `DILUTOR_SWAP_SOURCE_MISSING` (`network-plan.ts:403`, `link-allocator.ts:408-414`).**
   - `network-plan.ts:403` runs `applyDilutorSwaps(..., snapFile, swaps)` over the **snapshot's** `04-content/dilutors.json` before `checkDrift` compares it with the recomputed plan.
   - After a site drops `replace_url`, deploys, and enters a later update replan, `snapFile` already lacks `replace_url`. For a string replacement, `link-allocator.ts:408-409` stays idempotent only because `entries.find((entry) => entry.url === swap.dilutor_url)` hits the replacement URL and skips `:411-413` (`refuse('DILUTOR_SWAP_SOURCE_MISSING')`).
   - For `dilutor_url: null`, there is no replacement URL to match `already`. Unless `applyDilutorSwaps` explicitly treats an absent `replace_url` under `dilutor_url: null` as an idempotent no-op (already removed), `network-plan.ts:403` halts `DILUTOR_SWAP_SOURCE_MISSING` on the next update replan.

2. **Q2 — The second "Open for the plan" arm contradicts the Q2 result constraint and the kept `WITHDRAWN_DILUTOR_LINK` pick (`verify-network.ts:2539-2561`, `verify-network.test.ts:7116-7173`).**
   - The correction requires that every page of an affected site linking a withdrawn URL *"reaches a swap, when a non-withdrawn candidate fits, or a drop"*, and `Taken` keeps *"`WITHDRAWN_DILUTOR_LINK` stays only for a withdrawn link whose site has no idea yet"*.
   - The second open arm (*"or the apply pass treats a withdrawn URL with no usable pending idea as a drop"*) cannot distinguish "no pending idea because `predeploy-dilutor-swap.ts` halted `PREDEPLOY_NO_CANDIDATES`" from "no pending idea because predeploy has not run on this affected site yet and fitting candidates exist" (`verify-network.test.ts:7116-7173`), because `verify-network.ts:2539-2561` does not read `dilutor-eligibility.json`. Taking that arm silently drops swappable links on unmanaged affected sites and makes `WITHDRAWN_DILUTOR_LINK` unreachable for them. Only opening an empty-candidate idea in predeploy (or reading eligibility in `verify-network.ts`) satisfies both constraints.
