# Slot C: writer-model fork, blind view

Chart: issues/chart/client-voice-writing (read CHART.md and forks/writer-model.md, forks/checks.md Taken, forks/fact-pool.md Taken). Do not read other slots' writer-model files.

## Question
Q1: Which model and effort pins the page writers in all four lanes: write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch. Today all are claude-sonnet-5-5 / high, an operator call on 2026-09-29 (issues/closed/sonnet-writing). Batch workers run with their slot's pin: slots 1-5 Opus 5.5 medium, 6-10 Sonnet 5.5 high (issues/closed/sonnet-writing/sonnet-slot-group/brief.md). Pins are enforced by .claude/hooks/tests/skill-effort-pins.test.ts and contracts-verify.
Q2: Which model and effort pins the one new review skill (content-writing-review, copy-review, pitch-copy-review, satellite content-review). It reads all affected pages with the brief, voice, approved copy, research and facts, and edits concrete defects in place.

## Operator, verbatim (checks Q3 answer)
"We need a subphase after the main content is written done by a smarter model. So for example, if Opus 5.5 on medium effort is writing the content, maybe we should hae OPA 5.5 high, or maybe not even a smarter model, maybe Sonnet 5.5 medium is also good enough because of the costs to see if the main writer missed something."

## Context
The chart removes sentence-mechanics rules, style gates and the content-quality phase. Writers now get voice, approved copy, VOC quotes and assigned facts. Destination: client voice at bounded cost. Map K10 (slots/map-merged.md:90).

## Answer
Under 40 lines, codes F1..Fn, file:line evidence:
1. Your pin for writers and for the reviewer, and why. Does removing the rules change which model fits?
2. What must change with each option (slot group, pin tests, contracts-verify oracle basis, effort-guard). Is a new slot group needed for any option?
3. Should the pick be measured before committing, and how, cheaply. What would the measurement prove.
4. Pitfalls over the work's lifetime.
5. One outside source (Anthropic model or effort docs, or a practitioner) with URL and date read, or the failed search.
Write to issues/chart/client-voice-writing/slots/writer-model-C.md. Reply only "done".
