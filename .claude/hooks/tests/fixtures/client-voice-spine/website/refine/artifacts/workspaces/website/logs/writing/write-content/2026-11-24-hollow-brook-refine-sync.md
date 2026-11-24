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

Wrote the three `applied_content` entries of refine round 1 (hb-a1, hb-a2, hb-a3) into the homepage. All six replacement pairs matched an `absent` literal on the page. Each is wrapped in the approved marker (who `client`, date `2026-10-09` from `snapshot_pulled_at`).

## Deliverables

- hb-a1 (hero): replaced the "same therapist from evaluation to discharge" paragraph with the applied sentence, own-line approved marker (whole block). Source: hb-a1.
- hb-a2 (what-makes-us-different): replaced `self-pay is $145 per visit` with `self-pay is $145 per visit, including your first evaluation`, inline approved marker. The text after it (`. Read`) is unchanged. Source: hb-a2.
- hb-a3 (services-overview): four H3 headings replaced, inline approved marker inside each heading after `### `. Source: hb-a3.
  - Post-surgical rehabilitation -> Rehab after surgery
  - Sports injury rehabilitation -> Sports and running injuries
  - Pelvic floor therapy -> Pelvic health
  - Vestibular and balance therapy -> Dizziness and balance

## Decisions

- Heading replacements use the inline marker so the `### ` heading syntax stays intact. The own-line form would split the heading marker from its text.
- Only the matched spans changed. Section markers, links, METADATA and Handoff Notes are untouched.

## Affected Files

/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/core-pages/homepage.md

## Handoff Notes

- Every pair applied. No `absent` literal was missing from the page.
- The hero paragraph now repeats the previous paragraph's one-on-one claim ("Every visit is one-on-one..."). The text is approved, so it was not changed.
- The Handoff Notes in the page still name the old service headings. The page's notes were not edited because they sit after `<!-- METADATA -->` and were outside the change.
- Service paragraphs and the "Read more about sports injury rehabilitation" link text were not part of the round and are unchanged.
