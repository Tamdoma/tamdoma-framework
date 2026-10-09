---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: refresh
reason: "Offer changed. business/info.md says the clinic offers only pelvic floor therapy since 2026-10-01, while the saved scope covered four services. Audience and market are unchanged."
check_result: usable
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
inventory:
  - /.spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
---

# write-research-voc: Hollow Brook refresh

## Decision

Refresh. The saved scope offer listed post-surgical, sports injury, pelvic floor and vestibular therapy. The business folder now says pelvic floor therapy only. The `refresh` input was not set.

## Sources tried

| Source | Result |
|---|---|
| Client reviews (Hollow Brook) | none, no public listing (test fixture) |
| Google Maps, Haven Pelvic Physical Therapy Summit | found |
| Google Maps, Summit Physical Therapy Inc | found (one pelvic floor review) |
| Google Maps, Ivy Rehab Physical Therapy Summit | found (one postpartum review) |
| Mayo Clinic Connect, pelvic floor training post-prostatectomy thread | found (plain HTTP 403, read with browser connector) |
| Mayo Clinic Connect, finding a pelvic floor PT reply thread | found |
| Reddit r/PelvicFloor, three threads | found |
| Motherly, first-person postpartum pelvic floor article | found |
| Q&A and People-Also-Ask web search | none, summaries only |
| Yelp Summit NJ | blocked (403, earlier same-day run) |
| Neighborhood and city communities | none (earlier same-day run) |

## Result

35 entries: 11 `competitor`, 24 `market`, 0 `client`. Buckets: 13 desired_outcomes, 8 pains, 8 objections, 3 tried_before, 3 triggers.

## Check

`check-voc-research.ts` printed `usable` on the draft and on the saved file. The saved file is byte-identical to the draft and was written with one Write call.

## Notes for the operator

- `goals/audience.md` and `services/` still describe the four-service clinic (runners, older adults with balance worries). The scope audience was copied unchanged from `goals/audience.md`. Update it if the audience narrowed with the offer.
- Quotes about knee replacement, sports injury and vertigo from the previous file were dropped as out of scope.
