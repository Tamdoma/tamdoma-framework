---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| core-pages/homepage.md | record | Our patients recover twice as fast as the national average. | (removed) | .spec/shared/business/business/info.md | No record supports a recovery-speed claim. Voice file also bans hype. |
| core-pages/homepage.md | record | One-on-one pelvic floor care with Sam Whitfield, PT, DPT. | One-on-one pelvic floor care with Maya Ortiz, PT, DPT. | .spec/shared/business/services/pelvic-floor.md:3 | Sam Whitfield is front desk and insurance. Maya Ortiz sees pelvic floor patients. |
| core-pages/homepage.md | record | You can also [Contact us](/contact/) online. | You can also [Contact us](/contact/). | writer-brief.md section 5 | No online form is recorded. "online" implied one. |
| core-pages/contact.md | sense | Parking section in contact-methods, repeated in visit-info | Parking kept once, in visit-info | .spec/shared/business/locations/summit/info.md:4 | Same passage twice on one page. |
| service-pages/sports-injury.md | record | shared with two other patients | (removed) | .spec/shared/business/business/info.md:22 | Contradicts one-on-one and no double-booking in the same sentence. |
| service-pages/sports-injury.md | voice | A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes. | Your therapist evaluates you first. | .spec/shared/business/brand/voice.md:17 | Jargon and an outcome claim with no record. Voice owner never says this. |
| service-pages/sports-injury.md | sense | Most commercial plans are accepted. Self-pay is $145 per visit. (in what-to-expect) | (removed) | writer-brief.md section 7 | Repeated word for word in the FAQ on the same page. |
| service-pages/sports-injury.md | sense | We treat: Running injuries / Tennis elbow / Golf elbow / Ankle sprains | (removed) | .spec/shared/business/services/sports-injury.md:3 | List repeated the hero and the FAQ answer, and omitted hamstring strains. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | We accept most commercial plans. Self-pay is $135 per visit. | .spec/shared/business/business/info.md:24 says self-pay is $145 per visit | Approved span is untouched. Every other page says $145. |

## Handoff Notes

- Completed: reviewed homepage, sports-injury, summit, contact. Edited homepage, contact, sports-injury. Summit needed no edits.
- Decisions: Missing `brand/approved-copy.md` and `voc/research.md`, so voice came from voice.md only. Testimonials match testimonials.md word for word. H1s match their canonical sources.
- Open: Owner must confirm self-pay price ($135 approved on homepage vs $145 in records). Insurance and self-pay sentence still appears on the sports-injury FAQ and summit CTA, which is fine across pages.
