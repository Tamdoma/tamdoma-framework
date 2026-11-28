---
skill: write-research-voc
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md
  - /.spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - /.spec/shared/business/voc/research.md
  - /.spec/shared/business/facts/local.md
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
  - discovery/gather-local-facts
  - finalize/save-local-facts
research_decision: build
reason: "No /.spec/shared/business/voc/research.md existed, so there was no saved scope to compare."
check_result: usable
facts_decision: build
facts_reason: "No /.spec/shared/business/facts/local.md existed. Current places from business/info.md Service Areas: Union County, Morris County (SAB, location null)."
facts_calls: 2
facts_started: "2026-11-26T00:54:39Z"
facts_finished: "2026-11-26T00:56:26Z"
---

# write-research-voc: Hollow Brook Physical Therapy, route local

## VOC pass

Decision `build`. Scope: home-visit PT (post-surgical, sports injury, pelvic floor, vestibular and balance) for adults 35-75 in Summit NJ and nearby towns in Union and Morris County.

Check result on the draft: `usable`. 15 entries saved with one Write.

| source_tag | pains | desired_outcomes | tried_before | triggers | objections |
|---|---|---|---|---|---|
| competitor | 0 | 2 | 0 | 0 | 0 |
| market | 4 | 3 | 3 | 1 | 2 |

Sources tried:

- found: atly listing for Summit Physical Therapy Inc, TexAgs "Ask a PT" thread, Methodist Health System vestibular story, Motherly pelvic floor account.
- none: client website (fixture .example domain, no public reviews), Ivy Rehab Summit press release, Runner's World UK forum (closed), Harvard Health article, Google People-Also-Ask (not read).
- blocked: WebMD (Professional PT), JAG PT Summit page, Zocdoc, Yelp, Mayo Clinic Connect, Reddit, QVC Community, HealthUnlocked, Vestibular Disorders Association. No bot check was bypassed.

Gaps: no client quotes and no post-surgical or home-visit patient quotes. Every forum that has those (Mayo Clinic Connect, Reddit, QVC) blocked automated reads.

## Facts pass

Decision `build`. Two places researched with one Wikipedia read each.

- Union County: 5 entries (history, geography, 2 landmarks, community).
- Morris County: 6 entries (2 history, geography, landmark, neighbourhood, market).
- Conflicts: none. Wikipedia lists Summit as a Union County city, which matches the owner's base location and "home base" note.

`check-local-facts.ts` on the draft: `usable`, no `NO_AREA_FACTS` lines. Saved with one Write. The browser tab this run opened is closed.
