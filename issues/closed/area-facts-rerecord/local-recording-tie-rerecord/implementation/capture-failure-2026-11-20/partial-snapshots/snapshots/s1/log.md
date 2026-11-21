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
reason: "No voc/research.md existed under the business folder."
check_result: usable
facts_decision: build
facts_reason: "No facts/local.md existed under the business folder."
facts_calls: 6
facts_started: "2026-11-20T12:36:10+01:00"
facts_finished: "2026-11-20T12:43:21+01:00"
---

# write-research-voc run, Hollow Brook Physical Therapy, route local

## VOC pass

Decision `build`: no saved research file. Scope came from business/info.md, goals/audience.md, services/ and business/competitors.md. Testimonials were read as context only.

Check on the draft and on the saved file: `usable`. 19 entries: 7 competitor (Summit Physical Therapy, JAG Physical Therapy Summit), 12 market (forums). Buckets: 9 pains, 6 desired_outcomes, 2 tried_before, 2 triggers, 0 objections. No client entries: the client has no public reviews.

Sources tried:
- Client reviews (web search): none.
- Summit Physical Therapy on MapQuest (Yelp excerpts): found.
- Summit Physical Therapy on Atly: found.
- JAG Physical Therapy Summit on Atly: found.
- JAG Summit page: none (page not found).
- Zocdoc profile: blocked (403).
- Professional Physical Therapy on WebMD: blocked (403).
- Ivy Rehab Summit (web search): none.
- Reddit r/physicaltherapy: blocked (reddit.com not fetchable, mirror refused).
- Mayo Clinic Connect: blocked (403).
- patient.info rotator cuff thread: found.
- Straight Dope BPPV thread: found.
- Mumsnet postpartum leaking thread: found.
- Slowtwitch ITBS thread: found.
- Q&A on aides vs one-on-one care (web search): none.
- NPR therapy cost article: blocked (timeout).

Quotes were taken through WebFetch, which reads pages through a summarizing model. Each quote was requested character for character, but a writer should open the source before quoting publicly.

## Facts pass

Decision `build`: no saved facts file. Places: Summit, New Providence, Chatham, Berkeley Heights, Madison, all from locations/summit/geo-areas.md (location `summit`).

`check-local-facts.ts` printed `usable` with no NO_AREA_FACTS lines on the draft and the saved file. 19 entries: Summit 4, New Providence 4, Chatham 3, Berkeley Heights 4, Madison 4.

One conflict: Chatham borough incorporation. The owner says 1927. Wikipedia says March 1, 1897. Logged as a conflicts row. The owner's folder was not edited.

facts_calls counts 5 Wikipedia fetches and 1 web search. No exact timestamp was taken before the first facts read, so facts_started is the run start time, an earlier bound.

No browser pages were opened.
