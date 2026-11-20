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
| core-pages/homepage.md | record | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. Our patients recover twice as fast as the national average. | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. | /.spec/shared/business/business/info.md:21-24 | No record backs a recovery-speed claim. The voice file also rules out guarantees (brand/voice.md:16). |
| core-pages/homepage.md | sense | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. | (removed) | what-makes-us-different section, same page | Repeats the what-makes-us-different section on the same page. The hero keeps its first sentence and CTA. |
| core-pages/homepage.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and nobody is double-booked. | Your therapist works with you, and only you, for the whole hour. No aides run your exercises, and nobody is double-booked. | /.spec/shared/business/business/info.md:22 | The first sentence repeated the hero sentence word for word. The section keeps its required topic in new words. |
| core-pages/homepage.md | record | For postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. Sam Whitfield, PT, DPT, sees you in a private treatment room. | For postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. Maya Ortiz, PT, DPT, sees you in a private treatment room. | /.spec/shared/business/services/pelvic-floor.md:3, /.spec/shared/business/team/overview.md:4-5 | Pelvic floor is seen by Maya Ortiz. Sam Whitfield is front desk and holds no PT or DPT credential. |
| service-pages/sports-injury.md | sense | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. The clinic works with Summit High School athletes and adult recreational runners. | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | hero section, same page | The second sentence repeats who the service helps, which the hero's first sentence already states. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | Your therapist looks at the injury and tells you what is going on and what it will take. | /.spec/shared/business/brand/voice.md:8,12,17 | Jargon with no plain word next to it, and an unbacked outcome claim. Rewritten in Dana's words. |
| service-pages/sports-injury.md | record | Every visit is one-on-one for the full hour, shared with two other patients. You see the same therapist each time, and no aides run your exercises. | You see the same therapist each time, and no aides run your exercises. | /.spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts one-on-one visits with no double-booking. The remaining one-on-one clause repeated the hero. |
| service-pages/sports-injury.md | sense | Before discharge, you go through return-to-sport testing. | This is the last step before discharge. | service-intro section, same page | Repeated the service-intro sentence on return-to-sport testing. The step heading still names the test. |
| service-pages/sports-injury.md | sense | ### What injuries do you treat? Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | service-intro section, same page | Repeats the injury list in service-intro word for word. The FAQ keeps two questions, within the brief's two or three. |
| service-pages/sports-injury.md | sense | Yes. You see the same licensed physical therapist from evaluation to discharge, one-on-one for the full hour. | Yes. You see the same therapist from evaluation to discharge. | hero section, same page | The one-on-one, full-hour clause repeated the hero. |
| location-pages/summit.md | sense | Hollow Brook Physical Therapy is at 41 Maple Street in Summit, two blocks from the train station. Every visit is one-on-one with a licensed physical therapist for the full hour, with free parking behind the building. | Hollow Brook Physical Therapy is at 41 Maple Street in Summit. Every visit is one-on-one with a licensed physical therapist for the full hour. | location-details section, same page | Transit and parking repeated the location-details lines on the same page. |
| location-pages/summit.md | brief | **Transit:** Two blocks from Summit train station. | **Transit:** Two blocks from Summit train station. **Hours:** Monday to Thursday 7:00 a.m. to 7:00 p.m., Friday 7:00 a.m. to 3:00 p.m., Saturday 8:00 a.m. to 12:00 p.m. | /.spec/shared/business/business/info.md:19 | location-details required topic "Address, parking, transit and hours" was missing hours. |
| custom-pages/services.md | sense | Every visit is with a licensed physical therapist for the full hour. | (removed) | intro section, same page | Repeats the intro's one-on-one, full-hour sentence. |
| custom-pages/services.md | sense | Your first visit is an evaluation with a licensed physical therapist, one-on-one for the full hour. They tell you what is going on and what it will take. | Your first visit is an evaluation. Your therapist tells you what is going on and what it will take. | intro section, same page | The one-on-one, full-hour clause repeated the intro. |
| custom-pages/new-patients.md | sense | You will see the same therapist from evaluation to discharge. | (removed) | body section "What happens after", same page | Repeats the "What happens after" line on the same therapist through discharge. |
| custom-pages/new-patients.md | sense | The full hour, one-on-one with a licensed physical therapist. If you come in for dizziness or balance, the first visit includes a balance assessment. | The full hour. If you come in for dizziness or balance, the first visit includes a balance assessment. | hero section, same page | The one-on-one clause repeated the hero sentence. |
| core-pages/contact.md | sense | **Parking:** Free lot behind the building, entrance on Maple Street. | (removed from contact-methods) | visit-info section, same page | The parking line appeared word for word in both contact-methods and visit-info. It stays in visit-info, whose brief asks for it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | /.spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span states $135. The business record and every unit spec state $145. Also, brand/voice.md:3 says "Approved copy: none", so the marker's approval needs owner confirmation. |

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, sports-injury, summit, services, new-patients, contact). Made 17 edits across all 6 pages. Found 1 approved-text conflict on the homepage.
- Decisions: Repeats across pages were not judged, since no unit_ids were set. Content-writing-verify owns those. Within-page repeats were cut from the section whose brief does not require the passage. The hero CTA line was left alone. The homepage keeps two of the three testimonials, which fits the brief's "one or two". The spec has no inputs.reviews key. voc/research.md and brand/approved-copy.md do not exist, so voice was judged only against brand/voice.md. New-patients still sends readers to the phone for what to bring, because the records are silent (spec source note).
- Open: The owner must confirm the homepage self-pay price inside the approved span ($135 vs $145). The approved span stays unedited until then. The sports-injury return-to-sport step stays thin until the owner says what the testing includes.
