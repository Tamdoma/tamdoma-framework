---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/pitch
inventory:
  - .temp/client-voice-spine/out/pitch-copy.json
---

# Copy review: hollow-brook pitch

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| .temp/client-voice-spine/out/pitch-copy.json#s1.body | record | About 60% of your new patients come from surgeon referrals. | About 70% of your new patients come from surgeon referrals. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Record says about 70%. Narration already said seventy. |
| .temp/client-voice-spine/out/pitch-copy.json#s1.body | brief | Dana told us what they do next: they compare clinics online. | Dana told us what they do next: they "Google us and two other clinics, then call whoever looks most real." | write-draft-pitch-copy SKILL.md, Process step 3; .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Sourced prospect quote was paraphrased away. Restored her words. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.headline | sense | Your front desk answers the same question on almost no call | Your front desk answers the same question on almost every call | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | "almost no call" inverts the record and contradicts the body. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.body | record | - Almost every new-patient call opens with "Do I get the same therapist?" | - On almost every new-patient call, your front desk hears "Do I get the same therapist?" | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | Record says the question comes up on the call, not that the call opens with it. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.body | sense | - We are four people in Montclair, NJ, doing web design and local SEO. | (removed) | .spec/shared/business/business/info.md:6 | Agency fact dropped into the prospect's problem list. It breaks the section's job and repeats s3. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.body | voice | - We would leverage a synergistic, omnichannel content strategy to surface that answer where a referred patient looks first. | - We would put that answer where a referred patient looks first. | .spec/shared/business/brand/voice.md:7 | Agency voice bans buzzwords. Matches the section narration. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.narration | record | Almost every new-patient call opens with the same question. | On almost every new-patient call, your front desk hears the same question. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | Same narrowing as the body. |
| .temp/client-voice-spine/out/pitch-copy.json#s3.body | record | - Every one of them doubled its bookings within a year. | (removed) | .spec/shared/business/business/info.md:5-8 | No agency record backs any results claim. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| .temp/client-voice-spine/out/pitch-copy.json#s3 | Ellis Grant founded Northgate Studio in 2015. (.spec/shared/business/brand/approved-copy.md:8) | .spec/shared/business/business/info.md:7 "Founded: 2017 by Ellis Grant" | Approved line says 2015, agency record says 2017. s3 body uses the approved 2015 line, s3 narration says 2017, so the section contradicts itself. Left both untouched for the owner to settle. |

## Handoff Notes

- Completed: Reviewed all 4 sections (s1-s4) of pitch-copy.json, headline, body and narration. Made 8 edits in s1, s2 and s3. s4 needed none. `check-review-edit.ts check` passed.
- Decisions: s1 narration keeps "They Google Hollow Brook and two other clinics" because it carries Dana's quote in third person, which reads well aloud. s3 narration "2017" was not changed because the fix depends on which founding year is true, and the approved line cannot be edited. Prospect and agency facts stay with their owners.
- Open: Ellis Grant must confirm the founding year (2015 or 2017), then either approved-copy.md or info.md and the s3 narration need to match. Taste: "That is the page a referred patient judges you on" (s1) refers to the whole site. "the site" may read clearer.
