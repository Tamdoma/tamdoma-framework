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
| service-pages/sports-injury.md | sense | 1. **Evaluation.** You start with an evaluation. The therapist you see here stays with you until discharge. A licensed physical therapist is with you for the whole hour at every visit. | 1. **Evaluation.** You start with an evaluation. The therapist you see here stays with you until discharge. | find-repeated-passages.ts candidate; /.spec/shared/business/business/info.md:22 | Cross-page repeat: the sentence stays on service-pages/pelvic-floor.md. It also repeated step 2 ("Each visit is a full hour, one-on-one with that licensed physical therapist") on the same page. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed service-pages/sports-injury.md and location-pages/summit.md (unit_ids sports-injury, summit). One edit on sports-injury. Summit needed no edit. Every address, hours line, price, credential and the Saturday Walk-in Screening matches business/info.md, team/overview.md, locations/summit/info.md and services/sports-injury.md. The Maple Street Run Lab wording matches services/sports-injury.md:6. The prohibited topic (dry needling) is absent. No approved text exists (brand/voice.md: "Approved copy: none").
- Decisions: Kept the sports-injury FAQ answer "A licensed physical therapist is with you for the whole visit" because it answers the aide question directly and is no longer a third statement of the fact after the step 1 cut. Kept the Summit link sentence for post-surgical rehabilitation: the internal link is required, and services/post-surgical-rehab.md in the business folder states the service for this single-clinic business.
- Open: services/post-surgical-rehab.md is not on the summit unit's source_paths (prep defect). The summit areas-served topic cites locations/summit/geo-areas.md, which is not on source_paths, so no nearby town is named (prep defect, carried from the writer). The sports-injury writer's Open items stand: no record covers evaluation content, rehab length, referral needs, named insurance plans or Medicare.
