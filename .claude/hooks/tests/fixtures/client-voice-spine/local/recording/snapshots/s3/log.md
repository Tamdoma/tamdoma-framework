---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
research_decision: reuse
reason: "saved voc/research.md scope matches the current offer (business/info.md, services/), audience (goals/audience.md: Summit and nearby towns) and market (Summit, NJ and nearby towns); the only folder change is the new geo-areas row Quillmere Hollow, which the owner marks as an invented place, so the market is unchanged; refresh not set"
facts_decision: gap
facts_reason: "locations/summit/geo-areas.md now has 6 rows; Quillmere Hollow (location summit) was added and is not in the saved scope.places; no places were removed; refresh not set"
facts_calls: 3
facts_started: "2026-11-20T17:07:48Z"
facts_finished: "2026-11-20T17:09:21Z"
check_result: usable
facts_check_result: usable
inventory:
  - .spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - .spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
---

# write-research-voc: Hollow Brook Physical Therapy (route local, run s3)

## VOC pass

Decision `reuse`. Offer, audience and market match the saved scope. `discovery/gather-quotes` and `finalize/save-research` were skipped. `voc/research.md` was not written. Check on the saved file: `usable`. Sources tried are the 18 rows already in the saved file. No new VOC sources were searched.

## Facts pass

Decision `gap`. Added place: Quillmere Hollow (location `summit`). Removed places: none. The five unchanged places keep their scope, `sources_tried`, `conflicts` and `entries` rows byte-for-byte.

Sources tried for Quillmere Hollow:

| Source | Result | Reason |
|---|---|---|
| Web search "Quillmere Hollow" New Jersey | none | no result names the place |
| Web search "Quillmere Hollow" Summit NJ Union County | none | no result names the place |
| Wikipedia Quillmere_Hollow,_New_Jersey | none | HTTP 404 |

Check on the draft: `usable`, with `NO_AREA_FACTS Quillmere Hollow`. Saved to `facts/local.md` with one Write and confirmed byte-identical to the checked draft. The owner's folder was not edited. No browser pages were opened.

Reply lines:

NO_AREA_FACTS Quillmere Hollow
OWNER_CONFLICT Chatham borough incorporation year
