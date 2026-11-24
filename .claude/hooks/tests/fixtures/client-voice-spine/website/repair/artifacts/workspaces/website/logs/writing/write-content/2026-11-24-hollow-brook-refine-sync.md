---
skill: write-content
result: DONE
coverage: complete
units: []
inventory: []
local_plans:
  - targeted/apply-change
---

## Summary

Wrote refine round 1 `applied_content` entries (hb-a1, hb-a2, hb-a3) into the homepage page. All 6 replacements found their `absent` literal and were applied byte for byte. Each `applied_text` is wrapped in the approved marker (who `client`, date `2026-10-09`).

## Deliverables

- /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Decisions

- hb-a1 (hero): `applied_text` replaced the whole paragraph, so the own-line marker form is used, source `hb-a1`.
- hb-a2 (what-makes-us-different): replaced inside the literal "self-pay is $145 per visit. Read". Inline marker around `applied_text`. The following ". Read" stays outside.
- hb-a3 (services-overview): four H3 headings replaced. Inline marker inside each heading after `### `, source `hb-a3`.
- Body text under the headings, links and the Handoff Notes were not changed.

## Affected Files

/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- Completed: 6 of 6 replacements applied.
- Open: none. Every `absent` literal was on the page.
- The Handoff Notes inside homepage.md still use the old service names (Post-surgical, pelvic floor, vestibular). They are after `<!-- METADATA -->` and were left unchanged by rule.
