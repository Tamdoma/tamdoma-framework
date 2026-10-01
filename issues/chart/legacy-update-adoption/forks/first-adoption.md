# First adoption for pre-release consumers

## Question
Q1: Which older framework generations adopt the snapshot updater automatically, and from what trusted history?

### Carries
- Lock Q6 (issues/closed/framework-update-snapshot/snapshot-updater/design.md): each consumer runs its current updater one last time; forwards stay one more release; no bootstrap. Foreclosed: documented bootstrap, two-release sequence.
- Lock Q37 (issues/closed/update-ownership/file-ownership/design.md:10,90): automatic recognition from published releases; the operator never writes or selects the marker.
- Never weaken --overwrite into an ownership bypass or fabricate a marker (A,B).
- Split: forks/split.md.

## Findings
See slots/map-merged.md F2, F3 and slots/map-rebuttal-B.md R1. Older generation merges tamdomasource/main, whose tree carries issues/ and is refused as reserved before any paused-merge handling (run-factory-update.ts:642-647).

Round 1: slots/first-adoption-A.md (probes P1-P7), slots/first-adoption-B.md, slots/first-adoption-merged.md (M1-M12), slots/first-adoption-rebuttal-B.md.

## Taken
Operator 2026-10-01: "I don't want to be switching them one by one. In fact, I don't want to switch anything on this PC. I just want to figure out if there are systemic issues that stem from the Stopsol failure."
- No per-consumer migration. Local consumers were evidence only and stay untouched (HEADs and markerless state unchanged).
- Answer (A,B): no new trusted history. Q37 holds. The 614 refusals were a symptom: the legacy route crashed before its merge completed, so the operator ran the new updater on an old tree. A completed legacy merge adopts with release history only (merged M6, M9).
- Foreclosed: publishing legacy snapshots, trusting main history, per-generation guarantees for consumers whose own old skill cannot merge (G0).
