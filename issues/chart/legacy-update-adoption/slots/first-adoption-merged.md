# first-adoption, merged

Sources: slots/first-adoption-A.md (measurement, then probes P1-P4 and F9-F14) and slots/first-adoption-B.md (F1-F3, generations, O1-O3, R1-R3).

## Agreed
- M1 (A,B): Raw main history must not become trusted. Lock Q37 rejects it (`file-ownership/design.md:10-11,90-97`, `markerless-main-only.fixtures.ts:55-67`). A withdraws its main-walk option.
- M2 (A,B): All six markerless consumers merge `tamdomasource/main`. Stopsol and Clinique already carry markers. Tuple counts per consumer match between slots.
- M3 (A,B): Walk cost is bounded (A 113 ms via `git log --raw`, B 16 s via per-commit `ls-tree`). Fog G2 resolved.
- M4 (A,B): Stopsol's 614 lines are 307 refusals printed on both streams. Fog G1 resolved.
- M5 (A,B): Keep Q6 (current updater one last time, no bootstrap). Never weaken `--overwrite` or fabricate a marker.

## Reshaped by the probes (A)
- M6: A completed legacy `-X theirs` merge makes owned files equal a published release, so the new updater adopts with existing release history only (P1, P2, P4). B's O1 (existing releases only) is sufficient. B's O2 (publish legacy snapshots) answers a case no live consumer reaches.
- M7: Per generation today:
  - G1 (Arimed, flexadur, 360Wellness, SafiraMD): adopts. The legacy merge installs the new skill and the operator runs it next.
  - G2 (corporate-site): adopts after the wrapper fails on missing `run-delta-scan.ts` and the operator runs the new skill.
  - G3 (north-fork-radiance): fails. The forward rejects the two-SHA call (`Too many positionals`) and the skill resets the merge. Committing the paused merge then running the updater adopts (P4).
  - G4 (paused release merge): no live consumer.
- M8: Release lag. Merging main before its release publishes refuses until it does (P2 stale run).

## Open for the operator
- Q1 now: is "legacy update, then run the new updater" the accepted route for G1 and G2, with G3 fixed in the forward (shim fork)?
- Risks: R1 release lag (M8). R2 corporate-site line-ending noise hits dirty-tree checks (A F13). R3 legacy `-X theirs` changes shared roots as it always did (A F14). R4 B's R2: real local edits refuse with `unmatched-overlap` when the legacy merge kept them. Proven on flexadur `deploy-core.ts` (A P5).

## After B's rebuttal (slots/first-adoption-rebuttal-B.md)
- M9 (A,B): M6 holds per tree, not per generation. A local edit kept by the merge refuses (A P5, flexadur). A accepts.
- M10 (A,B): 360Wellness and SafiraMD are a separate generation G0: plain merge, no `-X theirs`, 258 and 355 conflicts with no instructions (A P6). No automatic route exists under Q6 for G0. A accepts.
- M11 (A,B): G3's halted merge stays paused for the operator, it is not reset automatically. The shim fork chooses commit-then-adopt (proven, A P4) or abort-then-adopt (needs older provenance, B). M6 depends on that choice. A accepts.
- M12 (A): after any legacy merge, the old `/admin-fetchmerge` skill survives and does nothing new (A P7). Reaching the new updater depends on the operator knowing its name.
