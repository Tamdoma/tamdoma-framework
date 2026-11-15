---
skill: write-review-copy
result: DONE
coverage: complete
inventory:
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/sports-injury.md
  - .spec/workspaces/website/deliverables/writing/pages/hollow-brook/location-pages/summit.md
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| service-pages/sports-injury.md | record | a video gait review, where we film how you run and go over it with you. | a video gait review, where we film how you run and review it. | .spec/shared/business/services/sports-injury.md:6 | The record names a video gait review. It does not say the review is done with the patient, so the gloss is narrowed to what the record supports. |
| service-pages/sports-injury.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises and no one is double-booked. You see the same therapist from evaluation to discharge. These can be hard things to talk about. | The therapist who evaluates you is the one who discharges you. No aide takes over your exercises, and your therapist is never double-booked. | .spec/shared/business/business/info.md:22-23 | "These can be hard things to talk about" is a stray pelvic-floor line that makes no sense here. The first sentence repeats the hero on this page. The rest repeated the what-to-expect passage on pelvic-floor.md and post-surgical-rehab.md nearly word for word, which stay as they are. Same facts, new wording. |
| service-pages/sports-injury.md | sense | ### Cost and insurance / We accept most commercial plans. Self-pay is $145 per visit. Sam Whitfield at our front desk handles insurance questions. | (removed) | .spec/shared/business/business/info.md:24 | Repeated the insurance FAQ answer on this page, which stays. It also repeated the insurance FAQ wording on pelvic-floor.md and post-surgical-rehab.md, which stay as they are. |
| service-pages/sports-injury.md | sense | **Which injuries do you treat?** / Running injuries, tennis and golf elbow, ankle sprains and hamstring strains. | (removed) | .spec/shared/business/services/sports-injury.md:3 | Repeated the service-intro list on this page word for word. The service-intro passage stays. |
| service-pages/sports-injury.md | sense | **I run. What does the end of rehab look like?** / You finish in the Maple Street Run Lab, our return-to-run program. It has graded treadmill runs and a video gait review before discharge. | (removed) | .spec/shared/business/services/sports-injury.md:6 | Repeated the Run Lab passage in service-intro on this page. The service-intro passage stays. |
| service-pages/sports-injury.md | sense | **Will I see the same therapist each time?** / Yes. You see the same therapist from evaluation to discharge. | (removed) | .spec/shared/business/business/info.md:23 | Repeated the same-therapist fact in what-to-expect on this page, which stays. The question also repeated pelvic-floor.md's FAQ word for word. That page stays as it is. |
| service-pages/sports-injury.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises. Your rehab also includes return-to-sport testing before discharge. | No. Your therapist stays with you for the whole hour instead of handing you off to an aide. | .spec/shared/business/business/info.md:22 | The answer repeated three sentences found elsewhere on this page: the hero, what-to-expect and the testing block. It is rewritten to answer the home-exercise objection directly with the one-on-one fact. |
| service-pages/sports-injury.md | sense | **Do you work with young athletes in Summit?** / Yes. The clinic works with Summit High School athletes and adult recreational runners. | (removed) | .spec/shared/business/services/sports-injury.md:3 | Repeated the service-intro sentence on this page word for word. The service-intro passage stays. |
| service-pages/sports-injury.md | sense | and Sam will help. | and Sam Whitfield at our front desk will help. | .spec/shared/business/team/overview.md:5 | With the cost block gone, "Sam" had no introduction on the page. |
| location-pages/summit.md | brief | ## Serving Summit / Our one clinic is at 41 Maple Street in Summit. If you are coming by train, we are two blocks from Summit train station. If you are driving, the lot behind the building is free. | ## Serving Summit and Nearby Towns / From our clinic in Summit, we see patients from Summit, New Providence, Chatham, Berkeley Heights and Madison. | .spec/shared/business/locations/summit/geo-areas.md:5-9 | The whole section repeated the address, train and parking lines from location-details on this page, which stay. It also named no areas. The business record lists the towns served, so the section is rewritten to name them instead of being deleted. |
| location-pages/summit.md | sense | Dana Kessler, our owner and a board-certified orthopaedic clinical specialist, and our team will tell you what is going on and what it will take. | Dana Kessler, our owner, is a board-certified orthopaedic clinical specialist. She and our team will tell you what is going on and what it will take. | .spec/shared/business/business/info.md:13 | The double "and" made the subject hard to parse on first read. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed the selected units sports-injury (service) and summit (location). The comparison set was pelvic-floor.md and post-surgical-rehab.md, read-only. summit is the only location page. Made 9 edits on sports-injury and 2 on summit. Neither page has approved spans, and `brand/approved-copy.md` does not exist (voice.md says "Approved copy: none"). Both new record facts are present and correct: the Maple Street Run Lab and the Saturday Walk-in Screening, 8:00 to 10:00, free 15-minute screens, no appointment needed.
- Decisions: The summit H1 "Summit" equals `inputs.primary_location`, which is correct under contracts.md. The sports-injury H1 equals `inputs.primary_service`. Neither spec has an `area_facts` key, so the summit areas-served copy names only the towns in the business record `locations/summit/geo-areas.md`. The owner's per-town notes were left out because they are internal notes, not patient-facing claims. The sports-injury hero states one-on-one and return-to-sport testing as a summary, and the body expands on them. That is the page's value line, not a repeat. The FAQ is down to two questions because every other answer restated body copy.
- Open: The sports-injury FAQ could use questions the records can answer without repeating the body, for example Run Lab session details. The records do not give these yet. No customer quotes appear on either page, because the research file holds only competitor and market quotes.
