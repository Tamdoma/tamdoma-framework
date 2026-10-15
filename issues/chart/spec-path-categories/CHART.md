# Chart: spec-path-categories

## Destination
Agent writes to every deliverable folder a shipped workspace or skill uses pass the spec-path hook, including `.spec/shared/deliverables/<category>/`, and the allowed set cannot drift from what workspaces and skills declare.

Route: pending handoff review

## Forks taken
- [Category rule](forks/category-rule.md): 1a open deliverable categories, structural checks stay (2026-10-13).
- [Family scope](forks/family-scope.md): 2a deliverables, qa and context open; logs keep the category match with its stated reason (2026-10-13).
- [Drift check](forks/drift-check.md): 3a live scan probes `.spec`-rooted outputs_written and blueprint save paths, counts placeholder-rooted ones (2026-10-13).
- [Typo hint](forks/typo-hint.md): 4a advisory against existing sibling folders, never a block (2026-10-13).
- Handoff: Q5 5a scan probes every literal blueprint `.spec/` path, reads included ([drift check](forks/drift-check.md)); Q6 6a debate no (2026-10-13).

## Open forks
None.

## Fog
None.

## Off route
None.
Handed off 2026-10-13
