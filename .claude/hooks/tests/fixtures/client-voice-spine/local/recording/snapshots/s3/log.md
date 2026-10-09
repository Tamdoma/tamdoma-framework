---
skill: write-research-voc
handoff: "/.spec/workspaces/website/orchestrator/handoffs/local-research-s3-001.json"
route: local
date: "2026-10-09"
result: DONE
coverage: complete
research_decision: reuse
reason: "voc/research.md scope matches the folder: same four services and one-on-one hour offer, same audience in goals/audience.md, same market (Summit, NJ and nearby towns). The only folder change is a new geo-areas row, Quillmere Hollow, marked by the owner as an invented fixture place. It adds no customer-language source, so it is handled by the facts pass, not a VOC refresh. refresh not requested."
facts_decision: gap
facts_reason: "locations/summit/geo-areas.md adds one place, Quillmere Hollow (location summit), not in facts/local.md scope.places. No places removed. Only Quillmere Hollow researched; the five unchanged places' scope, sources_tried, conflicts and entries rows kept byte-for-byte. refresh not requested."
facts_calls: 5
facts_started: "2026-10-09T20:12:09+02:00"
facts_finished: "2026-10-09T20:13:51+02:00"
local_plans:
  - discovery/gather-local-facts
  - finalize/save-local-facts
inventory:
  - "/.spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md"
  - "/.spec/shared/business/facts/local.md"
---

# write-research-voc: Hollow Brook PT, local route, s3

## Voice of customer
- Decision: reuse. voc/research.md not written.
- Sources tried: none this run. The saved file lists 23 sources from the earlier build.
- check-voc-research.ts on the saved file: `usable`.

## Local facts
- Decision: gap. One added place, Quillmere Hollow. No outside reads for the other five places.
- Sources tried for Quillmere Hollow, all `none`: Wikipedia full-text search (0 hits), web search for the exact name (no page names it), US Census geocoder (no match), OpenStreetMap Nominatim (empty).
- No entries for Quillmere Hollow. Nothing inferred.
- check-local-facts.ts on the draft: exit 0, `usable`, `NO_AREA_FACTS Quillmere Hollow`. Draft copied to facts/local.md with one Write. Saved file is byte-identical to the draft.
- Saved conflict kept: Chatham, incorporation date of the borough (owner 1927, Congressional Record March 1, 1897). Not researched again. Owner folder not edited.
- No browser pages opened.
