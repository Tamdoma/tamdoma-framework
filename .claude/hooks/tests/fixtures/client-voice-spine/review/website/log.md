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
| core-pages/homepage.md | record | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. Our patients recover twice as fast as the national average. | (paragraph removed) | .spec/shared/business/business/info.md:21-24 | No record backs the recovery-speed claim. The first sentence repeats what-makes-us-different on the same page, which keeps it. |
| core-pages/homepage.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and nobody is double-booked. | Your licensed physical therapist works with you alone for that hour. No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22 | The first sentence repeated the hero sentence word for word. The hero keeps it. |
| core-pages/homepage.md | record | Sam Whitfield, PT, DPT, sees you in a private treatment room. | Maya Ortiz, PT, DPT, sees you in a private treatment room. | .spec/shared/business/services/pelvic-floor.md:3, .spec/shared/business/team/overview.md:4-5 | Pelvic floor is seen by Maya Ortiz. Sam Whitfield is front desk and holds no PT credentials. |
| service-pages/sports-injury.md | sense | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. The clinic works with Summit High School athletes and adult recreational runners. | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | .spec/shared/business/services/sports-injury.md:3 | The second sentence repeated the hero's audience line on the same page. The hero keeps it. |
| service-pages/sports-injury.md | sense | Dana Kessler, PT, DPT, OCS, is our owner and a board-certified orthopaedic clinical specialist (OCS) whose focus is orthopaedics and sports. | Dana Kessler, PT, DPT, OCS, our owner, is a board-certified orthopaedic clinical specialist who focuses on orthopaedics and sports. | .spec/shared/business/team/overview.md:3 | OCS was stated twice in one sentence. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | Your therapist looks at the injury and tells you what is going on and what it will take. | .spec/shared/business/brand/voice.md:8,12,17 | Jargon with no plain word, and "optimizes your outcomes" has no record. Rewritten in Dana's own phrasing. |
| service-pages/sports-injury.md | record | Every visit is one-on-one for the full hour, shared with two other patients. You see the same therapist each time, and no aides run your exercises. | No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts one-on-one and no double-booking. The one-on-one hour repeated the hero, and the same-therapist line repeats step 4, which keeps it. |
| service-pages/sports-injury.md | sense | Before discharge, you go through return-to-sport testing. | The last step before discharge checks that you are ready to go back to your sport. | .spec/shared/business/services/sports-injury.md:3 | Repeated the service-intro sentence nearly word for word. The intro keeps it. |
| service-pages/sports-injury.md | sense | ### What injuries do you treat? Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (question removed) | .spec/shared/business/services/sports-injury.md:3 | Repeated the service-intro injury list word for word. Two FAQ questions remain, inside the brief's two or three. |
| service-pages/sports-injury.md | sense | Yes. You see the same licensed physical therapist from evaluation to discharge, one-on-one for the full hour. | Yes. The therapist who evaluates you is the one who discharges you. | .spec/shared/business/business/info.md:23 | Repeated the hero's one-on-one hour sentence. The hero keeps it. |
| location-pages/summit.md | sense | Hollow Brook Physical Therapy is at 41 Maple Street in Summit, two blocks from the train station. | Hollow Brook Physical Therapy is one clinic in Summit, NJ, that patients visit in person. | .spec/shared/business/business/info.md:7 | Address and transit repeated the location-details block on the same page, which keeps them. |
| location-pages/summit.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour, with free parking behind the building. | Every visit is one-on-one with a licensed physical therapist for the full hour. | .spec/shared/business/locations/summit/info.md:4 | Parking repeated the location-details Parking line, which keeps it. |
| location-pages/summit.md | brief | (no hours line) | **Hours:** Monday to Thursday 7:00 a.m. to 7:00 p.m., Friday 7:00 a.m. to 3:00 p.m., Saturday 8:00 a.m. to 12:00 p.m. | .spec/shared/business/business/info.md:19 | location-details brief requires hours. The writer's note says hours were converted, but none were on the page. |
| custom-pages/services.md | sense | Whatever brings you in, care starts with an evaluation and ends with discharge. You see the same licensed physical therapist the whole way, and every visit is one-on-one for the full hour. | Whatever brings you in, you see the same licensed physical therapist the whole way. | .spec/shared/business/business/info.md:22-23 | Evaluation-through-discharge and the one-on-one hour repeated the hero lines. The hero keeps them. |
| custom-pages/services.md | sense | Your first visit is an evaluation with a licensed physical therapist, one-on-one for the full hour. They tell you what is going on and what it will take. | Your first visit is an evaluation. Your therapist tells you what is going on and what it will take. | .spec/shared/business/business/info.md:22 | Third statement of the one-on-one hour on the page. The hero keeps it. |
| custom-pages/new-patients.md | sense | The full hour, one-on-one with a licensed physical therapist. If you come in for dizziness or balance, the first visit includes a balance assessment. | A full hour. If you come in for dizziness or balance, that hour includes a balance assessment. | .spec/shared/business/services/vestibular-balance.md:3 | Repeated the hero sentence. The hero keeps it. |
| custom-pages/new-patients.md | sense | You keep seeing the same therapist through to discharge. | (sentence removed) | .spec/shared/business/business/info.md:23 | Repeated the hero's same-therapist sentence. The hero keeps it. |
| core-pages/contact.md | sense | Your first visit is an evaluation, one-on-one with a licensed physical therapist. | Your first visit is an evaluation. | .spec/shared/business/business/info.md:22 | Repeated the hero's licensed-therapist line. The hero keeps it. |
| core-pages/contact.md | brief | **Parking:** Free lot behind the building, entrance on Maple Street. (in contact-methods) | (line removed) | .spec/shared/business/locations/summit/info.md:4 | Duplicate of the visit-info Parking line, which keeps it. Parking belongs to visit-info per the brief. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span states $135. The business record and every other page state $145. Also, brand/voice.md:3 says "Approved copy: none", so the marker's approval source needs owner confirmation. |

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, sports-injury, summit, services, new-patients, contact) in batches by page_type. 19 edits made. All six H1s match their unit spec `seo.h1`. No product pages, so no purchase-fact checks. No unit spec has `area_facts`, so local claims were checked against business records only.
- Decisions: `voc/research.md` does not exist, so no VOC quotes were checked. No unit spec has `inputs.reviews`. The homepage testimonials match `customers/testimonials.md` word for word. Contact keeps phone and email in the hero because its brief requires them in the first sentence. Cross-page repeats were not judged because no `unit_ids` were set. Sports-injury dry needling (prohibited) does not appear.
- Open: Owner to resolve the homepage approved self-pay price ($135 vs $145). Records give no what-to-bring list (new-patients) and no booking form (contact). Post-surgical, pelvic floor and vestibular services have no page routes to link.
