---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
inventory: []
local_plans:
  - discovery/gather-local-facts
research_decision: reuse
reason: "Saved voc/research.md scope has the same offer, audience and market as the business folder, and refresh is not set."
check_result: usable
facts_decision: reuse
facts_reason: "Saved facts/local.md scope.places match the current places in locations/summit/geo-areas.md (Summit, New Providence, Chatham, Berkeley Heights, Madison, location summit), and refresh is not set."
facts_calls: 0
facts_started: "2026-11-20T12:44:16+01:00"
facts_finished: "2026-11-20T12:44:16+01:00"
---

# write-research-voc run, Hollow Brook Physical Therapy, route local (second run)

## VOC pass

Decision `reuse`. Scope was rebuilt from business/info.md, goals/audience.md, services/ and business/competitors.md and matches the saved scope. Nothing was gathered or written under the business folder.

Sources tried: none this run. The saved file lists 16 sources from the earlier build (see its `sources_tried`).

Check on the saved file: `usable`.

## Facts pass

Decision `reuse`. The five current places and their location match the saved `scope.places`. No outside reads, no draft, no write. `finalize/save-local-facts` was skipped.

`check-local-facts.ts` on the saved file printed `usable` with no NO_AREA_FACTS lines. The saved file has one conflicts row: Chatham, borough incorporation year (owner 1927, Wikipedia March 1, 1897). It was not researched again.

No browser pages were opened. Both saved files are unchanged (sha256 research.md de5d9948..., local.md a3106c79...).
