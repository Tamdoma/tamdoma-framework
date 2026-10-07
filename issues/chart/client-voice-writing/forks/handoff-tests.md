# Handoff tests

## Question
Q1: Who picks the reviewer's final model after the planted-error test: the agent from the test results, or the operator from a blind comparison the agent prepares?
Q2: Whose voice does a pitch speak in: the pitching agency's, from a declared agency voice file, or the prospect's business folder?

### Carries
- Operator 2026-10-07, verbatim: "1 ok | 2a | 3 - blepsis you have access to, Claude will be running these tasks, but you need to instruct Claude inside of the handoffs to create tests for itself by spawning subagents that will be writing. Is that clear? | n3 - invent the project | N4 - pick one randomly"
- writer-model Q2-2a as recorded: "The operator judges the results blind."
- voice-voc line 4 groups pitch with the client-copy lanes that read the shared business folder.
- Shape checked: [slots/handoff-tests-final-shape.md](../slots/handoff-tests-final-shape.md), [B](../slots/handoff-tests-final-check-B.md), [C](../slots/handoff-tests-final-check-C.md).

## Findings
- F1 Tree A1-A10 approved, debate no (operator "1 ok | 2a").
- F2 Self-made tests: each leaf that changes a writer, reviewer or research skill carries one sentence in its brief telling the implementer to spawn real writing runs and check them, with a test script as the tool (C F5). Runs are `claude -p --model <pin> --effort <pin> --output-format json` child sessions, because akrogon's claude harness forces Agent subagents to Sonnet (akrogon config harnesses.claude). Proof P2 in forks/writer-model.md.
  - The child env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL`, as run-batch-lane-trace.ts:491 already does for effort, or fork skills inherit the Sonnet force (C F1).
  - One session drives a scratch consumer at a time, and the lease is released between sessions as the trace does (run-batch-lane-trace.ts:613, session-lease.ts:182-193,233). Concurrent runs each get their own scratch consumer (B F2, C F2).
  - The scratch consumer's settings list both models in availableModels, or effort-guard blocks the Opus run (effort-guard.ts:128-130) (C F3).
  - Batch writers are proved through real batch-lane handoffs and slot dispatch, not as direct text (pretool-skill.ts:217-228,327-330) (B F3). The selected skill's model and effort are proved from its own child transcript, not only the outer session (B F1).
  - Committed tests replay output recorded from one real run with capture command, source revision and pin. A changed prompt always gets one fresh real run through its consumers (standing-design chain rule) (B F7).
- F3 Invented projects at `fixtures/<lane>/` (website Hollow Brook PT with voice.md, landing Ledgerline with approved copy only, pitch Northgate Studio to Hollow Brook with voice.md, satellite Summit Movement Notes with editorial identity). Every invented fact, approval and testimonial is marked fixture. Real competitor reviews stay competitor-tagged and never stand for the fixture's outcomes (B F8).
- F4 Proof P1 in forks/voice-voc.md proves browser access to real review text, not the research skill's provenance, reuse, relevance or write authority, which stay acceptance cases (B F8).
- F5 Q1 split: B says the operator's blind judgement stands, agents prepare it (B F4). C says agent-judged is fair because planted defects give ground truth, with plants covering all four lenses (sense, record, voice, brief miss) (C F6). B: score missed and newly introduced defects too, and judge clean prose by meaning, not bytes. Approved text stays byte-identical (B F5).
- F6 Q2 gap: the pitch lane's only business folder is the prospect's (pitch-outline.schema.json:5-8 `client_slug`) and write-draft-pitch-copy takes only an optional free-text `brand_voice` (SKILL.md:27-29). The agency's voice has no path today (B F6, C F7).

## Taken
Operator 2026-10-07, verbatim: "1a | 2a |". Restated once ("elid"). Final shape checked by B and C: [slots/handoff-tests-final-shape-2.md](../slots/handoff-tests-final-shape-2.md), [B](../slots/handoff-tests-final-check-2-B.md), [C](../slots/handoff-tests-final-check-2-C.md).

- Q1-1a: the agent picks the reviewer pin from planted-defect results. Replaces "The operator judges the results blind." in writer-model Q2-2a.
  - Plants cover all four lenses (sense, wrong record, wrong voice, brief miss) beside clean passages and approved text.
  - Each pin runs in its own scratch consumer whose review skill frontmatter carries that pin, so every child run is `verified`, not an effort `mismatch` (effort-guard.ts:169-177, pretool-skill.ts:133-140) (C F1).
  - Pass: every editable planted defect fixed with a supported correction or removal, approved-text defects flagged with the text byte-identical, clean passages keep meaning and voice (agent-judged), no new defect (B F1).
  - The table per pin holds catches per lens, fixes, new defects, approved-text result, `total_cost_usd`, token and cache breakdown, wall time. The pin is the lowest-cost passing one by `total_cost_usd`, never by token count (B F2). No pass stops the leaf and sends the table to the operator. The packet is discarded.
- Q2-2a: a pitch speaks in the agency's voice.
  - Rule: in a pitch consumer, `.spec/shared/business` is the speaker's (agency's) folder. Handoff paths are repo-relative (validate-handoff-schema.ts:10), so no outside folder. The prospect's material comes through the source manifest (C F4).
  - No new key. The pitch writer and the pitch review take `business_data_path` and voice resolves by the voice-voc rule (approved copy, then voice.md, stop when neither) (C F3, B F3). The outline's headline and narration drafts read the same voice (B F3).
  - The pitch writer's proper-noun and claim evidence admits the agency's business records as well as the source manifest, with agency and prospect ownership kept separate (write-draft-pitch-copy SKILL.md:68) (B F4).
  - The halt for a missing voice source sits in `pitch-setup-outline-config`, where `client_slug` resolves (client-pitch-presentation.md:61, dev-create-pitch SKILL.md:139). The outline handoff carries the input, or PCC-PITCH-002 fails at dispatch (client-pitch-presentation.md:62) (C F5).
  - The free-text `brand_voice` input is removed. Nothing else reads it (C F6).
  - Fixture: fixtures/pitch/business/ is the agency (Northgate Studio), fixtures/pitch/prospect/ the clinic.
- Self-made tests and invented projects per F2-F3, voice picks website voice.md, landing approved copy only, pitch voice.md (operator "N4 - pick one randomly").

Foreclosed: operator blind judgement of reviewer pins (1b), pitch voice from the prospect (2b), a separate `agency_business_path` key.
