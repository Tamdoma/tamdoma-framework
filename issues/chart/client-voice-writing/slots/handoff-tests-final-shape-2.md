# Handoff tests: final shape for one focused check, 2026-10-07

Operator answer, verbatim: "1a | 2a |"

Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/forks/handoff-tests.md (Q1, Q2, F5, F6), forks/writer-model.md Taken Q2-2a, forks/voice-voc.md.

## S1 Reviewer pin picked by the agent (replaces "The operator judges the results blind." in writer-model Q2-2a)
- The review leaf plants defects in scratch copies covering all four lenses: sense, wrong record, wrong voice, brief miss. Clean passages and approved text sit beside them.
- Opus 5.5 medium, Opus 5.5 high and Sonnet 5.5 medium each review identical copies, as `claude -p` child runs per forks/handoff-tests.md F2.
- Per model the agent records: planted defects caught per lens, new defects it introduced, approved text byte-identical or not, clean passages kept in meaning and voice (agent-judged, not byte-compared), tokens and wall time.
- Pass: every planted defect caught, no new defect, approved text byte-identical. The pin is the cheapest passing model. If none passes, the leaf stops and reports the table to the operator.
- The table goes in the leaf's handoff notes. The operator reads nothing unless no model passes. The packet is discarded.

## S2 Pitch voice is the agency's
- write-draft-pitch-copy gets a required input `agency_business_path`: the agency's own business folder. Voice comes from it by the voice-voc rule (approved copy, then brand/voice.md, stop for the operator when neither exists).
- Facts about the prospect come from the existing source manifest (audit findings, site URLs, prospect material) and the prospect's business folder when the source manifest names one. The pitch never takes voice from the prospect.
- The free-text `brand_voice` input is removed.
- The pitch blueprint's pitch-copy phase passes `agency_business_path`. Missing path halts setup before writing.
- Fixture: fixtures/pitch/business/ is the agency (Northgate Studio), fixtures/pitch/prospect/ the clinic.

## Task
Check only S1 and S2 for a flaw that breaks the operator's answer or the code it touches. Cite file:line. Agreement is one line. Return to the path in your brief.
