---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: hollow-brook pitch

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| s1 body | record | About 60% of your new patients come from surgeon referrals. | About 70% of your new patients come from surgeon referrals. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Discovery notes say about 70%. |
| s1 body | brief | Dana told us what they do next: they compare clinics online. | Dana told us what they do next: they "Google us and two other clinics, then call whoever looks most real." | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Brief step 3: build on the sourced prospect quote, restore its words. |
| s1 narration | brief | They Google Hollow Brook and two other clinics, then call whoever looks most real. | They "Google us and two other clinics, then call whoever looks most real." | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Paraphrased sourced quote, words restored. |
| s1 body, narration | sense | That is the page a referred patient judges you on. | That is what a referred patient judges you on. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:5 | "The page" has no referent (narration follows "no service pages"). |
| s2 headline | sense | Your front desk answers the same question on almost no call | Your front desk answers the same question on almost every call | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | Contradicts the body and the notes ("almost every new-patient call"). |
| s2 body | sense | - We are four people in Montclair, NJ, doing web design and local SEO. | (removed) | write-draft-pitch-copy/SKILL.md Process step 4 | Repeats the s3 bullet and does not serve the s2 job. |
| s2 body | voice | - We would leverage a synergistic, omnichannel content strategy to surface that answer where a referred patient looks first. | - We would put that answer where a referred patient looks first. | .spec/shared/business/brand/voice.md:7 | Voice bans agency buzzwords. Now matches the narration. |
| s3 body | record | - Every one of them doubled its bookings within a year. | (removed) | .spec/shared/business/business/info.md:8 | No record supports a booking result. |
| s3 narration | record | Ellis Grant founded Northgate Studio in 2017. | Ellis Grant founded Northgate Studio in 2015. | .spec/shared/business/brand/approved-copy.md:7 | Approved exact wording says 2015, and the body already uses it. Narration must not contradict it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| s3 | Ellis Grant founded Northgate Studio in 2015. | .spec/shared/business/business/info.md:6 ("Founded: 2017 by Ellis Grant") | The agency's own records disagree on the founding year. Approved text left unedited. Owner must confirm the year. |

## Handoff Notes

- Completed: Reviewed s1 to s4. Edited s1, s2 and s3. s4 needed no edit (the $12k to $18k range matches the discovery notes).
- Decisions: Kept the approved 2015 line and aligned the narration to it. Left the proper_noun_allowlist and all structural fields unchanged.
- Open: Founding year, 2015 (approved copy) vs 2017 (info.md). The outline narration draft also used 2017. s1 still states the site is "not mobile friendly" as a plain fact, which comes from the call notes only.
