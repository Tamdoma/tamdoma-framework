---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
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
research_decision: build
reason: No voc/research.md existed under the business folder.
check_result: usable
facts_decision: build
facts_reason: No facts/local.md existed under the business folder. Places from business/info.md service_areas are Union County and Morris County (SAB, location null).
facts_calls: 8
facts_started: 2026-11-24T21:36:37+01:00
facts_finished: 2026-11-24T21:43:47+01:00
---

# write-research-voc: Hollow Brook, local route

## VOC pass

Decision `build`. Scope: home-visit PT (post-surgical, sports injury, pelvic floor, vestibular), adults 35-75, market Summit NJ plus Union and Morris counties.

`check-voc-research.ts` on the draft: `usable`. Saved to `/.spec/shared/business/voc/research.md` with one Write. 23 entries: 11 competitor, 12 market, 0 client.

Sources tried (full rows with reasons in the saved file):
- Found: Luna Summit page, MapQuest Summit Physical Therapy, MapQuest Ivy Rehab Denville, Methodist Fremont Health, UPMC, Kaiser Permanente, HSS (two stories), in-home PT web search.
- None: Hollow Brook client reviews (no public listing), Ivy Rehab Summit search, MapQuest Professional PT Millburn, Patch, aide and double-booking Q&A search.
- Blocked: Yelp, JAG PT, Zocdoc, Reddit, Mayo Clinic Connect, BoneSmart, NPR (timeout), DMC.

## Facts pass

Decision `build`. `check-local-facts.ts` on the draft: `usable`, no `NO_AREA_FACTS` lines. Saved to `/.spec/shared/business/facts/local.md` with one Write. Union County 5 entries, Morris County 8 entries, 0 conflicts. Watchung Reservation acreage differs across county pages, so the entry cites the official Trailside page figure and notes the spread. facts_started was recorded before the first outside read of the run.
