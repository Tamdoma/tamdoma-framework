---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: "No voc/research.md existed under /.spec/shared/business/."
facts_decision: build
facts_reason: "No facts/local.md existed under /.spec/shared/business/."
facts_calls: 19
facts_started: "2026-10-09T21:07:11+02:00"
facts_finished: "2026-10-09T21:12:38+02:00"
check_result: usable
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

# write-research-voc: Hollow Brook, local route, s1

## VOC pass

Decision `build`. Scope: home-visit PT (post-surgical, sports injury, pelvic floor, vestibular and balance) for adults 35-75 in Summit, NJ and nearby Union and Morris County towns.

Check result: `usable` on the draft and on the saved file. 26 entries: 20 `market`, 6 `competitor`, 0 `client`. Buckets: pains 8, desired_outcomes 6, tried_before 5, triggers 4, objections 3. Every quote was re-fetched and matched word for word against its page before the save.

Sources tried:
- Client reviews (Google Maps and web search for Hollow Brook): none. The business is a fixture with no public listing.
- Google Maps reviews for Summit Physical Therapy Inc, Professional PT Summit, JAG PT Summit, Ivy Rehab Summit: found (limited signed-out view, text truncated, only full sentences used).
- Yelp search: found, snippets only, unused. Yelp business pages: blocked (captcha). Birdeye: blocked.
- Google People-Also-Ask: blocked (captcha).
- Mayo Clinic Connect knee replacement thread: found. Mayo BPPV thread: none (410). BoneSmart: blocked (403).
- Reddit r/BPPV (2 threads), r/physicaltherapy (2 threads), r/Kneereplacement (2), r/beyondthebump (1), r/running (1): found. One r/physicaltherapy "Summit" hit was about a CEU platform: none.

## Facts pass

Decision `build`. Places from `business/info.md` Service Areas: Union County, Morris County (SAB, `location: null`).

Check result: `usable`, no `NO_AREA_FACTS` lines. 6 entries per place. No conflicts: no outside source disagreed with the owner's text.

Sources tried: Wikipedia (Union County, Summit, Morris County), ucnj.org Trailside page (found), ucnj.org Watchung page (none, 404), Atlantic Health Overlook page (blocked, DNS), nps.gov Morristown NHP (found), morrisparks.net Patriots' Path (found). `facts_calls` counts 1 web search, 13 research page fetches and 5 verification re-fetches.

## Notes for the operator

- No client quotes exist, so writers have no customer words about Hollow Brook's own results.
- The folder says the business has no clinic, but `services/pelvic-floor.md` says "in a private treatment room". The folder was not edited.
- The browser tab this run opened was closed.
