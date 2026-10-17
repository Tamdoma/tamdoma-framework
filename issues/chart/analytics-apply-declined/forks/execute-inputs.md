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
