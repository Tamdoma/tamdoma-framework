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
| service-pages/sports-injury.md | sense | Your licensed physical therapist looks at your injury and tells you what's going on and what it will take. Each visit is the full hour with the same therapist, from evaluation to discharge. | Your licensed physical therapist looks at your injury and tells you what's going on and what it will take. | find-repeated-passages.ts candidate | Cross-page repeat. The passage stays on service-pages/pelvic-floor.md. It also repeated step 2 on this page. |
| service-pages/sports-injury.md | sense | Before you are discharged, we run return-to-sport testing, so the decision to go back is based on a test and not a guess. Runners finish rehab in the Maple Street Run Lab, our return-to-run program, with graded treadmill runs and a video gait review. You see the same licensed physical therapist from evaluation to discharge. | Before you are discharged, we run return-to-sport testing, so the decision to go back is based on a test and not a guess. | SKILL.md Step 4 (repeat within a page) | Within-page repeats. The Run Lab is kept in step 3 of what-to-expect. The same-therapist line is kept in the first FAQ answer. |
| service-pages/sports-injury.md | sense | **4. Discharge** You finish with the same therapist who started with you. | (removed) | SKILL.md Step 4 (repeat within a page) | Within-page repeat of step 2 and the first FAQ answer. Three steps remain, inside the brief's three to five. |
| service-pages/sports-injury.md | sense | **I'm a runner. What happens before I go back to running?** You finish rehab in the Maple Street Run Lab, our return-to-run program. It includes graded treadmill runs and a video gait review before discharge. Return-to-sport testing is part of care for every sport. | (removed) | SKILL.md Step 4 (repeat within a page) | Within-page repeat of step 3 and service-intro. Two FAQ questions remain, inside the brief's two or three. |
| location-pages/summit.md | sense | Call [(908) 555-0142](tel:+19085550142) or [Contact us](/contact/). Every visit is one-on-one with a licensed physical therapist for the full hour. On Saturday mornings from 8:00 to 10:00, you can also walk in for a free 15-minute injury screen. | Call [(908) 555-0142](tel:+19085550142) or [Contact us](/contact/). Every visit is one-on-one with a licensed physical therapist for the full hour. | SKILL.md Step 4 (repeat within a page) | Within-page repeat of the Saturday Walk-in Screening line in location-details, which stays. The cta brief asks for booking a one-on-one visit, and a walk-in screen is not a booking. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed service-pages/sports-injury.md and location-pages/summit.md (unit_ids sports-injury, summit). Made 4 edits on sports-injury and 1 on summit. All claims checked against business/info.md, services/sports-injury.md, locations/summit/info.md, locations/summit/geo-areas.md and team/overview.md. No unbacked claims found. H1s match `inputs.seo.h1`. Dry needling is absent. Neither spec has `area_facts`, `purchase_facts` or `reviews`. The record changes (Maple Street Run Lab, Saturday Walk-in Screening) each appear once on their page.
- Decisions: The Run Lab is kept in what-to-expect step 3 because that section walks the path to discharge. The first FAQ answer is kept as the one full statement of the same-therapist, full-hour visit. The summit hero repeats the address and transit in short form. I kept it because the hero brief asks for the Summit location in the first sentence. The CTA phone line was also kept as the call to action.
- Open: None.
