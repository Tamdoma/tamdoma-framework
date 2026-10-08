# Brief: pitch-writing-brief

## What
A pitch is your agency speaking to a prospect, so it speaks in the agency's voice:
- In a pitch consumer, `.spec/shared/business` is the agency's folder. The pitch outline step, the pitch writer and the pitch review all take `business_data_path`, and voice resolves by the voice rule (approved copy, then `brand/voice.md`, stop when neither exists).
- The prospect's material arrives through the existing source manifest.
- The free-text `brand_voice` input is removed.

The pitch writer (write-draft-pitch-copy) loses the Wiebe formula library and the PAS, Rule of One and Seven Sweeps step. It gets the same short brief as the other lanes. Its proper-noun and claim evidence admits the agency's own business records as well as the source manifest, keeping agency and prospect apart.

## Why
The pitch lane can only read the prospect (`pitch-outline.schema.json:5-8` `client_slug`), and the writer takes only a loose `brand_voice` string (write-draft-pitch-copy SKILL.md:27-29). So a pitch sounds like the clinic praising itself, and it is written to formulas.

## Done-criteria
1. The context of a real write-draft-pitch-copy dispatch contains no `joanna-wiebe-methodology.md` and none of the retired principle names.
2. The pitch outline handoff carries `business_data_path` and passes PCC-PITCH-002 (`client-pitch-presentation.md:62`). `pitch-setup-outline-config` (:61) halts before writing when the agency folder has no approved copy and no voice.md.
3. The outline's headline and narration drafts and the pitch copy read in the agency's voice from that folder. The `brand_voice` input no longer exists, and nothing reads it.
4. A pitch naming the agency's own team or credentials passes proper-noun evidence from the agency's business records. A prospect name absent from the source manifest still halts with `MISSING_PITCH_SOURCE_EVIDENCE`.
5. Spine stage 4 (pitch write) is recorded from one real run on the pitch fixture at claude-sonnet-5-5/high, with the child's model and effort proven from its transcript, (C) and replayed in `bun run hooks:selftest`. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
