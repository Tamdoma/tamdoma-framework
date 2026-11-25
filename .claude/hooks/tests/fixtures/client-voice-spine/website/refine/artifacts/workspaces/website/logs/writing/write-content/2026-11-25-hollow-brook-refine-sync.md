---
skill: write-content
result: DONE
coverage: complete
local_plans:
  - targeted/apply-change
---

# Hollow Brook homepage refine sync, round 1

## Summary

Wrote the `applied_content` entries of refine round 1 (hb-a1, hb-a2, hb-a3) into the homepage writer page. All five replacement pairs matched and are wrapped in the approved marker.

## Deliverables

- `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- hb-a1 replaces a whole block, so it uses the own-line approved marker.
- hb-a2 and the three hb-a3 headings replace part of a block, so they use the inline marker.
- Marker date is 2026-10-09, from the round's `snapshot_pulled_at`.

## Affected Files

.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- Unmatched pairs: none.
- hb-a2 now reads "and only you from start to finish, for all of it". The two phrases say the same thing. The trailing ", for all of it" sits outside the replaced span, so it was kept. Removing it needs a new client annotation or operator direction.
