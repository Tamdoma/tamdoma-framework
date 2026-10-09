---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/pitch
---

# Copy review: hollow-brook pitch

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| .temp/client-voice-spine/out/pitch-copy.json#s1.body | record | About 60% of your new patients come from surgeon referrals. | About 70% of your new patients come from surgeon referrals. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Record says about 70%. Narration already said seventy. |
| .temp/client-voice-spine/out/pitch-copy.json#s1.body | brief | Dana told us what they do next: they compare clinics online. | Dana told us what they do next: they "Google us and two other clinics, then call whoever looks most real." | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6; writer brief Process step 3 | Sourced prospect quote was paraphrased into agency language. Restored her words. |
| .temp/client-voice-spine/out/pitch-copy.json#s1.body | sense | That is the page a referred patient judges you on. | That is the site a referred patient judges you on. | .spec/workspaces/pitch/hollow-brook/prospect/business/goals/audience.md:3 | "The page" pointed at the therapist page, which is not what the record says patients compare. They compare clinics, so the site. |
| .temp/client-voice-spine/out/pitch-copy.json#s1.narration | sense | It has no service pages. That is the page a referred patient judges you on. | It has no service pages. That is the site a referred patient judges you on. | .spec/workspaces/pitch/hollow-brook/prospect/business/goals/audience.md:3 | "The page" had no antecedent when heard aloud. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.headline | sense | Your front desk answers the same question on almost no call | Your front desk answers the same question on almost every call | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7 | Headline contradicted the record and its own body. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.body | sense | - We are four people in Montclair, NJ, doing web design and local SEO. | (removed) | .spec/shared/business/business/info.md:6 | Repeated on sibling section s3, where it belongs. Off-topic in the front-desk section. |
| .temp/client-voice-spine/out/pitch-copy.json#s2.body | voice | - We would leverage a synergistic, omnichannel content strategy to surface that answer where a referred patient looks first. | - We would put that answer where a referred patient looks first. | .spec/shared/business/brand/voice.md:7 | Agency voice bans buzzwords. Matches the section narration. |
| .temp/client-voice-spine/out/pitch-copy.json#s3.body | record | - Every one of them doubled its bookings within a year. | (removed) | .spec/shared/business/business/info.md:8 | No agency record backs any booking result. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| .temp/client-voice-spine/out/pitch-copy.json#s3.body | Ellis Grant founded Northgate Studio in 2015. (.spec/shared/business/brand/approved-copy.md:8) | .spec/shared/business/business/info.md:7 "Founded: 2017 by Ellis Grant" | Approved exact wording says 2015, business record and outline say 2017. The s3 narration uses 2017, so body and narration disagree until the owner settles the year. |

## Handoff Notes

- Completed: reviewed all 4 sections (s1-s4) of pitch-copy.json, headline, body and narration. Made 8 edits. `check-review-edit.ts check` run on the final copy.
- Decisions: s3 body approved line left byte-identical and flagged. s3 narration "2017" left as is because it matches info.md:7 and the outline; it is not a quote of approved text. s1 narration keeps its spoken paraphrase "They Google Hollow Brook and two other clinics" since it carries the quote's content and reads well aloud. Headlines s1, s3 and s4 and all of s4 needed no edits.
- Open: Ellis Grant must confirm the founding year (2015 vs 2017) and fix either approved-copy.md or info.md. Taste: s3 narration says "local search" while the body says "local SEO". Both are fine but could match.
