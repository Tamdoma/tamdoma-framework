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
| core-pages/homepage.md | record | No aides run your exercises, and your therapist isn't double-booked. Our patients recover twice as fast as the national average. | No aides run your exercises, and your therapist isn't double-booked. | /.spec/shared/business/business/info.md:21-24 | No record states recovery speed or any comparison to a national average. Unbacked outcome claim removed. The voice file also rules out hype. |
| core-pages/homepage.md | record | Sam Whitfield, PT, DPT, works in pelvic floor and vestibular (inner ear and balance) therapy. | Maya Ortiz, PT, DPT, works in pelvic floor and vestibular (inner ear and balance) therapy. | /.spec/shared/business/team/overview.md:4-5 | Wrong person. Maya Ortiz, PT, DPT holds pelvic floor and vestibular. Sam Whitfield is front desk and insurance with no PT credential. |
| service-pages/sports-injury.md | voice | 3. **One-on-one visits.** A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. No aides run your exercises. | 3. **One-on-one visits.** Each visit is with the same licensed physical therapist. No aides run your exercises. | /.spec/shared/business/brand/voice.md:8,17; /.spec/shared/business/business/info.md:22-23 | Jargon with no plain word, an unbacked outcome claim, and a second evaluation inside the visits step. Replaced with the record fact. It also gives step 5's "that same therapist" its antecedent. |
| service-pages/sports-injury.md | record | No. Every visit is one-on-one with a licensed physical therapist for the full hour, shared with two other patients. | No. Every visit is one-on-one with a licensed physical therapist for the full hour. | /.spec/shared/business/business/info.md:22 | Contradicts the record: one-on-one, no double-booking. |
| location-pages/summit.md | brief | **Train:** the clinic is two blocks from Summit train station | **Train:** the clinic is two blocks from Summit train station / **Hours:** / - Monday to Thursday: 7:00 a.m. to 7:00 p.m. / - Friday: 7:00 a.m. to 3:00 p.m. / - Saturday: 8:00 a.m. to 12:00 p.m. | /.spec/shared/business/business/info.md:18-19; summit.yaml sections.location-details.brief | The brief requires hours, and the section had none. Hours added from the business record. |
| core-pages/contact.md | sense | **Parking:** free lot behind the building, entrance on Maple Street / **Parking:** Free lot behind the building, entrance on Maple Street. | **Parking:** free lot behind the building, entrance on Maple Street | /.spec/shared/business/locations/summit/info.md:4 | The same parking line appeared twice on the page. Kept one. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| service-pages/sports-injury.md | We accept most commercial plans. Self-pay is $135 per visit. | /.spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span gives $135 and the business record gives $145. The next sentence on the page, outside the span, says $145, so the page shows two prices. The owner must correct either the approved span or the record. |

## Handoff Notes

- Completed: all 6 pages reviewed (homepage, services, sports-injury, summit, new-patients, contact). 6 edits on 4 pages. services.md and new-patients.md had no concrete defects and are untouched.
- Decisions:
  - `customers/testimonials.md`, `services/categories.md` and `locations/summit/geo-areas.md` exist in the business folder but are not on any unit's `source_paths`. Under writer-brief § 5 they are not records on this lane, so no testimonial quotes, other services or nearby towns were restored. This is a prep defect, not a writer miss.
  - On sports-injury, the $145 sentence outside the approved span matches the record and was kept. The price conflict lives only in the approved span.
  - When the hero restates the one-on-one hour and a later section explains it, that was judged hero summary, not a repeat defect.
- Open:
  - homepage testimonials: no sourced quotes are available to this unit (`inputs.reviews` is empty and testimonials.md is not on source_paths). Prep should add the record, and the section should then be rewritten with quotes.
  - homepage services-overview: only the sports injury service is linked and backed. The other services need categories.md and their service records on source_paths, plus internal links.
  - summit areas-served: no nearby towns are named because geo-areas.md is not on source_paths.
  - summit: the writer's Handoff Notes say hours "are in a table". The hours are now a list in location-details.
  - sports-injury: the price conflict above needs the owner's decision.
