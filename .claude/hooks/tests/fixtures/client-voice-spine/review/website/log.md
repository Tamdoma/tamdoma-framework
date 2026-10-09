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
| core-pages/homepage.md | record | One-on-one physical therapy in Summit, NJ. Our patients recover twice as fast as the national average. You work with a licensed physical therapist for the full hour, with no aides running your exercises and no double-booking. | One-on-one physical therapy in Summit, NJ. You work with a licensed physical therapist for the full hour, with no aides running your exercises and no double-booking. | writer brief "5. Facts only from records"; .spec/shared/business/business/info.md:21-24 | No record supports a recovery-speed comparison. Removed. It is also a hype claim the voice rules out (brand/voice.md:16). |
| core-pages/homepage.md | record | One-on-one pelvic floor care with Sam Whitfield, PT, DPT. | One-on-one pelvic floor care with Maya Ortiz, PT, DPT. | .spec/shared/business/services/pelvic-floor.md:3; .spec/shared/business/team/overview.md:4-5 | Pelvic floor is seen by Maya Ortiz. Sam Whitfield is front desk and insurance and holds no PT, DPT credentials. |
| service-pages/sports-injury.md | sense | You work one-on-one with the same licensed physical therapist for the full hour, shared with two other patients. | You work one-on-one with the same licensed physical therapist for the full hour. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts one-on-one and the no double-booking record. Removed. |
| service-pages/sports-injury.md | brief | - Running injuries / - Tennis elbow / - Golf elbow / - Ankle sprains | - Running injuries / - Tennis elbow / - Golf elbow / - Ankle sprains / - Hamstring strains | .spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml service_details.conditions; .spec/shared/business/services/sports-injury.md:3 | The "We treat" list dropped hamstring strains, which the spec, the record, the hero and the FAQ all name. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. We tell you what is going on and what it will take. | We tell you what is going on and what it will take. | .spec/shared/business/brand/voice.md:8,17; writer brief "5. Facts only from records" | Jargon with no plain word next to it, and an outcome claim no record supports. Removed. The remaining line is Dana's own phrasing. |
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md:253 (core-contact -> inputs.business.name) | Hero H1 must equal inputs.business.name. The writer used seo.title, which is never the H1 source. Frontmatter and meta titles are untouched. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 "Most commercial plans accepted, plus self-pay at $145 per visit." | The approved span states a $135 self-pay price. The business record and every other page state $145. Left unedited. The owner must confirm the price. |

## Handoff Notes

- Completed: Reviewed 4 pages in 4 single-page batches by page_type (core-homepage, service-page, location-page, core-contact): homepage, sports-injury, summit, contact. Made 6 edits across homepage, sports-injury and contact. Summit needed no edits. Its H1 "Summit" equals inputs.primary_location.
- Decisions: Contact H1 changed to the business name per the contracts.md canonical source rule. The writer's note under METADATA still says the H1 matches the SEO title. That note sits after the delimiter, so it was left as is. In the sports-injury evaluation step, the jargon sentence was removed rather than rewritten, because no record describes what the evaluation includes.
- Open: The $135 vs $145 self-pay conflict on the homepage needs the owner. `.spec/shared/business/voc/research.md` does not exist, so no voice-of-customer research was checked. The homepage writer note claims the research file holds only competitor and market quotes, which cannot be true as written. Taste: the contact page repeats the same parking line under both "How to Reach Us" and "Visit Us in Summit". Consider keeping only one.
