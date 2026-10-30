# Final-shape check 3, slot C: dilutor-overlap (K10)

None.

K10 changes only the ordering inside `allocateEligibleDilutors` (link-allocator.ts): filter the existing `hashOrder(eligible, '', seed)` list by K1/K2 admissibility, then take the page's count. The count computation, the `INSUFFICIENT_AUTHORITIES` refusal, the K2 tally inputs, and the appended-page path in `allocateDilutors` are untouched, and no other consumer reads draw order: the fit gate in `build-pools.ts` checks eligible counts per page, not which URLs are drawn, and `dilutor-fit.test.ts` criterion 1 asserts eligibility, count, and per-page uniqueness, not exact draws.
