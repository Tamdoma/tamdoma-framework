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
| core-pages/homepage.md | record | Getting back to the thing you love is the point. Our patients recover twice as fast as the national average. | Getting back to the thing you love is the point. | .spec/shared/business/business/info.md:21-24 | No record backs a recovery-speed comparison. Voice file line 16 also bars outcome promises. Removed. |
| core-pages/homepage.md | record | Sam Whitfield, PT, DPT, covers pelvic floor and vestibular care. | Maya Ortiz, PT, DPT, covers pelvic floor and vestibular care. | .spec/shared/business/team/overview.md:4-5 | Maya Ortiz holds pelvic floor and vestibular. Sam Whitfield is front desk and insurance and holds no PT credential. |
| service-pages/sports-injury.md | voice | You get a full hour with a licensed physical therapist. A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | You get a full hour with a licensed physical therapist. | .spec/shared/business/brand/voice.md:8,17 | Jargon with no plain word, and an unbacked outcome claim. Removed. |
| service-pages/sports-injury.md | record | No. Every visit is one-on-one with a licensed physical therapist for the full hour, shared with two other patients. | No. Every visit is one-on-one with a licensed physical therapist for the full hour. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts the one-on-one, no double-booking record. Removed. |
| core-pages/contact.md | sense | When you call or write, say what is bothering you and which days and times could work for a visit. (twice) | When you call or write, say what is bothering you and which days and times could work for a visit. (once) | brief: SKILL.md Step 4 repeat rule | Same sentence repeated within the section. Kept one. |
| location-pages/summit.md | brief | **Train:** The clinic is two blocks from Summit train station. | **Train:** The clinic is two blocks from Summit train station. **Hours:** Mon-Thu 7:00-19:00, Fri 7:00-15:00, Sat 8:00-12:00 | .spec/shared/business/business/info.md:19; unit spec summit.yaml sections.location-details required_topics | The brief requires hours. The page left them out although its Handoff Notes say they were shown. Added from the business record. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| service-pages/sports-injury.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | Approved price $135 conflicts with the record's $145, which the services and new-patients pages use. The span is approved, so it was not edited. The owner must confirm the price. |

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, services, sports-injury, summit, new-patients, contact). 6 edits on 4 pages. Services and new-patients pages unchanged.
- Decisions:
  - `services/categories.md` is not on any unit's `source_paths`, so it is not a record for these units. The homepage and services pages keep the team-record service framing the writer used.
  - Hero value propositions that summarize the one-on-one model again in the next section are kept. The hero is a fixed summary form, so this is not treated as a repeat defect.
  - Summit area rows all describe where the clinic's patients come from, which is the areas-served brief. All five stay as written.
- Open:
  - `voc/research.md` is listed on every unit's `source_paths` but does not exist under `.spec/shared/business/`. The writer's notes cite its contents. Prep should restore it or drop it from `source_paths`.
  - Self-pay price: $135 (approved span on sports-injury) vs $145 (business record and two other pages). Owner to confirm.
  - Writer's Open items stand: full service list, recovery time, visit frequency, accepted plans, first-visit requirements, Sunday hours.
