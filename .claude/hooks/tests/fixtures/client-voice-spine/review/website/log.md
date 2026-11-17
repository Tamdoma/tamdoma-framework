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
| core-pages/homepage.md | record | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. Our patients recover twice as fast as the national average. | (removed) | .spec/shared/business/business/info.md:22-23 | No record backs the recovery-speed claim, and the voice file forbids guarantees. The rest repeats the what-makes-us-different section on the same page, which keeps it. |
| core-pages/homepage.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and nobody is double-booked. | Your therapist is with you for the full hour. No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22 | The first sentence repeated the hero sentence word for word. The hero keeps it. |
| core-pages/homepage.md | record | For postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. Sam Whitfield, PT, DPT, sees you in a private treatment room. | For postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. Maya Ortiz, PT, DPT, sees you in a private treatment room. | .spec/shared/business/services/pelvic-floor.md:3, .spec/shared/business/team/overview.md:4-5 | Maya Ortiz treats pelvic floor. Sam Whitfield is front desk and holds no PT credentials. |
| core-pages/homepage.md | record | Call [(908) 555-0142](tel:+19085550142) or [book a one-on-one visit](/contact/) online. | Call [(908) 555-0142](tel:+19085550142) or [book a one-on-one visit](/contact/). | .spec/shared/business/business/info.md:9-10 | No record names online booking. The contact page offers phone and email only. |
| service-pages/sports-injury.md | sense | Sports injury rehabilitation for adult recreational runners, Summit High School athletes and anyone else sidelined by an injury. | Sports injury rehabilitation for athletes and runners in Summit who are sidelined by an injury. | .spec/shared/business/services/sports-injury.md:3 | The named groups repeated the service-intro sentence on the same page, which keeps the specifics. |
| service-pages/sports-injury.md | sense | a board-certified orthopaedic clinical specialist (OCS) whose focus | a board-certified orthopaedic clinical specialist whose focus | .spec/shared/business/business/info.md:13 | OCS already follows the name in the same sentence. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | Your therapist looks at the injury and explains what is going on. | .spec/shared/business/brand/voice.md:8,12,17 | Jargon and an outcome promise no record backs. Dana names the body part and explains plainly. |
| service-pages/sports-injury.md | record | Every visit is one-on-one for the full hour, shared with two other patients. You see the same therapist each time, and no aides run your exercises. | Your therapist works with you for the full hour, and no aides run your exercises. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts the one-on-one, no double-booking record. The same-therapist line repeated step 4 and the FAQ on this page, which keep it. |
| service-pages/sports-injury.md | sense | Before discharge, you go through return-to-sport testing. | Testing checks that you are ready to go back to your sport. | .spec/shared/business/services/sports-injury.md:3 | Repeated the service-intro sentence word for word. The step now says what the step is for. |
| service-pages/sports-injury.md | sense | ### What injuries do you treat? Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | sports-injury.yaml faq brief (two or three questions) | Repeated the service-intro injury list on the same page, which keeps it. Two questions remain. |
| service-pages/sports-injury.md | sense | Yes. You see the same licensed physical therapist from evaluation to discharge, one-on-one for the full hour. | Yes. You see the same licensed physical therapist from evaluation to discharge. | .spec/shared/business/business/info.md:23 | The full-hour clause repeated the hero and step 2 on the same page. |
| location-pages/summit.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour, with free parking behind the building. | Every visit is one-on-one with a licensed physical therapist for the full hour. | .spec/shared/business/locations/summit/info.md:4 | Joined two unrelated facts in one sentence. Parking stays in location-details on this page. |
| location-pages/summit.md | brief | **Transit:** Two blocks from Summit train station. | **Transit:** Two blocks from Summit train station. **Hours:** Monday to Thursday 7:00 a.m. to 7:00 p.m., Friday 7:00 a.m. to 3:00 p.m., Saturday 8:00 a.m. to 12:00 p.m. | .spec/shared/business/business/info.md:19 | The location-details brief requires hours, and the page left them out. |
| custom-pages/services.md | sense | You see the same licensed physical therapist the whole way, and every visit is one-on-one for the full hour. No aides run your exercises, and nobody is double-booked. Most commercial plans are accepted, and self-pay is $145 per visit. | You see the same licensed physical therapist the whole way. No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22-24 | The full-hour clause repeated the hero on this page. The price line repeated sibling page custom-pages/new-patients.md, where it stays under Cost and insurance. |
| custom-pages/services.md | sense | Your first visit is an evaluation with a licensed physical therapist, one-on-one for the full hour. They tell you what is going on and what it will take. | Your first visit is an evaluation with a licensed physical therapist. | .spec/shared/business/brand/voice.md:12 | The full-hour clause repeated the hero on this page. The what-it-will-take line repeated sibling page custom-pages/new-patients.md, where it stays in the intro. |
| custom-pages/new-patients.md | sense | Your first visit is one-on-one with a licensed physical therapist for the full hour. You will see the same therapist from evaluation to discharge. | Your first visit is an evaluation with a licensed physical therapist. Here is what to expect. | .spec/shared/business/business/info.md:22-23 | Both sentences repeated the body section on this page (How long the visit runs, What happens after), which keeps them. |
| custom-pages/new-patients.md | sense | No aides run your exercises, and nobody is double-booked. | (removed) | .spec/shared/business/business/info.md:22 | Repeated sibling page custom-pages/services.md, where it stays in the intro. |
| custom-pages/new-patients.md | sense | If you come in for dizziness or balance, the first visit includes a balance assessment. | (removed) | .spec/shared/business/services/vestibular-balance.md:3 | Repeated sibling page custom-pages/services.md word for word, where it stays in the body. |
| core-pages/contact.md | sense | Every visit is with a licensed physical therapist for the full hour. | (removed) | .spec/shared/business/business/info.md:22 | Repeated sibling page core-pages/homepage.md, where it stays in the hero. The contact hero's job is how to reach the clinic. |
| core-pages/contact.md | sense | **Parking:** Free lot behind the building, entrance on Maple Street. (contact-methods) | (removed) | .spec/shared/business/locations/summit/info.md:4 | Repeated the visit-info parking line on the same page, which keeps it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 ("self-pay at $145 per visit"), and brand/voice.md:3 ("Approved copy: none.") | The approved span states $135. The business record and every other page state $145. Voice.md also records no approved copy, so the marker's approval needs confirming. |

## Handoff Notes

- Completed: Reviewed all 6 pages in batches by page_type (core: homepage, contact. service: sports-injury. location: summit. custom: services, new-patients). Made 20 edits. Flagged 1 approved-text conflict.
- Decisions: Hero lines kept the core one-on-one fact where the brief asks for it, and later same-page repeats were trimmed. Cross-type repeats (for example, the full-hour line on homepage and summit) were left, since only same-type pages are siblings. brand/approved-copy.md and voc/research.md do not exist, so voice came from brand/voice.md alone and no VOC quotes were checked. Summit has no area_facts, so its local claims were checked against business records only.
- Open: The homepage approved price ($135 vs $145) needs a decision from Dana Kessler. New-patients still cannot cover "what to bring" because no record lists it. Records give no detail on what return-to-sport testing includes. Summit hero repeats the transit and street facts from location-details in short form, which is a taste call.
