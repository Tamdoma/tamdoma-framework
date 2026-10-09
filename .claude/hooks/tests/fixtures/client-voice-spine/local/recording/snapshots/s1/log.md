---
skill: write-research-voc
handoff: "/.spec/workspaces/website/orchestrator/handoffs/local-research-s1-001.json"
route: local
date: "2026-10-09"
result: DONE
coverage: complete
research_decision: build
reason: "No voc/research.md existed. Built from 43 verbatim quotes (11 competitor reviews, 32 market posts)."
facts_decision: build
facts_reason: "No facts/local.md existed. Built 23 sourced entries across all 5 places in locations/summit/geo-areas.md."
facts_calls: 9
facts_started: "2026-10-09T20:07:09+02:00"
facts_finished: "2026-10-09T20:10:40+02:00"
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
  - discovery/gather-local-facts
  - finalize/save-local-facts
inventory:
  - "/.spec/shared/business/voc/research.md"
  - "/.spec/shared/business/facts/local.md"
  - "/.spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md"
  - "/.spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md"
---

# write-research-voc: Hollow Brook PT, local route, s1

## Voice of customer
- 43 verbatim quotes: 11 competitor (Google reviews of Summit PT Inc, Professional PT Summit, JAG Summit, Ivy Rehab Summit), 32 market (Reddit threads, Houston Methodist blog, FOX Carolina). 0 client quotes.
- 23 sources tried. Blocked: Yelp, The Bump (Cloudflare), Google search (captcha). Google Maps signed-out view shows truncated reviews, so only visible text was used.
- check-voc-research.ts: `usable`.
- Saved file matches the checked draft.

## Local facts
- Places: Summit, New Providence, Chatham, Berkeley Heights, Madison (all from locations/summit).
- 23 entries, at least 4 per place. Every excerpt was checked as a substring of the fetched source text.
- Sources tried: 5 Wikipedia articles (found), Congressional Record E814 June 2, 2015 (found), chathamborough.org (none), chathamtownship-nj.gov history page (blocked, HTTP 526).
- check-local-facts.ts: `usable`, no NO_AREA_FACTS lines.
- Saved file matches the checked draft.

## Conflict
- Chatham, incorporation date of the borough. Owner folder says 1927. Congressional Record and Wikipedia say March 1, 1897. Recorded as a conflicts row, not an entry. Owner folder not edited.
