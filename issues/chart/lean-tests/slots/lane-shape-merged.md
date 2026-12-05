# lane-shape, merged notes (B, C, D), 2026-12-05

Sources: lane-shape-B.md, -C.md, -D.md.

## Q1: converged (a), supersede both (B, C, D)

- Heavy tests: one named script per area (emdash, satellite-network, site-build, ...), one at a time within an area, areas one after another (B, C, D).
- Stage boundary: the heavy area scripts are direct named children of one sequential stage; a sequential script nested inside parallel `core` is one child and one key (B F3, P1; D R1). C: make the sequential stage a top-level stage of `framework:verify`, which `lanePlanFor` already parses.
- Light tests: area roots as `./` folder prefixes, never computed file lists, since `rerun-named-failures.ts` `covers` matches folder prefixes from the script body (B F4, P3, D7).
- Custom runners join their area's lane, not one list (B P4, C).
- Criterion "lower wall time" stays, measured end to end including the heavy stage, under the live V1 quota (B P2, C, D).
- Drop the akrogon-review 2a shadow selector trial from the lane-split design (B, C, D).
- Missing for every pick: V3 must key the children of both stage types, not only direct `core` members (B M1, C, D R1). Asked of the akrogon door.

## Q2: split three ways

- B: no leaf owns the `hooks:selftest` split now. Script rule over import closures: 27 of 408 files pure, 5 s of 377 s recorded file time (about 1%). V3's ledger logs a per-file would-skip first; a split is charted from that data after the two hook trim-area leaves (148 files).
- C: the new collapse leaf, after hook trims. Transitive closure finds 40 pure files of 412 (110 by direct text); prove purity by one run in a scratch tree without skills, workflow, workspaces, integrations, shared.
- D: the new lane-split leaf (owns lane naming, timing, reruns); classify by script over transitive dependencies; report "no useful pure subset" if none.
- All: keep `hooks:selftest` callable as an aggregate (`hooks:verify:core` calls it), with its checkout guard, isolation and four exclusions.
