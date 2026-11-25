---
created: 2026-11-25
skill: write-content
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - targeted/apply-change
---

# write-content refine sync: hollow-brook homepage

## Summary

Wrote the `applied_content` entries of refine round 1 (hb-a1, hb-a3) into the homepage writer page. All four replacement pairs matched and are wrapped in the client approved marker dated 2026-10-09.

## Deliverables

- `.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md`

## Decisions

- hb-a1 replaces a whole paragraph, so its marker uses the own-line form.
- hb-a3 replaces heading text after the `## ` prefix, so its three markers use the inline form.

## Affected Files

.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- Unmatched pairs: none.
- hb-a2 has disposition `needs_operator` and was not applied. It conflicts with hb-a1. The operator decides whether the client still wants the "for every visit" wording in the new hero sentence.
- The hero hook and the new approved sentence both say Summit and one-on-one. Neither was changed beyond the applied entry.
