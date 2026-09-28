# Do old networks keep being rebuilt on the legacy Astro route?

## Question
Q1 · Do old networks keep being rebuilt on the legacy Astro route?
- A Stop legacy rebuilds after the builds already in flight, which finish on the operator's local anonymizer patch. Move old networks to v2 once live-replay passes, then retire the anonymizer and the v1 blueprint.
- B Keep rebuilding legacy and repair it: parallel-hook dispatch, `_assets` guard, JS class forms, `[class~=`, with before and after evidence.
- C Freeze legacy output as-is, no rebuilds and no migration.

### Carries
- Lock Q12 (legacy-retirement, satellite-network-simplify): old-contract networks keep the anonymizer. This answer reverses it.
- runbook.md:106-114 Legacy Old-Contract Rebuild, :156 "stay on v1".
- blueprint-route brief.md:12: dev-anonymize-dom and dev-build-astro leave the v2 route.

## Findings
- Every legacy rebuild hits #69 (validate-parallel-execution.ts:240,292) and #85 items 1, 3-5. (A,B,C)
- v2 live-replay failed at content-prep, so migration has no proven path today. (B,C)
- B recommended B: least rework for recently built networks. C and A recommended A: removes the anonymizer class instead of patching five scripts.
- Research: better-than-training · runbook.md, lock Q12, legacy-scoped-style criterion 8, hash-asset-filenames.ts:7, hash-css-classes.ts:191-230, read 2026-09-28 · legacy is a supported path, so closing its reports as obsolete was wrong.

## Taken
2026-09-28, operator: "1a"
Stop legacy rebuilds after in-flight builds, move old networks to v2 once live-replay passes, then retire the anonymizer and the v1 blueprint. Reason: the bug class disappears with the tools. Foreclosed: repairing the legacy route (B) and freezing without migration (C). Supersedes lock Q12.
