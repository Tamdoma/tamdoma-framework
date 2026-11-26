---
skill: write-review-copy
result: DONE
coverage: complete
units: []
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| service-pages/pelvic-floor.md | record | Self-pay is $165 per visit. | (removed) | /.spec/shared/business/business/info.md:24 | The record states self-pay at $145 per visit. The sentence contradicted it and repeated the price the faq section already states correctly ("Self-pay is $145 per visit."), so it is removed and the faq line stays. |
| location-pages/summit.md | record | The Fishawack Festival, first held in 1978, closes South Passaic Avenue and Fire House Plaza each early summer for up to 20,000 visitors. | (removed) | /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml inputs.area_facts id chatham-02 | Row chatham-02 says first held in 1971, not 1978. The sentence also had no tie to physical therapy or visiting the Summit clinic, and no row or record gives one honestly, so it is removed rather than corrected. The page's Handoff Notes already list chatham-02 as left out. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 6 pages whole (core: homepage, contact; service: sports-injury, pelvic-floor, post-surgical-rehab; location: summit) against writer-brief.md, voice.md, the business, team, location and service records and each unit spec. 2 edits made. No approved-copy.md exists and no page carries approved markers. Homepage R.S. review kept word for word. No page mentions dry needling.
- Decisions:
  - Hero value-proposition lines that summarize the one-on-one, same-therapist model (homepage, sports-injury, post-surgical-rehab) were kept. The hero brief and form ask for that promise, and the body sections the briefs require explain it in more detail. They are not treated as repeats.
  - Process steps that name a service-record fact already stated in service-intro (post-surgical-rehab step 2 on the surgeon's protocol, sports-injury step 3 on return-to-sport testing) were kept as steps in the evaluation-to-discharge walk the what-to-expect brief asks for.
  - post-surgical-rehab local-context use of summit-02 (commuter town, Second Watchung Mountain) was kept. It is tied to the reader's own recovery goal and adds no claim beyond the row.
- Open:
  - summit areas-served asks for nearby towns and local area content. Every assigned row was left out as untied, and no record states which towns patients come from. Prep or the owner needs to supply rows that bear on this clinic or the work.
  - The Quillmere Hollow folder row in locations/summit/geo-areas.md is placeholder text ("FIXTURE invented place").
  - Taste: sports-injury step 3 ("you are tested for your return to your sport") reads a little stiff.
