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
| service-pages/sports-injury.md | sense | Your rehab includes return-to-sport testing before discharge, so you finish with your return to sport tested. | Your rehab includes return-to-sport testing before discharge. | .spec/shared/business/services/sports-injury.md:3 | The second clause restates the first and adds nothing. |
| service-pages/sports-injury.md | sense | Runners finish rehab in the Maple Street Run Lab, our return-to-run program. It includes graded treadmill runs and a video gait review before discharge. | (removed from service-intro) | .spec/shared/business/services/sports-injury.md:6 | Repeat within the page. The Run Lab stays once, in what-to-expect step 4. |
| service-pages/sports-injury.md | sense | Graded treadmill runs and a video gait review come before discharge. | Runners finish rehab in the Maple Street Run Lab, our return-to-run program: graded treadmill runs and a video gait review before discharge. | .spec/shared/business/services/sports-injury.md:6 | Step 4 now carries the one full Run Lab statement after the service-intro copy was cut. |
| service-pages/sports-injury.md | sense | You spend the full hour one-on-one with a licensed physical therapist. We tell you what is going on and what it will take. | We tell you what is going on and what it will take. | .spec/shared/business/business/info.md:22 | Repeat within the page. The one-on-one full hour is already stated in the hero. |
| service-pages/sports-injury.md | record | Your therapist talks with you in the private room and tells you what is going on and what it will take. | (removed) | .spec/shared/business/services/pelvic-floor.md:3 | The private treatment room is a pelvic floor fact, with no sports injury record. It also repeats the sentence before it on this page. find-repeated-passages flagged it, and it stays on service-pages/pelvic-floor.md. |
| service-pages/sports-injury.md | sense | You keep the same therapist. No aides run your exercises, and no one is double-booked. | No aides run your exercises, and no one is double-booked. | .spec/shared/business/business/info.md:22-23 | Repeat within the page. The same therapist is already stated in the hero. |
| service-pages/sports-injury.md | sense | **Will I see the same therapist every visit?** Yes. You see the same licensed physical therapist from evaluation to discharge, one-on-one for the full hour. | (removed) | Writer brief, 4. Page job | Repeats the hero almost word for word. Two FAQ questions remain, within the brief's two to three. |
| location-pages/summit.md | brief | (areas-served had no towns) | Patients come to us from New Providence, Chatham, Berkeley Heights and Madison. Many of our post-surgical patients live in New Providence. Chatham sends us runners and youth athletes. Older adults from Berkeley Heights come for our balance program, and Madison sends us pelvic floor referrals. | .spec/shared/business/locations/summit/geo-areas.md:5-9 | The required topic "Nearby towns patients come from" was not covered. Its source is a business record (`client_fact`), not an area entry, so missing `area_facts` does not block it. |
| location-pages/summit.md | brief | - Open: The areas-served brief asks for the nearby towns patients come from, sourced to locations/summit/geo-areas.md. The spec carries no `inputs.area_facts` (prep note: facts/local.md missing), so no town is named. Prep needs to allocate area facts, then this section can be rewritten. No reviews | - Open: No reviews | .spec/shared/business/locations/summit/geo-areas.md:5-9 | The open item is resolved by the areas-served edit, so the note no longer holds. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed service-pages/sports-injury.md and location-pages/summit.md (unit_ids sports-injury, summit). 7 edits on sports-injury, 2 on summit. No approved spans exist on either page. H1s match `inputs.seo.h1`. Addresses, hours, prices and the Run Lab and Walk-in Screening facts match the business records.
- Decisions: What-to-expect step 3 ("Before discharge, we test your return to sport.") stays. It places the service-intro fact in the step sequence the brief asks for, so it is not a repeat. The sports-injury Handoff Notes "Decisions" line still says the Run Lab was added to service-intro too. It is writer history and was left as written.
- Open: The hero line "Summit athletes" is broader than the record's "Summit High School athletes". It is left as a taste call for the client.
