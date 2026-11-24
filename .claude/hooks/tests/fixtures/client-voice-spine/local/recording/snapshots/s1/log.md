---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
research_decision: build
reason: "No voc/research.md existed under the business folder."
check_result: usable
facts_decision: build
facts_reason: "No facts/local.md existed under the business folder."
facts_calls: 10
facts_started: "2026-11-24T21:18:34+01:00"
facts_finished: "2026-11-24T21:22:25+01:00"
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

Decision `build`: no `voc/research.md` existed. Scope: outpatient PT (post-surgical, sports injury, pelvic floor, vestibular), adults 35-75, market Summit NJ and nearby towns.

Check result on the draft: `usable`. Saved with one Write to `/.spec/shared/business/voc/research.md`.

Entries: 20 (competitor 2, market 18, client 0). Buckets: pains 6, desired_outcomes 5, tried_before 5, objections 3, triggers 1. No client reviews exist online, so no entry speaks for the client's own outcomes.

Sources tried:
- Client reviews (web search): none
- Yelp, JAG PT, Zocdoc competitor pages: blocked (403)
- Atly listing for Summit Physical Therapy Inc: found
- BoneSmart forum (2 threads): found
- Mayo Clinic Connect (2 pages): blocked (403)
- Reddit: blocked (not fetchable), search none
- Runners World UK forum: none (closed)
- Kinesis PT blog (runner complaints): found
- Scary Mommy postpartum essay: found
- NAFC, vestibular.org: blocked (403)
- Hearing Health Matters vestibular account: found
- People-Also-Ask: none (not available through the search tool)

## Facts pass

Decision `build`: no `facts/local.md` existed. Places from `locations/summit/geo-areas.md`: Summit, New Providence, Chatham, Berkeley Heights, Madison. One Wikipedia page per place, each excerpt checked word for word against the plain-text API extract.

Check result: `usable`, no `NO_AREA_FACTS` lines. Saved with one Write to `/.spec/shared/business/facts/local.md`. 19 entries (Chatham 3, others 4 each).

Conflict: Chatham borough incorporation. Owner says 1927. Wikipedia says March 1, 1897. Logged as a `conflicts` row. The owner folder was not edited.
