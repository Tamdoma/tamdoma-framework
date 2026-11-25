---
created: 2026-11-25
skill: write-content
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - targeted/apply-change
inventory:
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md
---

# write-content refine sync: hollow-brook homepage, round 1

## Summary

Wrote all `applied_content` entries of refine round 1 into the homepage writer page: 3 entries (hb-a1, hb-a2, hb-a3), 5 replacements, none skipped. A check of the content region found every `edit_evidence.present` literal and no `edit_evidence.absent` literal.

## Deliverables

- `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- All three entries are approved, so each new span carries an approved marker with `client`, the annotation id and 2026-10-09.
- hb-a1 replaces a whole paragraph and uses the own-line marker.
- hb-a2 keeps the trailing colon outside an inline marker.
- hb-a3 keeps each `## ` heading prefix outside an inline marker.

## Affected Files

.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- No replacement pair was skipped.
