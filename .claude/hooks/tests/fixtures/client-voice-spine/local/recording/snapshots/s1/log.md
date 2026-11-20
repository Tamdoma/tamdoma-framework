---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
research_decision: build
reason: "no voc/research.md existed under /.spec/shared/business/"
facts_decision: build
facts_reason: "no facts/local.md existed under /.spec/shared/business/"
facts_calls: 8
facts_started: "2026-11-20T16:59:35Z"
facts_finished: "2026-11-20T17:05:42Z"
check_result: usable
facts_check_result: usable
inventory:
  - .spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md
  - .spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - .spec/shared/business/voc/research.md
  - .spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
  - discovery/gather-local-facts
  - finalize/save-local-facts
---

# write-research-voc: Hollow Brook Physical Therapy (route local)

## VOC pass

Decision `build`: no `voc/research.md` existed. Scope came from `business/info.md`, `goals/audience.md`, `services/` and `business/competitors.md`. Market is a place (Summit, NJ and nearby towns), so local-only sources were in scope.

Check result on the draft: `usable` (25 entries: 4 competitor, 21 market, 0 client). Saved with one Write and confirmed byte-identical to the checked draft.

Entries per bucket: pains 8, desired_outcomes 7, tried_before 3, triggers 1, objections 6.

Sources tried:

| Source | Result | Reason |
|---|---|---|
| Client reviews | none | Hollow Brook is a fixture business with no public reviews |
| Summit Physical Therapy Inc, Yelp excerpts on MapQuest | found | review excerpts cut off by the page; quoted up to the cut |
| Summit Physical Therapy Inc, Yelp direct | blocked | HTTP 403 |
| JAG Physical Therapy Summit | blocked | HTTP 403 |
| Professional PT Summit, Zocdoc | blocked | HTTP 403 |
| Atly listings (Professional PT, Summit PT) | none | generated summaries only, not verbatim reviews |
| Ivy Rehab / Professional PT on MapQuest | none | listings were other branches, not Summit |
| PriceScope forum thread | found | patient accounts on one-on-one care and high-volume clinics |
| Ask MetaFilter, knee replacement | found | first-person recovery posts |
| Patient.info, driving with vertigo | found | first-person vertigo posts |
| Straight Dope, BPPV | found | first-person BPPV posts |
| Mayo Clinic Connect | blocked | HTTP 403 |
| Motherly, The Everymom (pelvic floor) | found | first-person postpartum accounts |
| Reddit | blocked | 403 / empty body; mirror refused connection |
| Local communities (r/newjersey etc.) | none | no threads found |
| Q&A / People-Also-Ask | none | no PAA access; results were clinic articles |

## Facts pass

Decision `build`: no `facts/local.md` existed. Places came from `locations/summit/geo-areas.md` (PLB, location `summit`): Summit, New Providence, Chatham, Berkeley Heights, Madison.

Check result on the draft: `usable`, no `NO_AREA_FACTS` lines. 19 entries (Summit 4, New Providence 4, Chatham 3, Berkeley Heights 4, Madison 4). Saved with one Write and confirmed byte-identical to the checked draft. The owner's folder was not edited.

Conflict: Chatham incorporation year. The owner's folder says 1927. Wikipedia (Chatham Borough) says March 1, 1897, and a search snippet of the borough code's seal text says "Incorporated 1897" (the page itself returned 403).

Sources: Wikipedia articles for each place (found), Chatham Borough Wikipedia article (found), eCode360 borough code (blocked, 403). No browser pages were opened in this run.
