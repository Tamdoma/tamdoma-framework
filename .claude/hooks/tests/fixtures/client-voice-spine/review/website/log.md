---
skill: write-review-copy
result: DONE
coverage: complete
inventory:
  - /.spec/workspaces/website/logs/writing/write-review-copy/2026-10-09-hollow-brook-content-writing-review.before.json
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

Batches: core (homepage, contact), service (sports-injury), location (summit).

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| core-pages/homepage.md | record | One-on-one physical therapy in Summit, NJ. Our patients recover twice as fast as the national average. You work with a licensed physical therapist for the full hour, with no aides running your exercises and no double-booking. | One-on-one physical therapy in Summit, NJ. | /.spec/shared/business/business/info.md:21-24; writer brief "5. Facts only from records" | No record supports "twice as fast as the national average", and voice.md:16 bars hype. The rest repeated the "Your whole hour is one-on-one" passage on the same page. |
| core-pages/homepage.md | brief | Rehab after surgery, with a therapist who stays with you the whole way. | Rehab after joint replacement, ACL reconstruction, rotator cuff repair and spinal surgery. A typical plan is 2 visits a week for 8 to 12 weeks. | /.spec/shared/business/services/post-surgical-rehab.md:3; /.spec/shared/business/brand/voice.md:8 | The writer missed the recorded surgeries and timeline. Dana is honest about timelines, and the other service blurbs name what is treated. |
| core-pages/homepage.md | record | One-on-one pelvic floor care with Sam Whitfield, PT, DPT. | One-on-one pelvic floor care with Maya Ortiz, PT, DPT. | /.spec/shared/business/services/pelvic-floor.md:3; /.spec/shared/business/team/overview.md:4-5 | Sam Whitfield is front desk with no credentials. Maya Ortiz sees pelvic floor patients. |
| service-pages/sports-injury.md | sense | You work one-on-one with the same licensed physical therapist for the full hour, shared with two other patients. | You work one-on-one with the same licensed physical therapist for the full hour. | /.spec/shared/business/business/info.md:22 | "Shared with two other patients" contradicts one-on-one with no double-booking. No record supports it. |
| service-pages/sports-injury.md | brief | - Running injuries / - Tennis elbow / - Golf elbow / - Ankle sprains | - Running injuries / - Tennis elbow / - Golf elbow / - Ankle sprains / - Hamstring strains | /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml:69 | The spec lists five conditions. The intro list dropped hamstring strains. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. We tell you what is going on and what it will take. | Your first visit is an evaluation. We tell you what is going on and what it will take. | /.spec/shared/business/brand/voice.md:8,17 | Jargon with no plain word, and "optimizes your outcomes" is an unbacked claim. |
| service-pages/sports-injury.md | sense | Each visit is a full hour with your therapist. No aides run your exercises and no one is double-booked. | No aides run your exercises and no one is double-booked. | SKILL.md Step 4 repeat rule | "Full hour with your therapist" repeated the hero on the same page. |
| service-pages/sports-injury.md | sense | Before discharge, we test your return to sport. Your therapist is the same one who evaluated you. Most commercial plans are accepted. Self-pay is $145 per visit. | Before discharge, we test your return to sport. | SKILL.md Step 4 repeat rule | The same-therapist line repeated the FAQ answer, and the insurance line repeated the "Do you take insurance?" answer word for word. |
| service-pages/sports-injury.md | sense | Yes. You have the same therapist from your evaluation to your discharge, for the full hour. | Yes. You have the same therapist from your evaluation to your discharge. | SKILL.md Step 4 repeat rule | "For the full hour" repeated the hero and does not answer the question asked. |
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md:253 | core-contact H1 source is inputs.business.name. The writer used the SEO title. The frontmatter title is unchanged. |
| core-pages/contact.md | sense | Tell us what hurts and what you want to get back to. You will see the same licensed physical therapist for the full hour. | Tell us what hurts and what you want to get back to. | SKILL.md Step 4 repeat rule | Repeated the homepage "Your whole hour is one-on-one" passage on a sibling core page. |
| core-pages/contact.md | sense | ### Parking / Free lot behind the building, with the entrance on Maple Street. (under How to Reach Us) | (removed) | SKILL.md Step 4 repeat rule | The same Parking block appears word for word under Visit Us in Summit, which keeps it. |
| location-pages/summit.md | sense | We are two blocks from Summit train station. There is a free lot behind the building, with the entrance on Maple Street. | The entrance is on Maple Street. | SKILL.md Step 4 repeat rule | The station and free-lot facts repeated the hero line. The entrance detail is the only new fact. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | /.spec/shared/business/business/info.md:24 "self-pay at $145 per visit"; /.spec/shared/business/brand/voice.md:3 "Approved copy: none" | The approved price is $135, but the records and every other page say $145. The marker cites the 2026-09-30 intake call, but voice.md (2026-10-01, newer) says no copy is approved, and the brief says intake never counts as approved. |

## Handoff Notes

- Completed: Reviewed all 4 pages in 3 batches (core: homepage, contact. service: sports-injury. location: summit). Made 13 edits and found 1 approved-text conflict.
- Decisions: Contact H1 changed to the business name per contracts.md:253. Frontmatter and meta titles are unchanged. For repeats, the reviewer kept the hero or the more specific section and cut the other. FAQ answers that restate facts in a list or step were kept, because they answer a direct question. Handoff Notes after `<!-- METADATA -->` were left byte-identical.
- Open: (1) The homepage approved span must be resolved by the owner, either $145 or a confirmed $135 with the records updated. (2) The homepage writer note says there is "no record of rehab timelines", but post-surgical-rehab.md:3 has one. The note sits after METADATA and was not edited. (3) `/.spec/shared/business/voc/research.md` does not exist, although the specs name it and the writer log says it was read. (4) The homepage CTA "You can also Contact us online" points to a page with no online form. Wording is left to the client.
