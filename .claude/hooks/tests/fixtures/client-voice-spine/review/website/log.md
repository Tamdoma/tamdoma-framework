---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| core-pages/homepage.md | record | "Our patients recover twice as fast as the national average." | (removed, with the repeated "You see the same therapist from evaluation to discharge, with no aides running your exercises and no double-booking." hero line) | .spec/shared/business/business/info.md | No record supports the recovery-speed claim. The remaining hero sentence repeated what the next section says. |
| core-pages/homepage.md | record | "Sam Whitfield, PT, DPT, sees you in a private treatment room." | "Maya Ortiz, PT, DPT, sees you in a private treatment room." | .spec/shared/business/services/pelvic-floor.md | Record names Maya Ortiz as the pelvic floor therapist. Sam Whitfield is front desk with no PT credentials. |
| core-pages/homepage.md | record | "or [book a one-on-one visit](/contact/) online." | "or [book a one-on-one visit](/contact/)." | .spec/shared/business/ (no booking form) | Records offer phone and email only, no online booking. |
| core-pages/homepage.md | sense | "Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and nobody is double-booked." | "No aides run your exercises, and nobody is double-booked." | writer brief section 5 (repeat within page) | The cut sentence is word for word in the hero. |
| core-pages/contact.md | sense | "**Parking:** Free lot behind the building, entrance on Maple Street." (contact-methods) | (removed) | writer brief (repeat within page) | Same line stays in visit-info, which the brief assigns parking to. |
| service-pages/sports-injury.md | record | "A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes." | "Your therapist tells you what is going on and what it will take." | .spec/shared/business/brand/voice.md:12 | No record supports the claim. It is jargon with no plain word, which the voice file rules out. |
| service-pages/sports-injury.md | record | "for the full hour, shared with two other patients." | "for the full hour." | .spec/shared/business/business/info.md | Records say no double-booking. The sentence contradicted the page and the records. |
| service-pages/sports-injury.md | sense | "from evaluation to discharge, one-on-one for the full hour." (FAQ) | "from evaluation to discharge." | writer brief (repeat within page) | Phrase repeats the hero and step 2. |
| custom-pages/services.md | sense | "Every visit is with a licensed physical therapist for the full hour." (hero) | (removed) | writer brief (repeat within page) | Stated again in the intro. |
| custom-pages/services.md | sense | "an evaluation with a licensed physical therapist, one-on-one for the full hour." | "an evaluation with a licensed physical therapist." | writer brief (repeat within page) | One-on-one full hour is stated in the intro. |
| custom-pages/new-patients.md | sense | "The full hour, one-on-one with a licensed physical therapist." | "The full hour." | writer brief (repeat within page) | The hero states the rest. |
| custom-pages/new-patients.md | sense | "You keep seeing the same therapist through to discharge." | (removed) | writer brief (repeat within page) | The hero states it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| core-pages/homepage.md | "We accept most commercial plans. Self-pay is $135 per visit." | .spec/shared/business/business/info.md (self-pay at $145 per visit) | The approved span states $135 and every record and sibling page states $145. Left unedited. |

## Handoff Notes

- Completed: all 6 pages read whole against the brief, specs and records. 12 edits across 5 pages. summit.md had no defect and is untouched.
- Decisions: Cross-page repeats are left to content-writing-verify. Hero text and step lists that restate a fact once were kept. Homepage testimonials use two sourced quotes the brief allows (the spec has no `inputs.reviews`). No `approved-copy.md` or `voc/research.md` exists in the business folder.
- Open: Dana Kessler to confirm the self-pay price ($135 in the approved span, $145 in records). The homepage services-overview links only the sports page because the other three services have no route. Taste: the new-patients hero and intro both restate the one-on-one hour.
