---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: reuse
reason: Saved voc/research.md scope matches the business folder (same offer, audience and market) and refresh was not requested.
facts_decision: reuse
facts_reason: Saved facts/local.md scope.places match the current places from locations/summit/geo-areas.md (Summit, New Providence, Chatham, Berkeley Heights, Madison, location summit) and refresh was not requested.
facts_calls: 0
facts_started: 2026-10-09T19:20:52+02:00
facts_finished: 2026-10-09T19:21:30+02:00
check_result: usable
facts_check_result: usable
inventory: []
local_plans:
  - discovery/gather-local-facts
---

# write-research-voc: Hollow Brook Physical Therapy, route local, run s2

## VOC pass

Decision `reuse`. The saved scope (one-on-one outpatient PT with four services, adults 35-75 in Summit and nearby towns, market Summit, NJ and nearby towns) matches `business/info.md`, `goals/audience.md`, `services/` and `locations/summit/geo-areas.md`. No business file changed after the s1 build. `refresh` was not set.

Nothing was written under the business folder. Check result on the saved file: `usable`.

Sources tried: none this run. The s1 sources stay recorded in `voc/research.md` `sources_tried`.

## Facts pass

Decision `reuse`. Current places match the saved `scope.places` by place and location. No outside reads, no browser pages opened.

`check-local-facts.ts` on the saved `facts/local.md`: exit 0, `usable`, no `NO_AREA_FACTS` lines. One `conflicts` row is kept: Chatham borough incorporation year (owner 1927, Congressional Record 1897). Not researched again because the evidence has not changed.

Saved files unchanged:
- `voc/research.md` sha256 78427a4e3ef4540fb4ce69a859f2e9b9130b2fecb63cdab22458a81bfb3b29b4
- `facts/local.md` sha256 9d63b01a8301c54c608d7705294c4ce9a219caeb826e0b8ca179548fa89fdcfb
