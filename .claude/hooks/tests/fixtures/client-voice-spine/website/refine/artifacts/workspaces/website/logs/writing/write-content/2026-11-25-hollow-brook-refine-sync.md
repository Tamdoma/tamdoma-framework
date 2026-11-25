---
skill: write-content
result: DONE
coverage: complete
units: []
local_plans:
  - targeted/apply-change
---

## Summary

Applied the `applied_content` entries of refine round 1 (hb-a1, hb-a3) to the homepage writer page. All four replacement pairs matched and were applied.

## Deliverables

- `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- hb-a1 replaces a whole paragraph in the hero, so its approved marker uses the own-line form.
- The three hb-a3 pairs replace heading text after `## `, so their approved markers use the inline form.

## Affected Files

.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- Unmatched pairs: none.
- hb-a2 has disposition `needs_operator` and was not applied. It conflicts with hb-a1. The operator picks hb-a1's line, or the original sentence with "keeps you with the same therapist for every visit".
