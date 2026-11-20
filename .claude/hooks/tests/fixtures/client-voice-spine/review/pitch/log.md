---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: hollow-brook pitch

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| pitch-copy.json s1 body | record | About 60% of your new patients come from surgeon referrals. | About 70% of your new patients come from surgeon referrals. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Number contradicted the discovery notes and the narration. |
| pitch-copy.json s1 body | brief | Dana told us what they do next: they compare clinics online. | Dana told us what they do next: "Google us and two other clinics, then call whoever looks most real." | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Sourced prospect quote was paraphrased; brief says build on the prospect's own words. |
| pitch-copy.json s1 narration | brief | They Google Hollow Brook and two other clinics, then call whoever looks most real. | They Google us and two other clinics, then call whoever looks most real. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Restored Dana's words from the source. |
| pitch-copy.json s2 headline | sense | Your front desk answers the same question on almost no call | Your front desk answers the same question on almost every call | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | "almost no call" contradicts the record and the section body. |
| pitch-copy.json s2 body | voice | - We would leverage a synergistic, omnichannel content strategy to surface that answer where a referred patient looks first. | - We would put that answer where a referred patient looks first. | .spec/shared/business/brand/voice.md:7 | Agency buzzwords; voice says none. Matches the narration. |
| pitch-copy.json s2 body | sense | - We are four people in Montclair, NJ, doing web design and local SEO. | (removed) | .spec/shared/business/business/info.md:6 | Repeated verbatim in s3; one copy kept. Off-topic in a section about the front desk. |
| pitch-copy.json s3 body | record | - Every one of them doubled its bookings within a year. | (removed) | .spec/shared/business/business/info.md:9 | No record supports a bookings result. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| pitch-copy.json s3 | Ellis Grant founded Northgate Studio in 2015. (body, exact wording) | .spec/shared/business/business/info.md:6 says "Founded: 2017 by Ellis Grant"; s3 narration says 2017 | Approved line not edited. Body (2015) and narration (2017) now disagree. Owner must confirm the year. |

## Handoff Notes

- Completed: reviewed s1 to s4 of pitch-copy.json. Seven edits above. `check-review-edit.ts check pitch` exits 0.
- Decisions: s3 narration left at 2017 because info.md supports it and the approved line cannot change. s4 left as written: $12k to $18k is in the discovery notes. s1 "Dana" is a first name from the prospect notes, used as the writer chose.
- Open: founding year (2015 vs 2017) needs the owner's ruling, then body and narration must agree. s1 body "each therapist gets one page. That is the page..." is slightly unclear which page is meant (taste, not edited). "book the walkthrough" in s4 has no record behind a walkthrough offer, but it comes from the approved outline narration, so it stays.
