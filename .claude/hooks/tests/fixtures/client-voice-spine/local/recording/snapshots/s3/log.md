---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
research_decision: reuse
reason: "voc/research.md scope matches the business folder: same offer (four services, one-on-one full-hour PT), same audience (goals/audience.md unchanged), same market (Summit, NJ and nearby towns per goals/audience.md). Only locations/summit/geo-areas.md changed since the last run, adding the invented fixture place Quillmere Hollow, which does not change the Summit-area market. refresh not set."
check_result: usable
facts_decision: gap
facts_reason: "Current places from locations/summit/geo-areas.md add Quillmere Hollow (location summit) to the five saved scope.places. No place removed. refresh not set."
facts_calls: 3
facts_started: "2026-11-24T21:23:57+01:00"
facts_finished: "2026-11-24T21:25:20+01:00"
inventory:
  - /.spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - /.spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
---

# write-research-voc: Hollow Brook Physical Therapy (route local, s3)

## VOC pass

Decision `reuse`. Offer, audience and market match the saved scope and `refresh` is not true. `discovery/gather-quotes` and `finalize/save-research` were skipped. `voc/research.md` was not written.

Sources tried: none this run. The saved file lists 18 sources from the 2026-11-24 build.

Check result on the saved `voc/research.md`: `usable`.

## Facts pass

Decision `gap`. Added place: Quillmere Hollow. Unchanged places (Summit, New Providence, Chatham, Berkeley Heights, Madison) kept byte-for-byte, including the Chatham conflict, which was not researched again.

Sources tried for Quillmere Hollow:

- Web search `"Quillmere Hollow" New Jersey`: none. Only similarly named places.
- Web search `Quillmere Hollow Summit NJ Union County`: none. General Summit pages only.
- Wikipedia `Quillmere_Hollow`: none. HTTP 404.

No outside facts found, so no entry was added. No browser pages were opened.

Check on the draft: exit 0, `usable`, `NO_AREA_FACTS Quillmere Hollow`. Draft copied to `facts/local.md` with one Write. The saved file is identical to the draft and passes the check.

## Reply lines

NO_AREA_FACTS Quillmere Hollow
OWNER_CONFLICT Chatham borough incorporation year
