---
skill: write-draft-pitch-copy
result: FAILED
coverage: complete
---

# Pitch copy log: HALT MISSING_PITCH_SOURCE_EVIDENCE

No copy artifact was written to `.temp/client-voice-spine/out/pitch-copy.json`.

## Cause

Outline section `s3` (headline and narration) names "Dr. Marcus Feld" as the prospect's main referring surgeon. The name is a prospect-owned proper noun. It appears in none of the prospect sources in `source-manifest.json`:

- discovery notes (`prospect/notes.md`) say only that about 70% of new patients come from surgeon referrals, with no surgeon named
- prospect records (team, testimonials, audience, services, locations, competitors, info, voice) name no referring surgeon
- agency records under `.spec/shared/business/` name only Ellis Grant and Northgate Studio

The source does not defer the value, so a placeholder is not allowed. Inventing or keeping the name would break the evidence rule.

## Checked and fine

- Voice: `brand/approved-copy.md` is absent, `brand/voice.md` exists and is approved by Ellis Grant for pitch copy (tone description, no exact wording). No `MISSING_VOICE_SOURCE`.
- s1, s2, s4 facts trace to the discovery notes (70% surgeon referrals, "Google us and two other clinics", same-therapist question, $12k-18k range).

## Needed to unblock

Either add the surgeon's name to the discovery notes or a prospect record and register it in the manifest, or change outline `s3` to drop the name (for example "Your referring surgeons send you most of your patients").
