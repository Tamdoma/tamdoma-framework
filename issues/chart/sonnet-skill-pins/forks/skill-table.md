# Skill table

## Question
Q1 · Beyond the writing and design already answered, which skills are Sonnet 5.5 candidates, and at which starting effort (medium or high)?

### Carries
- destination-and-gate D2 (2026-09-28): Sonnet pins are medium or high only. Former Sonnet-low candidates are tested at medium or high. Inline `lane: script` skills are not compared.
- Operator 2026-09-28 corrections (see destination-and-gate.md Carries).
- 2026-09-23 table: H-A high list, W2-A and S-A lows (issues/closed/opus-effort-tiers/chart/forks/effort-table.md:27-36).
- Related forks: destination-and-gate.md, batch-pool.md.

## Findings
- Agreed candidates, split rows and agreed keep-Opus list: slots/map-merged.md "Classification".
- Eight inline `lane: script` skills select no model, so repinning them saves nothing (A,C).
- Starting effort for writing: medium (B) vs high (C). Keeping the label `medium` across models lowers effort twice (C).
- Operator source 2026-09-28 (slots/source-blog-merged.md): scoped writing starts at medium, high on a failed medium record (A,B,C). Landing copy keeps a Sonnet high trial (B). Row test: written spec plus an existing check (A,C). Design membership unchanged (A,B,C). test-check-batch: conditional medium trial (B) vs keep Opus (C).
- Operator partial answer 2026-09-29 (writing and design), recorded after the final-shape check (slots/wave1-final-check-B.md, -C.md):
  Operator 2026-09-29, verbatim, in order:
  1. "Why don't we just simply use Sonnet 5.5 with things that are easy, like writing and design first?"
  2. "We can use Sonnet 5 medium for writing website copy and designing, except for doing mockups. Even batches is good. How about that?"
  3. "1a | 2a | 3a | 4a", answering: 1a Sonnet 5.5, not Sonnet 5. 2a landing copy is not "website copy" and stays Opus high, or is tested at Sonnet high later. 3a "Keep the test. These skills are the first to be tested at Sonnet medium. If one fails at medium, it tries high, and if that fails too it stays on Opus." 4a up to 5 per desk group, no extra cap.
  - T1 Sonnet 5.5 `medium` first trial pin for website copy: `write-content`, `write-batch`, `write-satellite-batch`.
  - T2 Sonnet 5.5 `medium` first trial pin for non-mockup design: `design-create-design-system`, `design-create-components`, `design-create-compositions`, `design-compose-batch`, `design-shape-extraction-batch`.
  - T3 (answer 3a): each switches only after its paired record passes under D2-D5. Failure at medium is retried at high. Failure at high keeps the current Opus pin.
  - T4 Stay Opus 5.5 at current effort: `design-create-mockup`, `design-variant-batch` (mockups), `write-draft-landing-copy` (Opus high).
  - Moved out of T1/T2 by the final-shape check, still open: `write-draft-pitch-copy` (pitch deck copy and narration), `cast-draft-changelog` (client update notes), neither is website copy (B,C). `write-satellite-content` (script-backed prep/finalize, writes no copy) and `design-bootstrap-image-slots` (deterministic SVG generator) (C). Wireframes (`arch-template-build-batch`, `arch-create-wireframe`): "designing" may include them, boundary not stated by the operator (B).
  - B's dispute that high escalation was not authorized is rejected: the 3a option text the operator chose says "If one fails at medium, it tries high".

- Remainder round 2026-09-29: slots/skill-table-rest-merged.md, with rebuttals skill-table-rest-rebuttal-B.md and -C.md.

## Taken
Operator 2026-09-29, verbatim: "1a | 2a | 3a | 4a | 5a | Question: How are these gonna be trialled when I'm not using clawed code for implementation inside of the lifecycle at all?"
Round: slots/skill-table-rest-merged.md.

- T1-T4 as recorded in Findings "Operator partial answer 2026-09-29", minus the rows the wave-1 final-shape check moved out.
- T5 (1a) Trial at Sonnet 5.5 medium, retry at high on failure (T3): `dev-extract-batch`, `dev-assemble-batch`, `test-meta-tag-batch`, `test-schema-batch`, `arch-template-build-batch`, `arch-discover-page-schema`, `write-draft-pitch-copy`. Pool workers trial in scratch Sonnet slots and move to production through the matching P1 group.
- T6 (2a) Trial at Sonnet 5.5 medium with seeded-defect inputs that each must catch: `test-verify`, `test-check-batch`. A missed seeded defect fails the record.
- T7 (3a, 4a, 5a) No trial, keep the current Opus 5.5 pin: `write-satellite-publish-cadence`, `arch-create-wireframe`, `arch-design-landing-wireframe`, and every other forked skill not named in T1, T2, T5 or T6. Any T7 skill can reopen later only with usage receipts.
- Foreclosed: Sonnet start at high, trials for script-run steps, operator buttons, deploys, planning, meta and audits in this chart.
