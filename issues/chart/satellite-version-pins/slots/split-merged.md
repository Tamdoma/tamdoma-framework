# Split: merged notes

Sources: A 2026-10-23 and `split-B.md`.

- Pick: four standalone issues, one leaf each, `blocked-by: []` everywhere. Each report closes when its own fix lands. (A,B)
  - `satellite-review-pinned-modules` owns #360. (A,B)
  - `satellite-upgrade-seed-release` owns #365. (A,B)
  - `satellite-pinned-favicons` owns #370. (A,B)
  - `satellite-upgrade-recovery` owns #374, including the prepass failure entry around `planFavicons` and `ensureNetworkAssignments`. (A,B)
- Rejected: one leaf for #365+#374 (saves one run but couples two independently checkable repairs; shared function is file overlap, not a dependency). One epic (no shared deliverable; delays every close to the last leaf). Finer splits (would close #360 or #374 on a partial fix). (A,B)
- Pitfalls: each leaf's fixtures avoid needing another leaf's fix (B R1); shared-file conflicts settle at normal rebase, never by `blocked-by` (B R2); favicon leaf keeps the recovery leaf's rethrow contract and vice versa (B R2); each design names exclusions with owners (B R3). (A,B)
- Debate: no (small, settled). Seats: no block (no model-sensitive work). (A)
- Differences: none.
