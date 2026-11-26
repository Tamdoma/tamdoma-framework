---
skill: write-research-voc
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
  - discovery/gather-local-facts
  - finalize/save-local-facts
inventory:
  - .spec/workspaces/website/user/research/hollow-brook/voc-research-draft.md
  - .spec/workspaces/website/user/research/hollow-brook/local-facts-draft.md
  - .spec/shared/business/voc/research.md
  - .spec/shared/business/facts/local.md
research_decision: build
reason: "No voc/research.md existed under the business folder."
voc_check_result: usable
facts_decision: build
facts_reason: "No facts/local.md existed under the business folder."
facts_calls: 8
facts_started: "2026-11-26T00:08:20Z"
facts_finished: "2026-11-26T00:11:44Z"
---

# write-research-voc: Hollow Brook Physical Therapy, route local

## VOC pass

Decision `build`. Scope: one-on-one outpatient PT (post-surgical, sports injury, pelvic floor, vestibular and balance) for adults 35-75 in Summit, NJ and nearby towns.

Check result on the draft: `usable`. Saved to `/.spec/shared/business/voc/research.md` with one Write, byte-identical to the checked draft.

Entries: 21. By tag: market 17, competitor 4, client 0. By bucket: pains 6, desired_outcomes 3, tried_before 4, triggers 4, objections 4.

Sources tried:
- Client reviews (web search for the client name): none. No public page names the client.
- Summit Physical Therapy, MapQuest listing with Yelp previews: found.
- Total Physical Therapy, Summit, MapQuest listing with Yelp previews: found.
- Yelp, JAG Physical Therapy, Zocdoc: blocked.
- WebMD Professional Physical Therapy listing: none.
- Reddit r/physicaltherapy: blocked.
- Mayo Clinic Connect, QVC Community: blocked.
- BoneSmart forum: found.
- Straight Dope Message Board BPPV thread: found.
- RunningAHEAD injury thread: found.
- Motherly pelvic floor essay: found.
- The Everymom, Vestibular Disorders Association: blocked.
- Q&A and People-Also-Ask: none (not read, Google pages are read only by arch-competition-reader).
- Vitals directory, NPR article: none.

Every quote was matched character for character against the fetched page text before saving.

## Facts pass

Decision `build`. Places: Summit, New Providence, Chatham, Berkeley Heights, Madison, all from `locations/summit/geo-areas.md` (location `summit`).

Check result on the draft: `usable`, no `NO_AREA_FACTS` lines. Saved to `/.spec/shared/business/facts/local.md` with one Write, byte-identical to the checked draft.

Entries per place: Summit 5, New Providence 5, Chatham 3, Berkeley Heights 4, Madison 4. Every excerpt was matched against the fetched Wikipedia page text.

Conflict: Chatham borough incorporation date. Owner folder says 1927. Wikipedia says March 1, 1897, by act of the New Jersey Legislature. The owner's folder was not edited. The borough code page (eCode360) that would confirm it was blocked.

Calls: 5 Wikipedia page fetches, 1 web search, 2 eCode360 fetch attempts.

The browser tab this run opened was closed.
