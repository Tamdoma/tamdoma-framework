# Design: synthetic-turn-evidence

## Binding decisions, verbatim

From issues/chart/completion-false-stops/forks/repair-shape.md, Taken (A under full autopilot, 2026-11-18), K2: "skip `<synthetic>` entries inside `collectObserved`, the one collector both paths call (E). Only a complete interval with zero real requests reads `no-model-request` (B). `<synthetic>` entries stay visible to crashed-child detection (C). No reclassification of stored mismatches (E: stored arrays cannot be realigned). A blocked attempt keeps the named rerun." Reason: these entries are not model requests, so counting them makes the pin check false (maps A to E). Foreclosed: allowlisting `<synthetic>` in the model check only, which still fails the effort count (C, D); stripping `<synthetic>` at transcript read, which breaks crashed-child detection (C); counting only entries with a request marker, recorded as outside work because marker stability across host versions is unproven (E X3).

Signpost 4a applies: one passing and one failing case on the property.

Exclusions: K1, 1a and 2a belong to crashed-child-stop, gate-input-scope and design-close-evidence.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 and 3 are reproduced defects, red then green, and criteria 2 and 4 are kept protections, green before and after, on `buildForkEvidence` and the inline path with real-shaped transcript lines (the shape observed on this host: `"model":"<synthetic>"`, no `effort`, zero usage). No end-to-end run.

## Leaf architecture

- Owned: `.claude/hooks/infrastructure/effort-evidence.ts` (`collectObserved`) and its tests.
- Unchanged: `classifyEvidence` in `effort-guard.ts` (its rules stay: every remaining model, effort and version must match), `readTranscriptEntries`, and the transcript-inspection path used for crashed children (`inspectWorkerTranscript`).
- Consumer of the changed state: `classifyEvidence` reads `assistantMessages` as the denominator. It must equal the count of non-synthetic entries.
- Excluded: `satellite-trial.ts` `assistantUsage` (cost report, recorded under CHART.md Off route).
