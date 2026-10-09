---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: reuse
reason: Saved voc/research.md scope matches the business folder. Offer (business/info.md, services/) and audience (goals/audience.md) are unchanged, and the market is still Summit, NJ and nearby towns. refresh was not requested. The added service-area row is handled by the facts gap.
facts_decision: gap
facts_reason: Current places from locations/summit/geo-areas.md add Quillmere Hollow (location summit) to the saved scope.places. No place was removed and refresh was not requested.
facts_calls: 2
facts_started: 2026-10-09T19:21:34+02:00
facts_finished: 2026-10-09T19:23:01+02:00
check_result: usable
facts_check_result: usable
inventory:
  - /.spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - /.spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
---

# write-research-voc: Hollow Brook Physical Therapy, route local, run s3

## VOC pass

Decision `reuse`. Offer, audience and market match the saved scope. Nothing was written to `voc/research.md` (sha256 78427a4e3ef4540fb4ce69a859f2e9b9130b2fecb63cdab22458a81bfb3b29b4, unchanged). Check result on the saved file: `usable`. No sources tried this run. The s1 sources stay recorded in `voc/research.md`.

## Facts pass

Decision `gap`. Added place: Quillmere Hollow (folder text "FIXTURE invented place"). Only that place was researched.

Sources tried for Quillmere Hollow:
- Web search for "Quillmere Hollow" New Jersey: none. Only similar names were returned.
- Wikipedia article Quillmere_Hollow: none (HTTP 404).

The five unchanged places keep their entries, conflicts and sources_tried rows byte-for-byte (verified with diff: only additions). `check-local-facts.ts` on the draft exited 0 with `usable` and `NO_AREA_FACTS Quillmere Hollow`. Draft copied to `/.spec/shared/business/facts/local.md` with one Write, and the saved file is byte-identical to the draft.

Kept conflict: Chatham borough incorporation year (owner 1927, Congressional Record 1897). Not researched again. The owner folder was not edited. No browser pages were opened.
