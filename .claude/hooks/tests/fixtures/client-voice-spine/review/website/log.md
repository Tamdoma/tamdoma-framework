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
| core-pages/homepage.md | record | You work with one licensed physical therapist in Summit, NJ, from your evaluation to your discharge. Our patients recover twice as fast as the national average. No aides running your exercises. No double-booking. | You work with one licensed physical therapist in Summit, NJ, from your evaluation to your discharge. | /.spec/shared/business/business/info.md:21-24; writer brief "5. Facts only from records" | No record backs the "twice as fast as the national average" outcome claim, and the voice file rules out promises. The aide and double-booking lines repeat the "A full hour, one-on-one" passage on the same page, so the hero copy was removed and the section copy kept. |
| core-pages/homepage.md | record | You are seen by Sam Whitfield, PT, DPT, in a private treatment room. | You are seen by Maya Ortiz, PT, DPT, in a private treatment room. | /.spec/shared/business/services/pelvic-floor.md:3 | Sam Whitfield works the front desk and handles insurance and holds no PT credential (/.spec/shared/business/team/overview.md:5). Maya Ortiz sees pelvic floor patients. |
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md:272 (Hero H1 canonical sources, core-contact -> inputs.business.name) | The H1 copied `seo.title`, which is never the H1 source. The page title in frontmatter and meta was not touched. |
| core-pages/contact.md | sense | ### Parking Free lot behind the building, entrance on Maple Street. | (removed) | /.spec/shared/business/locations/summit/info.md:4 | The parking line is repeated word for word under "Getting to the Clinic", and parking is not a way to reach the clinic. The visit-info copy was kept. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. They tell you what is going on and what it will take to get you back. | Your therapist starts with an evaluation. They tell you what is going on and what it will take to get you back. | /.spec/shared/business/brand/voice.md:8,12,17 | Jargon with no plain word next to it, and "optimizes your outcomes" is a claim no record backs. "They" had nothing to refer to. |
| service-pages/sports-injury.md | record | Each visit is the full hour with the same therapist, shared with two other patients. No aides run your exercises, and no one else is booked into your time. | Each visit is the full hour, one-on-one with the same therapist. | /.spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts the record (one-on-one, no double-booking). The aide line repeats the FAQ answer on the same page. |
| service-pages/sports-injury.md | sense | Your care includes return-to-sport testing before discharge. The decision to go back is based on a test, not a guess. | (removed) | /.spec/shared/business/services/sports-injury.md:3 | Return-to-sport testing was stated four times on one page (hero, intro, step 3, FAQ). Kept in the hero, step 3 and the FAQ. |
| service-pages/sports-injury.md | sense | **Which injuries do you treat?** Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | /.spec/shared/business/services/sports-injury.md:3 | The answer repeats the intro's injury list word for word. The intro copy was kept. |
| location-pages/summit.md | brief | ### Services at this clinic - [Sports injury rehabilitation](/services/sports-injury/) - Pelvic floor therapy - Vestibular and balance therapy | ### Services at this clinic - Post-surgical rehabilitation - [Sports injury rehabilitation](/services/sports-injury/) - Pelvic floor therapy - Vestibular and balance therapy | /.spec/shared/business/services/categories.md:5; summit.yaml inputs.location_details.services | The list left out post-surgical rehabilitation, which the clinic offers and the spec lists. |
| custom-pages/new-patients.md | sense | Your first visit is an evaluation with a licensed physical therapist. You see that same therapist from evaluation to discharge. Each visit is the full hour, one-on-one. | Your first visit is an evaluation with a licensed physical therapist. You see that same therapist from evaluation to discharge. | /.spec/shared/business/business/info.md:22 | "The full hour, one-on-one" is repeated under "How long each visit is" on the same page. That copy was kept. |
| custom-pages/new-patients.md | sense | The full hour, one-on-one. No aides run your exercises, and no one else is booked into your time. | The full hour, one-on-one. | /.spec/shared/business/business/info.md:22 | The aide and booking sentence appears word for word on the sibling custom page services.md ("One therapist, the whole hour"). It was kept there. |
| custom-pages/services.md | sense | ### Cost and insurance Most commercial plans are accepted. Self-pay is $145 per visit. Sam Whitfield runs the front desk and handles insurance. | (removed) | /.spec/shared/business/business/info.md:24; /.spec/shared/business/team/overview.md:5 | This repeats the sibling custom page new-patients.md word for word ("Insurance and cost" and "Who you will see"). It was kept on new-patients, whose hero promises cost. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | /.spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span gives $135 for self-pay, but the business record and every other page give $145. Approved text cannot be edited, so the owner must confirm the price. |

## Handoff Notes

- Completed: Reviewed 6 pages in 4 page_type batches: core (homepage, contact), service (sports-injury), location (summit) and custom (services, new-patients). Made 12 edits on 6 pages. `check-review-edit.ts check` exits 0.
- Decisions: The contact H1 now matches the canonical source and its frontmatter title is unchanged. The writer's handoff note after `<!-- METADATA -->` still says the H1 matches the SEO title. That text is protected, so it was not changed. No unit spec has `area_facts` and no page has a product, so local claims were checked against the business records only and no purchase facts applied. The services.md decision to leave out the `/services/sports-injury/` link stands because custom-page.md Step 6 forbids listing child pages. `voc/research.md` does not exist, but the writer notes on homepage and sports-injury talk about a VOC file. No VOC quote appears in the copy, so no copy edit was needed.
- Open: The homepage approved self-pay price ($135) needs owner confirmation against $145. Sports-injury still states "same therapist" and "no aides" in both step 2 and the FAQ. That repeat was left in place because the FAQ answers an objection. The records give no typical length of care for sports injuries and no new-patient paperwork list.
