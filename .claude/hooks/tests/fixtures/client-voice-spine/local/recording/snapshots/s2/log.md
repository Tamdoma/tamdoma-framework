---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - discovery/gather-local-facts
inventory: []
research_decision: reuse
reason: "Saved voc/research.md scope matches the current offer, audience and market from the business folder, and refresh is not true."
voc_check_result: usable
facts_decision: reuse
facts_reason: "Saved facts/local.md scope.places (Summit, New Providence, Chatham, Berkeley Heights, Madison, all location summit) match the current locations/summit/geo-areas.md rows, and refresh is not true."
facts_calls: 0
facts_started: "2026-11-26T00:13:02Z"
facts_finished: "2026-11-26T00:13:02Z"
---

# write-research-voc: Hollow Brook Physical Therapy, route local, second run

## VOC pass

Decision `reuse`. The current scope built from `business/info.md`, `services/`, `goals/audience.md` and `locations/summit/geo-areas.md` matches the saved `scope` in `/.spec/shared/business/voc/research.md`: same offer (one-on-one outpatient PT across four services), same audience (adults 35-75 in Summit and nearby towns), same market (Summit, NJ and New Providence, Chatham, Berkeley Heights, Madison). `refresh` was not set.

`discovery/gather-quotes` and `finalize/save-research` were skipped. Nothing was written under the business folder.

Check result on the saved file: `usable` (21 entries). Sources tried are those recorded in the saved file's `sources_tried` from the build run. No new sources were searched in this run.

## Facts pass

Decision `reuse`. Current places from `locations/summit/geo-areas.md`: Summit, New Providence, Chatham, Berkeley Heights, Madison, all location `summit`. They match the saved `scope.places` by place and location.

No draft was written and `finalize/save-local-facts` was skipped. `check-local-facts.ts` on the saved file printed `usable` with no `NO_AREA_FACTS` lines.

Listed conflict, not researched again: Chatham borough incorporation date. Owner folder says 1927, Wikipedia says March 1, 1897. The owner's folder was not edited.

No outside reads, no browser pages opened.
