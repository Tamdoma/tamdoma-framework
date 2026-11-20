---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| core-pages/homepage.md | sense | You see the same therapist from evaluation to discharge. No aides run your exercises, and no one double-books your hour. | (removed) | writer-brief.md, 6. Clear sentences | Repeats the what-makes-us-different sentences on the same page ("You see the same therapist from evaluation to discharge..." and "Aides do not run your exercises..."). Kept there, where the brief asks for it. |
| core-pages/homepage.md | brief | (missing) | ### Vestibular and Balance Therapy / For dizziness, vertigo and fall risk in older adults. Your first visit includes a balance assessment. | .spec/shared/business/services/categories.md:8, .spec/shared/business/services/vestibular-balance.md:3 | services-overview required topic is "Each service the clinic offers". Vestibular and balance therapy was missing. No link, because the manifest has no vestibular page. BPPV left out to avoid jargon with no plain word. |
| service-pages/sports-injury.md | sense | **3. Return-to-sport testing.** Before discharge, we test you for return to sport. / **4. Discharge.** You finish with the same therapist who evaluated you. | **3. Discharge.** After return-to-sport testing, you finish with the same therapist who evaluated you. | writer-brief.md, 6. Clear sentences | Step 3 repeated the service-intro sentence "Before discharge, we test you for return to sport." word for word. Kept in service-intro (required topic). |
| service-pages/sports-injury.md | sense | ## Athletes and Runners in Summit / We treat Summit High School athletes and adult recreational runners at [Our Summit clinic](/locations/summit/). | ## Rehab at Our Summit Clinic / [Our Summit clinic](/locations/summit/) is two blocks from Summit train station, with a free parking lot behind the building. | .spec/shared/business/locations/summit/info.md:4-5 | Repeated the service-intro sentence "We work with Summit High School athletes and adult recreational runners." Replaced with clinic access facts from the location record. Internal link kept. |
| service-pages/pelvic-floor.md | record | Self-pay is $165 per visit. | (removed) | .spec/shared/business/business/info.md:24 | Wrong price. The record says $145 per visit. The correct price already appears in the FAQ on this page, so the line is removed rather than corrected. |
| service-pages/pelvic-floor.md | sense | Every visit takes place in a private treatment room, one-on-one for the full hour. | Every visit takes place in a private treatment room. | writer-brief.md, 6. Clear sentences | "one-on-one for the full hour" repeated step 2 ("Every visit is one-on-one for the full hour."). Kept in step 2. |
| service-pages/post-surgical-rehab.md | sense | Dana Kessler, PT, DPT, OCS (board-certified orthopaedic clinical specialist), coordinates with your surgeon's protocol and sends progress notes after each re-evaluation. | Dana Kessler, PT, DPT, OCS (board-certified orthopaedic clinical specialist), coordinates with your surgeon's protocol. | writer-brief.md, 6. Clear sentences | Progress notes repeated step 3 ("Dana sends progress notes after each re-evaluation."). Kept in step 3. |
| service-pages/post-surgical-rehab.md | sense | **1. Evaluation.** Your therapist tells you what's going on and what it will take, and coordinates with your surgeon's protocol. | **1. Evaluation.** Your therapist tells you what's going on and what it will take. | writer-brief.md, 6. Clear sentences | Protocol clause repeated service-intro. Kept in service-intro (required topic "Following the surgeon's protocol"). |
| service-pages/post-surgical-rehab.md | sense | **2. Treatment visits.** A typical plan is two visits per week for 8 to 12 weeks. Every visit is one-on-one for the full hour. | **2. Treatment visits.** Every visit is one-on-one for the full hour. | writer-brief.md, 6. Clear sentences | Plan length repeated the FAQ answer word for word. Kept in the FAQ "How long will rehab take?". |
| location-pages/summit.md | record | Chatham holds the Fishawack Festival at the start of summer, first held in 1978. | (removed) | spec area_facts chatham-02; .spec/shared/business/facts/local.md:140-149 | Wrong year (row says 1971). The row also has no tie to the clinic, and the writer's own notes list chatham-02 as left out. Removed instead of corrected. |
| location-pages/summit.md | record | We serve Summit and nearby towns, including New Providence, Chatham, Berkeley Heights, Madison and Quillmere Hollow. | We serve Summit and nearby towns, including New Providence, Chatham, Berkeley Heights and Madison. | spec area_facts folder row Quillmere Hollow (locations/summit/geo-areas.md); .spec/shared/business/facts/local.md:274-275 | The only records on Quillmere Hollow mark it as an invented place that no public source names. Naming it as a served town is unsupported. |
| location-pages/summit.md | record | Most of the Murray Hill neighborhood lies in New Providence, and the rest lies in Berkeley Heights. | That includes Murray Hill, a neighborhood that lies mostly in New Providence, with the rest in Berkeley Heights. | spec area_facts new-providence-01; .spec/shared/business/locations/summit/geo-areas.md:6,8 | Row stood alone with no link to the clinic. Tied to the areas served: New Providence and Berkeley Heights are served towns, so Murray Hill is covered. No claim beyond the row and the records. |
| location-pages/summit.md | record | Decisions: ... Named Quillmere Hollow from the folder row as a place only, with no claim added. ... / Open: ... so only the place name is used. | Decisions: ... Quillmere Hollow is not named, because its only records say it is an invented place no public source names. ... / Open: ... so it is left out. The client should confirm whether this place exists. | .spec/shared/business/facts/local.md:274-275 | Handoff Notes updated to match the copy edit above. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

None. No page carries an approved marker, and brand/approved-copy.md does not exist (voice.md:3 states "Approved copy: none").

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, contact, sports-injury, pelvic-floor, post-surgical-rehab, summit) in three page_type batches (core, service, location). 13 edits on 5 pages. contact.md had no defect and is untouched. All H1s match each spec's seo.h1. No page mentions dry needling. No titles, frontmatter, section markers or METADATA delimiters changed.
- Decisions: Within-page repeats were removed from step and section prose, keeping the copy in the section whose brief requires it. FAQ answers that restate a fact from another section in their own words were kept, because they answer a distinct patient question. Short hero summary clauses were kept unless a whole sentence was copied. Cross-page repeats were not judged (no unit_ids set); content-writing-verify decides them. Homepage quotes two of three testimonials, which the brief allows ("one or two").
- Open: Quillmere Hollow (locations/summit/geo-areas.md) and Larkspur Glen (geo-areas.md:11, not in the summit spec) are marked as invented fixture places. The client should confirm them. The summit areas-served section could name the patient groups geo-areas.md gives per town (post-surgical from New Providence, runners from Chatham, balance from Berkeley Heights, pelvic floor referrals from Madison). This is a taste call, not a defect. The homepage hero says the clinic helps people "recover from surgery and injury", which undersells pelvic floor and balance care. Also a taste call.
