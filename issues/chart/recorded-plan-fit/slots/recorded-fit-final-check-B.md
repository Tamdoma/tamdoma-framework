# Seat B final check, round 1

Concrete defect in Q3 Pass 1 and Pass 2: URL/site capacity alone permits two ideas on the same site, sharing a source page, to offer and choose the same replacement. Carrier reuse is free, but page-level replacement reuse is not supported by the consumer.

Example: a page carries old URLs A and B. Two rebalance ideas both choose U. `applyDilutorSwaps` replaces A with U, then sees U already present and skips the second swap, leaving B in `dilutors.json`. Bodies can contain U with neither old URL, allowing both ideas to be marked applied while the saved plan still contains B.

Evidence checked 2026-11-02: `rebalance-dilutors.ts:main` creates multiple ideas per site. `arch-plan-satellite-network/scripts/link-allocator.ts:applyDilutorSwaps` skips a swap when its replacement already exists on that page. `write-satellite-content/scripts/finalize-network.ts:resolveCycleSite` marks outcomes from the body-based resolution. A read-only Bun invocation of `applyDilutorSwaps` with the two swaps asserted output `[U, B]` successfully.

The selector must account for overlapping source pages, not just URL/site capacity. Candidate lists for ideas sharing a source page must not offer a common replacement, including after Pass 2, because the choice units decide independently. Otherwise the proposed matching guarantee admits assignments the existing consumer cannot apply.
