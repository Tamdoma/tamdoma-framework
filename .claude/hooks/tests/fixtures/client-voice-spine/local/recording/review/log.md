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
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md "Hero H1 canonical sources" (core-contact -> inputs.business.name); unit-specs/contact.yaml:15 | The hero H1 must equal inputs.business.name for core-contact. The seo.title form is never the H1 source. |
| location-pages/locations-summit.md | sense | ### Quillmere Hollow / FIXTURE invented place | ### Quillmere Hollow / We also see patients from Quillmere Hollow. | .spec/shared/business/locations/summit/geo-areas.md:10 | The owner's internal note was printed as reader copy. Narrowed to the one thing the record supports: the place is served from the Summit clinic. No area_facts entry exists for it. |
| location-pages/locations-summit.md | record | New Providence took its name after the 1766 church balcony collapse caused no serious injuries. | (removed) | unit-specs/locations-summit.yaml:85-96 (new-providence-01, 1759) | Wrong year (entry says 1759), and it repeats the New Providence line already on the page. |
| service-pages/services-pelvic-floor.md | record | We treat postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. These concerns are personal, and many people put off asking for help. Maya Ortiz, PT, DPT, sees you one-on-one for the full hour, in a private treatment room. | Pelvic floor concerns are personal and can be hard to talk about. | .spec/shared/business/voc/research.md:127-132 | "Many people put off asking for help" has no record; narrowed to the sourced objection. The condition list and the Maya/private-room sentence repeat the hero. |
| service-pages/services-pelvic-floor.md | record | Self-pay is $165 per visit. | (removed) | .spec/shared/business/business/info.md:24 | Wrong price (record is $145) and a repeat of the cost line. |
| service-pages/services-pelvic-floor.md | sense | ### Who will treat me? / Maya Ortiz, PT, DPT, in a private treatment room. | (removed) | writer brief, review rule on repeated passages | Repeats the hero sentence about Maya and the private room. |
| service-pages/services-pelvic-floor.md | sense | ### Do you treat postpartum recovery? / Yes. We also treat incontinence, pelvic pain and post-prostatectomy recovery. | (removed) | writer brief, review rule on repeated passages | Repeats the hero's condition list. |
| service-pages/services-pelvic-floor.md | sense | ### Is every visit with the same therapist? / Yes. You see the same therapist from your evaluation to your discharge, one-on-one for the full hour. | (removed) | writer brief, review rule on repeated passages | Repeats "Your visits" in What to Expect. |
| service-pages/services-pelvic-floor.md | sense | ### What does it cost? / Most commercial plans are accepted. Self-pay is $145 per visit. | (removed) | writer brief, review rule on repeated passages | Word-for-word repeat of "Cost and insurance", which also names who answers insurance questions. |
| service-pages/services-post-surgical-rehab.md | sense | We treat patients after joint replacement, ACL reconstruction, rotator cuff repair and spinal surgery. | (removed) | writer brief, review rule on repeated passages | Repeats the hero's surgery list. |
| service-pages/services-post-surgical-rehab.md | sense | A typical plan is 2 visits per week for 8 to 12 weeks. Each visit is one-on-one for the full hour, with the same therapist from your evaluation to your discharge. No aides run your exercises. | A typical plan is 2 visits per week for 8 to 12 weeks. You see the same therapist from your evaluation to your discharge. No aides run your exercises. | writer brief, review rule on repeated passages | "One-on-one for the full hour" repeats the hero. |
| service-pages/services-post-surgical-rehab.md | record | ### Updates to your surgeon / After each re-evaluation, Dana sends progress notes to your surgeon. | (removed) | .spec/shared/business/services/post-surgical-rehab.md:3 | Repeats the intro's progress-notes sentence, and "to your surgeon" names a recipient the record does not give. |
| service-pages/services-post-surgical-rehab.md | sense | ### Which surgeries do you rehab? / Joint replacement, ACL reconstruction, rotator cuff repair and spinal surgery. | (removed) | writer brief, review rule on repeated passages | Repeats the hero's surgery list. |
| service-pages/services-post-surgical-rehab.md | sense | ### Will you follow my surgeon's protocol? / Yes. Dana coordinates with the protocol and sends progress notes after each re-evaluation. | (removed) | writer brief, review rule on repeated passages | Repeats the intro sentence about Dana and the protocol. |
| service-pages/services-post-surgical-rehab.md | sense | ### How long does rehab take? / A typical plan is 2 visits per week for 8 to 12 weeks. We'll tell you what it will take for you at your evaluation. | (removed) | writer brief, review rule on repeated passages | Repeats "Your visits" and "Your evaluation" in What to Expect. |
| service-pages/services-post-surgical-rehab.md | sense | ### Will I see the same therapist every time? / Yes, from your evaluation to your discharge. | (removed) | writer brief, review rule on repeated passages | Repeats "Your visits". |
| service-pages/services-post-surgical-rehab.md | sense | ### What does it cost? / Most commercial plans are accepted. Self-pay is $145 per visit. | (removed) | writer brief, review rule on repeated passages | Word-for-word repeat of "Cost". |
| service-pages/services-sports-injury.md | sense | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | writer brief, review rule on repeated passages | Repeats the hero's injury list. |
| service-pages/services-sports-injury.md | sense | Each visit is one-on-one for the full hour. You see the same therapist from your evaluation to your discharge, so no one has to start over on your injury. | You see the same therapist from your evaluation to your discharge, so no one has to start over on your injury. | writer brief, review rule on repeated passages | "One-on-one for the full hour" repeats the hero. |
| service-pages/services-sports-injury.md | sense | ### Will I see the same therapist every visit? / Yes. You see the same licensed therapist from your evaluation to your discharge. | (removed) | writer brief, review rule on repeated passages | Repeats "Your visits". |
| service-pages/services-sports-injury.md | sense | ### Which injuries do you treat? / Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | writer brief, review rule on repeated passages | Repeats the hero's injury list. |
| service-pages/services-sports-injury.md | sense | ### What happens before I go back to my sport? / You get return-to-sport testing before discharge. | (removed) | writer brief, review rule on repeated passages | Repeats "Return-to-sport testing". |
| service-pages/services-sports-injury.md | sense | ### How much does a visit cost? / Most commercial plans are accepted. Self-pay is $145 per visit. | (removed) | writer brief, review rule on repeated passages | Word-for-word repeat of "Cost". |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed 6 pages in 3 batches by page_type (core: homepage, contact; location: locations-summit; service: sports-injury, pelvic-floor, post-surgical-rehab). 23 edits on 5 pages. Homepage needed no edits. No approved text exists (no brand/approved-copy.md, no approved markers in the pages), so there are no conflicts.
- Decisions: within a page, the second copy of a repeated passage was removed. Usually that was the FAQ answer, because the body copy came first and often said more. Shared business facts that every page needs (phone, the $145 self-pay and insurance line, the one-on-one full-hour promise) were kept once per page and not removed across sibling pages. Dana's stock line "We'll tell you what's going on and what it will take" comes from brand/voice.md:12 and is used once per page, so it was kept. Every area claim was checked against its page's area_facts. All match except the removed 1766 line. The Chatham 1927 owner claim (conflicts with the 1897 record) appears on no page. Handoff Notes inside the pages sit after the METADATA delimiter and were left unchanged. Some of them now describe removed text: the post-surgical note about who receives progress notes, and the location note about the Quillmere Hollow text.
- Open: the pelvic floor FAQ now has one question, and the post-surgical FAQ has one. The writer could add distinct questions grounded in the VOC objections (insurance cover for postpartum visits, fear of discussing symptoms). Quillmere Hollow is marked in the records as an invented fixture place, so the owner should confirm it before publication. Taste: "supports your bladder and core" (pelvic intro) is loose anatomy. "Recovery usually means getting back to your days" and "Recovery is easier close to home" are vague bridges into the area facts. Contact and homepage say Sam handles scheduling, but the team record says "front desk and insurance". That is a reasonable reading, but the owner should confirm it.
