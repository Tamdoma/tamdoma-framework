---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: No voc/research.md existed under the business folder.
facts_decision: build
facts_reason: No facts/local.md existed under the business folder.
facts_calls: 8
facts_started: 2026-10-09T19:14:51+02:00
facts_finished: 2026-10-09T19:19:57+02:00
check_result: usable
facts_check_result: usable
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
---

# write-research-voc: Hollow Brook Physical Therapy, route local

## VOC pass

Decision `build`: no `voc/research.md` existed. Scope: one-on-one outpatient PT (post-surgical, sports injury, pelvic floor, vestibular and balance), adults 35-75, market Summit, NJ and nearby towns.

Check result on the draft: `usable` (35 entries: 19 competitor, 16 market, 0 client). Saved with one Write to `/.spec/shared/business/voc/research.md`.

Sources tried:
- Client reviews: none. No public listing exists for Hollow Brook (test fixture).
- Birdeye: blocked (HTTP 403, unavailable page in browser).
- Yelp search: found (snippets). Yelp business pages: blocked (captcha, not bypassed).
- Google Maps reviews for Summit Physical Therapy Inc, JAG, Professional PT, Ivy Rehab, Total PT, Haven Pelvic PT: found (limited view, newest reviews only, some truncated).
- old.reddit.com: blocked (login). Reddit threads: 6 found, 2 read with nothing usable.

## Facts pass

Decision `build`: no `facts/local.md` existed. Places from `locations/summit/geo-areas.md`: Summit, New Providence, Chatham, Berkeley Heights, Madison (location `summit`).

Check result on the draft: `usable`, no `NO_AREA_FACTS` lines. 22 entries, every excerpt verified as an exact substring of the source text. Saved with one Write to `/.spec/shared/business/facts/local.md`.

Owner conflict: Chatham borough incorporation. Folder says 1927. The Congressional Record (June 2, 2015) and Wikipedia say March 1, 1897. Recorded as a `conflicts` row. The owner folder was not edited.

Browser tab opened by this run was closed.
