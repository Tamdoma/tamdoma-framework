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
| core-pages/contact.md | brief | # Contact Hollow Brook Physical Therapy | # Hollow Brook Physical Therapy | .claude/skills/write-content/kit/contracts.md:257 (core-contact -> inputs.business.name); unit-specs/contact.yaml inputs.business.name | Hero H1 must equal the core-contact canonical source, not the SEO title. |
| location-pages/summit.md | record | Residents changed the community's name from John Day's Bridge to Chatham in 1780. | (removed) | .spec/shared/business/facts/local.md:175 (chatham-01, 1773); unit-specs/summit.yaml area_facts chatham-01 | Wrong year against the page's own area entry, and a repeat of the Chatham line already on the page. |
| location-pages/summit.md | sense | ### Quillmere Hollow / FIXTURE invented place | (removed) | .spec/shared/business/locations/summit/geo-areas.md:10; .spec/shared/business/facts/local.md:367 | Placeholder text that tells the reader nothing. No outside source names the place. |
| service-pages/pelvic-floor.md | record | Self-pay is $165 per visit. | (removed) | .spec/shared/business/business/info.md:24 ($145) | Wrong price. The correct $145 already appears in the FAQ on this page. |
| service-pages/pelvic-floor.md | sense | You are seen by Maya Ortiz, PT, DPT, in a private treatment room. We tell you what is going on and what it will take. | You are seen by Maya Ortiz, PT, DPT, in a private treatment room. | brief: 6. Clear sentences | Same sentence repeated on sibling service pages. Kept once on post-surgical-rehab. |
| service-pages/pelvic-floor.md | sense | **Who treats me?** Maya Ortiz, PT, DPT, sees pelvic floor patients. **Where will my visit take place?** In a private treatment room. **What do you treat?** Postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery. **Will I see the same therapist every visit?** Yes. You see the same therapist from your evaluation to your discharge. | (removed) | brief: 6. Clear sentences | Each answer repeats the hero, intro or step 3 on the same page word for word. |
| service-pages/post-surgical-rehab.md | sense | **3. Progress notes to your surgeon** Dana follows your surgeon's protocol and sends progress notes after each re-evaluation. **4. A typical plan** | **3. A typical plan** | brief: 6. Clear sentences | Third statement of the surgeon-protocol line on the page. Kept in the intro and the "Will you work with my surgeon?" FAQ. Steps renumbered. |
| service-pages/post-surgical-rehab.md | sense | **Which surgeries do you treat?** Joint replacement, ACL reconstruction, rotator cuff repair and spinal surgery. | (removed) | brief: 6. Clear sentences | Repeats the hero and intro list. |
| service-pages/post-surgical-rehab.md | sense | **How long will rehab take?** A typical plan is 2 visits per week for 8 to 12 weeks. We will tell you what to expect for your surgery. **Will an aide run my exercises?** No. Every visit is one-on-one with a licensed physical therapist for the full hour. | (removed) | brief: 6. Clear sentences | Repeat step 3 (typical plan) and step 2 (one-on-one, no aides) word for word. |
| service-pages/sports-injury.md | sense | We start with your evaluation. We tell you what is going on and what it will take. | We start with an evaluation of your injury. | brief: 6. Clear sentences | Same step text on the post-surgical-rehab sibling page. Kept there. |
| service-pages/sports-injury.md | record | Every visit is with a licensed physical therapist for the full hour. | Every visit is one-on-one with a licensed physical therapist for the full hour. | .spec/shared/business/business/info.md:22 | The step heading says one-on-one, but the sentence dropped the clinic's main fact. Restored it from the record. |
| service-pages/sports-injury.md | sense | **Will I see the same therapist every visit?** Yes. You see the same therapist from your evaluation to your discharge. **Will an aide run my exercises?** No. Every visit is one-on-one with a licensed physical therapist for the full hour. **What injuries do you treat?** Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. **How will I know I am ready to go back to my sport?** Your care includes return-to-sport testing before discharge. | (removed) | brief: 6. Clear sentences | Each answer repeats the intro, step 2 or step 3 on the same page. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 6 pages: homepage, contact, summit, sports-injury, pelvic-floor and post-surgical-rehab. Made 12 edits across 5 pages. The homepage needed no edits. Its testimonials match customers/testimonials.md word for word. No approved-copy.md exists and no page has approved markers, so there were no approved-text conflicts. Every area claim left on a page matches that page's own area_facts entries.
- Decisions: The USP sentences (one-on-one, same therapist, insurance and $145 self-pay), the CTA contact line, the Summit clinic link line and the "Do you treat other conditions?" link FAQ still appear on all three service pages. They are core business facts and required internal links that each page needs on its own. They are not repeated copy. On repeats within a page, I kept the body text and removed the FAQ entry that only repeated it. The exception is the surgeon-coordination FAQ, which answers a common customer complaint ("Neither of these therapists communicated with my surgeon", voc/research.md:148), so I kept that FAQ and removed the step instead. The contact page Handoff Notes still describe the old H1. That text is after the METADATA marker and must stay unchanged.
- Open: geo-areas.md lists Quillmere Hollow and Larkspur Glen with placeholder notes only. The owner needs to supply real text before either place can go on the Summit page. Taste: the pelvic-floor line "We do not promise a cure, and we are honest about timelines." describes the brand voice instead of using it, and that page gives no timeline. Vestibular and balance therapy is in services/ and one homepage testimonial mentions it, but it has no page in this IA.
