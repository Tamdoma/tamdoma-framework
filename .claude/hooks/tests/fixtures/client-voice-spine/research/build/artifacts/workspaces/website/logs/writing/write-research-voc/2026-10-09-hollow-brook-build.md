---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: "No voc/research.md existed under /.spec/shared/business/, so there was no scope to compare."
check_result: usable
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
inventory:
  - /.spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
---

# write-research-voc: Hollow Brook build

## Decision

`build`. `/.spec/shared/business/voc/research.md` did not exist. `refresh` was not set.

## Scope

- Offer: outpatient physical therapy (post-surgical, sports injury, pelvic floor, vestibular and balance), one-on-one with a licensed PT for the full hour.
- Audience: adults 35-75 in Summit and nearby towns, mostly doctor-referred, comparing two or three clinics online.
- Market: Summit, NJ and nearby towns. The market is a place, so local-only sources were searched.

## Sources tried

| Source | Result | Note |
|---|---|---|
| Client reviews (Hollow Brook) | none | No public listing. The business folder marks it as a test fixture. |
| Google Maps local listings, Summit NJ | found | Six local clinics with reviews. |
| Google Maps reviews: Summit Physical Therapy Inc, Professional PT, JAG PT, Ivy Rehab, Total PT, Haven Pelvic PT | found | Limited view shows the summary and three reviews per clinic. Truncated sentences were not used. |
| Yelp search | blocked | HTTP 403. |
| WebMD listing, Professional PT | none | No reviews. |
| Reddit search | blocked | Login wall. |
| Reddit r/physicaltherapy aide ratio thread | none | Clinician voices only. |
| Reddit r/BPPV new patient thread | found | Patient words on vertigo and vestibular therapy. |
| Mayo Clinic Connect knee replacement thread | found | Post-surgical PT experiences. |
| Mayo Clinic Connect BPPV thread | found | Epley by PT, cost. |
| QVC forum "Physical Therapy Good or Waste of $$" | found | Objections to PT after surgery. |
| Motherly first-person pelvic floor article | found | Postpartum pelvic floor experience. |
| Neighborhood and city communities (Summit, Chatham, New Providence, Madison) | none | Only directories and job posts. |
| Q&A / People-Also-Ask for runners | none | Marketing and articles only. No runner quotes saved. |

## Result

- Check on the draft: `usable` (exit 0).
- Saved to `/.spec/shared/business/voc/research.md` with one Write. The saved file is byte-identical to the checked draft.
- 42 entries: 19 `competitor`, 23 `market`, 0 `client`.
- Buckets: desired_outcomes 15, objections 10, pains 7, tried_before 5, triggers 5.

## Notes for writers

- There are no client quotes. Competitor and market quotes must not be presented as Hollow Brook outcomes.
- Gaps: no runner or sports-injury patient quotes, and no local community threads. Google Maps showed only three reviews per clinic, so competitor coverage is shallow and mostly positive.
- The browser tab this run opened was closed.
