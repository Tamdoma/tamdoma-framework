---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
inventory:
  - .spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - .spec/shared/business/facts/local.md
research_decision: reuse
reason: "Saved voc/research.md scope matches the current offer (four one-on-one PT services), audience (adults 35-75 in Summit and nearby towns) and market (Summit, NJ and nearby towns) from the business folder, and refresh is not true. The new Quillmere Hollow row in geo-areas.md is a service-area change handled by the facts gap pass."
voc_check_result: usable
facts_decision: gap
facts_reason: "Current locations/summit/geo-areas.md adds Quillmere Hollow (location summit) to the saved scope.places. No places were removed. refresh is not true."
facts_calls: 3
facts_started: "2026-11-26T00:13:58Z"
facts_finished: "2026-11-26T00:15:37Z"
---

# write-research-voc: Hollow Brook Physical Therapy, route local, third run

## VOC pass

Decision `reuse`. Offer, audience and market built from `business/info.md`, `services/` and `goals/audience.md` match the saved scope. `refresh` was not set. `discovery/gather-quotes` and `finalize/save-research` were skipped and `voc/research.md` was not written.

Check result on the saved file: `usable`. Sources tried are the ones in the saved file's `sources_tried` from the build run. No new VOC sources were searched.

## Facts pass

Decision `gap`. Added place: Quillmere Hollow (location `summit`, folder text "FIXTURE invented place"). Unchanged places Summit, New Providence, Chatham, Berkeley Heights and Madison kept their entries, conflict and sources_tried rows byte-for-byte. No places removed.

Sources tried for Quillmere Hollow:
- Web search `"Quillmere Hollow" New Jersey`: none. 16 results, none name the place.
- Web search `"Quillmere Hollow"`: none. 16 results, none name the place.
- Wikipedia `Quillmere_Hollow`: none. HTTP 404.

Check result on the draft: `usable`, with `NO_AREA_FACTS Quillmere Hollow`. Saved to `/.spec/shared/business/facts/local.md` with one Write, byte-identical to the checked draft.

Listed conflict, not researched again: Chatham borough incorporation date. Owner folder says 1927, Wikipedia says March 1, 1897. The owner's folder was not edited.

No browser pages were opened.
