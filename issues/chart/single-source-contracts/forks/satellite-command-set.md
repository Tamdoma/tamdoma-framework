# Satellite command set (#664)

## Question

1. How does the satellite blueprint test stop missing operator commands?
   - 1a (recommended) Delete the hand lists; derive the public set from `admin-satellite-*` front matter with `user-invocable: true`; delete tautological existence checks; keep one two-way check between the operator header and that set.
   - 1b All 13 folders (E). Cost: the decommission handoff worker fails the user-invocable and header checks.
   - 1c Add republish to the lists. Cost: the copy drifts again.

### Carries

Signposts 2a, 3a, 4a, 6a, 7a (forks/signposts.md). Session message 4 (system check). Head d96cde15e4. Lesson `learnings/history/2026-09-13-satellite-skill-enumeration-drift.md`.

## Findings

Full notes: slots/map-{A..E}.md, slots/map-merged.md, slots/map-rebuttal-{B..E}.md, slots/final-shape.md, slots/final-shape-check-{B..E}.md.

- better-than-training · `test-satellite-network-blueprint.ts` holds 11 names and 11 aliases; republish missing (A,B,C,D,E) · #664.
- better-than-training · `admin-satellite-network-decommission` has no `user-invocable: true` (B,C,D) · set definition.
- measured · O3 in slots/final-shape.md (registry has no user-invocable field; test reads front matter).

## Taken

A's pick under full autopilot, not operator words: 1a, as final-shape P7. Rejected 1b (E dissent stands), 1c. The leaf retires the lesson line. Recorded only: help skill description list.

Final-shape check corrections adopted: see slots/final-shape.md `## Final-shape check corrections` K1-K9 (B,C,D,E).

Leaf review corrections adopted: see slots/final-shape.md `## Leaf review corrections` (B,C,D,E).

## Charting observations
- the blueprint test passes at head and the public set is 12 (leaf satellite-command-set): command `bun run test:satellite-network-blueprint` and `grep -l "^user-invocable: true" .claude/skills/admin-satellite-*/SKILL.md`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result exit 0; 12 skills with `user-invocable: true` including `admin-satellite-republish`, excluding `admin-satellite-network-decommission`; cleanup none; limits head only.
- the header renderer is exported and renders republish (leaf satellite-command-set): command `call renderNetworkHeader with synthetic network state (slot B leaf review)`; identity door A local shell (t1xr); target framework main checkout; version 7923277b28; date 2026-11-18; result HTML contains /satellite-republish; operatorCommands is not exported; cleanup none; limits slot B's run; synthetic state only.
