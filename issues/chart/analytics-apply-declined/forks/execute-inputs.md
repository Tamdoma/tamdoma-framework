# Execute inputs

## Question
Does execute read its inputs from the deliverable directory, or is the route split so produced values are checked only once they exist?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 4a

## Findings
- (B,C) [map-merged](../slots/map-merged.md)
- execute-api-sequence.md:69 (B systems rebuttal F1)
- 2026-10-16 fork notes: [merged](../slots/forks-merged.md) Fork 2 F6-F9, D4 and "After rebuttals", rebuttals [B](../slots/forks-rebuttal-B.md) [C](../slots/forks-rebuttal-C.md). The route lists `execute-api-sequence` and `declined-import` (`arch-create-analytics-config/SKILL.md:175-177`) while the body runs resolve-target, workspace-resolver and execute-api-sequence (`:361-375`); `execute-api-sequence.md:8-18` and `api/workspace-resolver.md:8-18` require values made inside the run, and the validator unions routed inputs (`validate-handoff-schema.ts:1319-1339`). All slots settle on one receiving procedure.
- 2026-10-17: [greenfield IDs](greenfield-ids.md) 1a retires resource creation, so the merged view's open greenfield items (desired state before measurement-ID resolution, resolve-target on greenfield) are gone; resolve-target only resolves existing resources.

## Taken
2026-10-17, operator: "1a"

1. 1a: the execute route names one receiving procedure whose contract lists only values that exist at dispatch: the deliverable directory, the analytics config and the project slug (plus mode). It loads the run's branch artifact first and checks only the selected branch's outside inputs before any change. Apply loads the planned `gtm-desired-state.json`, compares it with the branch artifact and stops named when they disagree, then calls resolve-target, workspace-resolver and execute-api-sequence in order, resolving the same workspace on a rerun after a partial apply (`execute-api-sequence.md:449`). Decline makes zero API calls, checks its config and public IDs and rebuilds the import state as today (`declined-import.md:68,87,99`). Internal procedures keep their real required fields; values made during the run are never dispatch inputs. Works under today's validator and under thin admission, so it does not wait on new-rules-pilot. Deterministic, no model cost, under 0.1 minute added (estimate). Reason: listing the internal procedures re-adds `container_path` and `api_mode` to the route union (`api/workspace-resolver.md:8-18`, `validate-handoff-schema.ts:1319-1339`) (A,B,C after rebuttals). Foreclosed: 1b four listed procedures (C's first view); placeholder strings or optional internal inputs; inline desired state; separate dispatches per step; waiting on new-rules-pilot.
