---
skill: write-review-copy
result: DONE
coverage: complete
local_plans: [lanes/website]
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| service-pages/sports-injury.md | sense | Runners finish rehab in the Run Lab, our return-to-run program. It includes graded treadmill runs, | The Run Lab includes graded treadmill runs, | .spec/shared/business/services/sports-injury.md:6 | Repeat within the page. The hero already says "Runners finish rehab in the Maple Street Run Lab, our return-to-run program." The hero keeps it. |
| service-pages/sports-injury.md | sense | **Which injuries do you treat?** Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | .spec/shared/business/services/sports-injury.md:3 | Word-for-word repeat of the injury list in service-intro, which keeps it. The FAQ keeps three other questions. |
| service-pages/sports-injury.md | sense | **What is the Maple Street Run Lab?** It is our return-to-run program. Runners finish rehab there with graded treadmill runs and a video gait review before discharge. | (removed) | .spec/shared/business/services/sports-injury.md:6 | Repeats the hero and what-to-expect item 4, which keeps the full description. |
| service-pages/sports-injury.md | record | **How do I know when I am ready to go back to my sport?** We run return-to-sport testing before discharge. Your therapist walks you through the results. | (removed) | .spec/shared/business/services/sports-injury.md:3 | Repeats what-to-expect item 3, which keeps it. "Walks you through the results" has no record. |
| service-pages/sports-injury.md | sense | We accept most commercial plans. Self-pay is $145 per visit. Sam Whitfield at the front desk handles insurance questions at (908) 555-0142. | Most commercial plans, yes. Without insurance, each visit is $145. Sam Whitfield at the front desk handles insurance questions at (908) 555-0142. | .spec/shared/business/business/info.md:24; .spec/shared/business/team/overview.md:5 | The first two sentences repeat untouched sibling pages word for word (service-pages/pelvic-floor.md and service-pages/post-surgical-rehab.md keep that wording). Reworded here because removing it would leave the question unanswered. |
| location-pages/summit.md | brief | Hollow Brook Physical Therapy was founded in 2014. | Patients come to us from Summit, New Providence, Chatham, Berkeley Heights and Madison. Hollow Brook Physical Therapy was founded in 2014. | .spec/shared/business/locations/summit/geo-areas.md:5-9 | The areas-served section named no areas. The business record lists the towns served from the clinic. The spec has no area_facts, so the business record is the only backing, and it covers these names. |
| location-pages/summit.md | sense | We are two blocks from Summit train station. Parking is free in the lot behind the building. | Parking is free in the lot behind the building. | .spec/shared/business/locations/summit/info.md:5 | Repeat within the page. The hero hook keeps "two blocks from Summit train station". |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed service-pages/sports-injury.md and location-pages/summit.md, with 7 edits in total. Untouched service pages pelvic-floor and post-surgical-rehab were read only to check for repeats. Summit is the only location page. The Run Lab (services/sports-injury.md:6) and the Saturday Walk-in Screening (locations/summit/info.md:6) both appear correctly. No approved-copy.md exists and neither page has approved markers. Both H1s match their canonical source (`primary_service`, `primary_location`).
- Decisions: the FAQ answer "Will I just get exercises I could do at home?" stays. It reuses one-on-one and testing facts, but it answers a recorded customer objection (voc/research.md:234) in that objection's terms. The writer's note says no towns were on record. That is wrong for the business folder, because locations/summit/geo-areas.md lists them.
- Open: the owner's per-town notes in geo-areas.md (for example, runners from Chatham) could support town-specific lines if Dana approves using them. The sports-injury hero hook names the tennis court and golf course, while the record names tennis and golf elbow. This is acceptable but could be tightened.
