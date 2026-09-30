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
