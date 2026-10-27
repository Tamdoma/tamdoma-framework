# Which persona voice fields reach the writer

## Question

Q1. The persona holds `voice_seed`, `tone_of_voice`, `writing_instructions`, `temperament`, but the brief carries only `editorial_identity`. Which reach the writer?

Options: 1a all fields unchanged; 1b tone, temperament, sentence band and formality, writing instructions, with no pooled transition phrases; 1c none.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- `prepare-briefs.ts:872` takes only `editorial_identity`; no writer instruction names the other fields (grep, 2026-10-26). (A)
- `generate-persona.ts:110` carries literal `signature_transitions` and `banned_transitions`; `:739` picks seven phrases from shared pools. Forwarding them makes a new recurring phrase source and conflicts with `kit/quickref.md:40` "no banned-word lists". (B, rebuttal)
- Research: better-than-training, inspected code above. Changed: option 1b added.

## Taken

A's pick under autopilot, 2026-10-26: 1b. The brief carries `tone_of_voice`, `temperament`, `writing_instructions` and the `voice_seed` sentence-length band, formality and clause depth. Pooled transition phrases are not passed. Precedence: the editorial pass direction, then editorial identity, then voice fields. Reason: real per-site voice at no new model cost, without adding a shared phrase pool. Rejected: 1a (pooled phrases repeat across sites), 1c (wastes existing per-site voice). Dissent: none (A,B).
