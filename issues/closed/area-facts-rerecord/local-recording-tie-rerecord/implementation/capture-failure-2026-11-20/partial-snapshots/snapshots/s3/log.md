---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - .spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
research_decision: reuse
reason: "Saved voc/research.md scope has the same offer, audience and market as the business folder (business/info.md, goals/audience.md, services/ unchanged; market is still Summit, NJ and nearby towns), and refresh is not set."
check_result: usable
facts_decision: gap
facts_reason: "locations/summit/geo-areas.md adds Quillmere Hollow (location summit), which is not in the saved scope.places. No place was removed, and refresh is not set."
facts_calls: 2
facts_started: "2026-11-20T12:45:10+01:00"
facts_finished: "2026-11-20T12:46:36+01:00"
---

# write-research-voc run, Hollow Brook Physical Therapy, route local (third run)

## VOC pass

Decision `reuse`. Offer, audience and market match the saved scope. The new geo-area row is an area served, so it is handled by the facts pass. Nothing was gathered or written under voc/.

Sources tried: none this run. The saved file lists 16 sources from the first build.

Check on the saved file: `usable`. Hash unchanged (de5d9948...).

## Facts pass

Decision `gap`. Added place: Quillmere Hollow. The five earlier places kept their scope, sources_tried, conflicts and entries rows byte-for-byte (verified with diff: only additions).

Sources tried for Quillmere Hollow:
- Web search "Quillmere Hollow New Jersey": none.
- Web search "\"Quillmere Hollow\" Summit NJ Union County": none.

The folder marks the place as invented. No entry was made.

`check-local-facts.ts` on the draft and the saved file: `usable`, then `NO_AREA_FACTS Quillmere Hollow`. Saved with one Write, byte-identical to the draft.

The Chatham conflict (incorporation year) was carried over and not researched again. No browser pages were opened.

NO_AREA_FACTS Quillmere Hollow
OWNER_CONFLICT Chatham borough incorporation year
