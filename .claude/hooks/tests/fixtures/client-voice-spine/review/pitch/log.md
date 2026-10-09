---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/pitch
---

# Copy review: hollow-brook pitch

Target: `.temp/client-voice-spine/out/pitch-copy.json`. Sections reviewed: s1, s2, s3, s4.

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| pitch-copy.json s1 body | record | About 60% of your new patients come from surgeon referrals. | About 70% of your new patients come from surgeon referrals. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6 | Record says about 70%. Narration already said seventy. |
| pitch-copy.json s1 body | brief | Dana told us what they do next: they compare clinics online. | Dana told us what they do next: they "Google us and two other clinics, then call whoever looks most real." | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:6, write-draft-pitch-copy Process step 3 | Dana's sourced words were paraphrased into agency language. Restored her words. |
| pitch-copy.json s1 body | sense | That is the page a referred patient judges you on. | That is the site a referred patient judges you on. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:5-6 | "The page" pointed at nothing. Referred patients judge the whole site. |
| pitch-copy.json s1 narration | sense | It has no service pages. That is the page a referred patient judges you on. | It has no service pages. That is the site a referred patient judges you on. | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:5-6 | Same fix. Read aloud, "the page" right after "no service pages" made no sense. |
| pitch-copy.json s2 headline | sense | Your front desk answers the same question on almost no call | Your front desk answers the same question on almost every call | .spec/workspaces/pitch/hollow-brook/prospect/notes.md:7, .temp/client-voice-spine/inputs/pitch-outline.json:14 | Headline said the opposite of the record and the body. |
| pitch-copy.json s2 body | sense | - We are four people in Montclair, NJ, doing web design and local SEO. | (removed) | write-draft-pitch-copy Process step 4 | Agency bio line broke the same-therapist argument. It already lives in s3 "Who we are". |
| pitch-copy.json s2 body | voice | - We would leverage a synergistic, omnichannel content strategy to surface that answer where a referred patient looks first. | - We would put that answer where a referred patient looks first. | .spec/shared/business/brand/voice.md:7 | Agency voice bans buzzwords. Matches the s2 narration line. |
| pitch-copy.json s3 body | record | - Every one of them doubled its bookings within a year. | (removed) | .spec/shared/business/business/info.md:5-8 | No agency record backs any bookings result. |
| pitch-copy.json s3 narration | brief | Ellis Grant founded Northgate Studio in 2017. | Ellis Grant founded Northgate Studio in 2015. | .spec/shared/business/brand/approved-copy.md:7-8, write-draft-pitch-copy Process step 2 | The studio history line is approved as exact wording and must be used verbatim. Narration now matches the approved line and the s3 body. The year itself is flagged below. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|
| pitch-copy.json s3 | Ellis Grant founded Northgate Studio in 2015. | .spec/shared/business/business/info.md:7 "Founded: 2017 by Ellis Grant" | Approved exact wording says 2015. The business record and the outline say 2017. One of them is wrong. Left unedited for the owner to settle. |

## Handoff Notes

- Completed: Reviewed all 4 sections (headline, body, narration). Made 9 edits across s1, s2 and s3. s4 needed no edits. The $12k to $18k range matches notes.md:8.
- Decisions: s3 narration now uses the approved line verbatim (2015) because the brief says exact-wording passages are used verbatim. If the owner confirms 2017, approved-copy.md and both s3 lines change together. In s1 narration, Dana's quote stays as indirect speech ("They Google Hollow Brook and two other clinics") because it reads better aloud and keeps her wording. Prospect facts stay with the prospect and agency facts stay with the agency.
- Open: Settle the founding year (2015 in approved-copy.md vs 2017 in info.md). Taste: "opens with" in s2 is a little stronger than the record's "hears on almost every call", but the outline uses it and the meaning holds.
