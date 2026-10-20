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
| core-pages/homepage.md | record | You work with one licensed physical therapist in Summit, NJ, from your evaluation to your discharge. Our patients recover twice as fast as the national average. No aides running your exercises. No double-booking. | You work with one licensed physical therapist in Summit, NJ, from your evaluation to your discharge. | .spec/shared/business/business/info.md:22 | No record backs "twice as fast as the national average". The no-aides and no-double-booking lines repeat the "A full hour, one-on-one" passage on the same page, so the section copy is kept. |
| core-pages/homepage.md | record | You are seen by Sam Whitfield, PT, DPT, in a private treatment room. | You are seen by Maya Ortiz, PT, DPT, in a private treatment room. | .spec/shared/business/services/pelvic-floor.md:3 | Pelvic floor patients see Maya Ortiz. Sam Whitfield is front desk and insurance with no credentials (team/overview.md:5). |
| service-pages/sports-injury.md | sense | Your care includes return-to-sport testing before discharge. The decision to go back is based on a test, not a guess. | (removed, the second sentence moved into step 3) | .spec/shared/business/services/sports-injury.md:3 | Return-to-sport testing was stated four times on the page. Kept in the hero and step 3. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. They tell you what is going on and what it will take to get you back. | Your therapist examines the injury, then tells you what is going on and what it will take to get you back. | .spec/shared/business/brand/voice.md:8, voice.md:12 | Jargon with no plain word, an unbacked outcome claim, and "They" had no referent. |
| service-pages/sports-injury.md | record | Each visit is the full hour with the same therapist, shared with two other patients. No aides run your exercises, and no one else is booked into your time. | Each visit is the full hour, one-on-one with your therapist. | .spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts the one-on-one record. The no-aides line repeated the FAQ answer on the same page, which is kept. |
| service-pages/sports-injury.md | sense | Before discharge, you do return-to-sport testing. You leave knowing where you stand. | Before discharge, you do return-to-sport testing. The decision to go back is based on a test, not a guess. You leave knowing where you stand. | .spec/shared/business/services/sports-injury.md:3 | Keeps the one distinct line from the removed intro paragraph. |
| service-pages/sports-injury.md | sense | **How will I know I am ready to go back to my sport?** You do return-to-sport testing before discharge. **Which injuries do you treat?** Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | .spec/shared/business/services/sports-injury.md:3 | Both answers repeat the service intro and step 3 word for word. |
| custom-pages/services.md | record | Each kind of care we offer has its own page with the detail for that situation. Start with the one closest to what brought you in. | Start with the kind of care closest to what brought you in. | .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml | Only sports injury rehabilitation has a page in the manifest. The other three services have none. |
| custom-pages/services.md | sense | Most commercial plans are accepted. Self-pay is $145 per visit. Sam Whitfield runs the front desk and handles insurance. | Most commercial plans are accepted. Self-pay is $145 per visit. | .spec/shared/business/team/overview.md:5 | "Sam Whitfield runs the front desk and handles insurance." repeats on sibling custom page new-patients.md, which keeps it under "Who you will see". |
| custom-pages/new-patients.md | sense | Your first visit is an evaluation with a licensed physical therapist. You see that same therapist from evaluation to discharge. Each visit is the full hour, one-on-one. | Your first visit is an evaluation with a licensed physical therapist. You see that same therapist from evaluation to discharge. | .spec/shared/business/business/info.md:22 | Repeats "How long each visit is" on the same page. |
| custom-pages/new-patients.md | sense | The full hour, one-on-one. No aides run your exercises, and no one else is booked into your time. | The full hour, one-on-one. | .spec/shared/business/business/info.md:22 | "No aides run your exercises, and no one else is booked into your time." repeats word for word on sibling custom page services.md, which keeps it. |
| core-pages/contact.md | sense | ### Parking Free lot behind the building, entrance on Maple Street. | (removed) | .spec/shared/business/locations/summit/info.md:4 | Parking repeats word for word under "Getting to the Clinic" on the same page, which keeps it. |
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md:272 | The core-contact hero H1 source is `inputs.business.name`. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 ("self-pay at $145 per visit") | The approved span states $135. Every record and every other page states $145. Also, brand/voice.md:3 says "Approved copy: none", so the marker's source (Dana Kessler, intake call, 2026-09-30) needs owner confirmation. |

## Handoff Notes

- Completed: reviewed 6 pages in 4 page_type batches (core: homepage, contact; service: sports-injury; location: summit; custom: services, new-patients). Made 13 edits across 5 pages. summit.md needed no edits.
- Decisions: Hero H1s were checked against contracts.md:272. homepage, sports-injury, summit, services and new-patients match. contact did not and was corrected. contact's Handoff Notes after `<!-- METADATA -->` still say the H1 matches the SEO title. That text is kept byte-identical per the lane rule. No unit spec carries `area_facts` or `purchase_facts`, so local claims were checked against business records only and no product check applied. Short definitional line "Vestibular means the inner ear and balance system." on the homepage was kept as the plain word the voice file asks for next to jargon.
- Open: `voc_research_path` (.spec/shared/business/voc/research.md) does not exist, though every spec and writer note references it. Customer words came only from customers/testimonials.md. The homepage self-pay price needs the owner to confirm $145 and the approval of the marked span. Only sports injury has its own service page.
