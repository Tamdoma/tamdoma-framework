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
| core-pages/homepage.md | record | You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking. Our patients recover twice as fast as the national average. | (removed) | .spec/shared/business/business/info.md:21-24 | No record backs the recovery-speed claim, and voice.md:16 rules out guarantees. The rest repeated the what-makes-us-different section on the same page. |
| core-pages/homepage.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and nobody is double-booked. | One licensed physical therapist works with you for the whole hour. No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22 | The first sentence repeated the hero sentence word for word on the same page. |
| core-pages/homepage.md | record | Sam Whitfield, PT, DPT, sees you in a private treatment room. | Maya Ortiz, PT, DPT, sees you in a private treatment room. | .spec/shared/business/services/pelvic-floor.md:3 | Sam Whitfield is front desk and insurance (team/overview.md:5) and holds no PT credentials. Maya Ortiz sees pelvic floor patients. |
| service-pages/sports-injury.md | sense | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. The clinic works with Summit High School athletes and adult recreational runners. | We treat running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | .spec/shared/business/services/sports-injury.md:3 | The second sentence repeated the hero's first sentence on the same page. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | Your therapist looks at the injury and tells you what is going on and what it will take. | .spec/shared/business/brand/voice.md:8,12,17 | Jargon with no plain word, and "optimizes your outcomes" is a result no record backs. |
| service-pages/sports-injury.md | record | Every visit is one-on-one for the full hour, shared with two other patients. You see the same therapist each time, and no aides run your exercises. | No aides run your exercises, and nobody is double-booked. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts the one-on-one record. The rest repeated the hero and the discharge step. |
| service-pages/sports-injury.md | sense | ### What injuries do you treat? Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | .spec/shared/business/services/sports-injury.md:3 | The answer repeated the service-intro injury list word for word. Two FAQ questions remain, inside the brief's two or three. |
| location-pages/summit.md | brief | **Transit:** Two blocks from Summit train station. | **Transit:** Two blocks from Summit train station. **Hours:** Monday to Thursday 7:00 a.m. to 7:00 p.m., Friday 7:00 a.m. to 3:00 p.m., Saturday 8:00 a.m. to 12:00 p.m. | .spec/shared/business/business/info.md:19 | The location-details brief requires hours, and the page left them out. |
| custom-pages/services.md | sense | Your first visit is an evaluation with a licensed physical therapist, one-on-one for the full hour. They tell you | Your first visit is an evaluation. Your therapist tells you | .spec/shared/business/business/info.md:22 | Repeated the intro's one-on-one, full-hour sentence on the same page. |
| custom-pages/new-patients.md | sense | You will see the same therapist from evaluation to discharge. | (removed) | .spec/shared/business/business/info.md:23 | Repeated "What happens after" on the same page. The hero keeps the first-visit line its brief asks for. |
| custom-pages/new-patients.md | sense | The full hour, one-on-one with a licensed physical therapist. | The full hour. | .spec/shared/business/business/info.md:22 | Repeated the hero sentence on the same page. |
| core-pages/contact.md | sense | **Parking:** Free lot behind the building, entrance on Maple Street. (contact-methods) | (removed) | .spec/shared/business/locations/summit/info.md:4 | Repeated the visit-info parking line on the same page. Parking belongs to the visit-info brief. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span gives $135 and the record gives $145. The span cites an intake call, and voice.md:3 says "Approved copy: none". The brief says intake forms never count as approved. |

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, sports-injury, summit, services, new-patients, contact) and made 12 edits on 6 pages. Hero H1s match each spec's `seo.h1`. Titles, frontmatter, section markers, the METADATA delimiter and the approved span are unchanged.
- Decisions: Hero summary lines that overlap body sections were kept where the hero brief needs them. Only near-verbatim repeats in body sections were cut. The sports-injury intro and step 3 both mention return-to-sport testing. The intro requires the topic and step 3 is the step itself, so both stay. `voc/research.md` does not exist, so no VoC quotes were checked. No spec carries `inputs.reviews`. The homepage testimonials come from `inputs.testimonials` and match testimonials.md word for word. No spec has `area_facts`. The Summit areas-served lines come from the owner's geo-areas.md folder rows (place and source_path .spec/shared/business/locations/summit/geo-areas.md), and each one ties to the clinic's patients.
- Open: The client needs to settle the homepage self-pay price ($135 approved span vs $145 record) and confirm whether that span is really approved. The records still do not say what to bring to a first visit (new-patients body brief). The homepage uses "OCS" without a plain word (the sports-injury page explains it). Explaining it there is a taste choice.
