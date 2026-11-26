---
skill: write-research-voc
result: DONE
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
reason: "No voc/research.md existed under the business folder."
facts_decision: build
facts_reason: "No facts/local.md existed under the business folder."
facts_calls: 4
facts_started: 2026-11-26T01:05:29Z
facts_finished: 2026-11-26T01:09:46Z
---

# write-research-voc: Hollow Brook Physical Therapy, local route

Handoff `local-research-s1-001` read first. Route `local`, `refresh` not set.

## VOC pass

Scope: home-visit physical therapy (post-surgical, sports injury, pelvic floor, vestibular and balance) for adults 35-75 in Summit and nearby towns, market Union County and Morris County, NJ.

Check result on the draft: `usable` (31 entries: 4 competitor, 27 market, 0 client). Every quote was matched word for word against the captured page text before the save. Saved to `.spec/shared/business/voc/research.md` with one Write.

Sources tried (26 rows in the file):
- Found: MapQuest listing of Summit Physical Therapy (Yelp excerpts), Experience.com Morristown PT reviews, RunningAHEAD forum, AgingCare Q&A (3 threads), EmpowHER, UPMC HealthBeat, Scary Mommy, Kaiser Permanente Look inside KP.
- None: client reviews (no online listing for Hollow Brook), Experience.com Professional PT profile, WebMD Professional PT, Ivy Rehab press release, BoneSmart, Runner's World UK forum (closed), Harvard Health.
- Blocked: Yelp, JAG PT site, Zocdoc, Reddit, Mayo Clinic Connect, QVC community, vestibular.org, The Everymom, NAFC.

No client quotes exist. Competitor and market quotes never stand for Hollow Brook's outcomes.

## Facts pass

Places from `business/info.md` Service Areas (SAB, `location: null`): Union County, Morris County. Check result on the draft: `usable`, no `NO_AREA_FACTS` lines. 6 entries for Union County, 5 for Morris County, 0 conflicts. Summit is listed as a Union County city, which matches the owner's Summit home base. Saved to `.spec/shared/business/facts/local.md` with one Write.

Sources tried: Wikipedia pages for Union County, Watchung Reservation, Morris County and Morristown National Historical Park, all found.

All browser tabs opened by this run were closed.
