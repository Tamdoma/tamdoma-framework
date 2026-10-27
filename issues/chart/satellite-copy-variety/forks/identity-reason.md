# Self-referential site_reason

## Question

Q1. How do pages stop opening with "This site ..." (#397)?

Options: 1a rewrite the 20 `site_reason` values as neutral purpose statements with no shared frame and change home and about to use the meaning, never the sentence; 1b let the editorial pass write a per-site reason.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- All 20 values start "This site exists" (`arch-define-entity/data/editorial-identities.json`); copied whole (`generate-persona.ts:437,448`); home and about tell the writer to tie or state it (`page-kind-home.md:21`, `page-kind-about.md:21`). (A,B)
- Research: better-than-training, inspected code. Smaller fork: picked directly per operator words.

## Taken

A's pick under autopilot, 2026-10-26: 1a. Reason: removes the shared frame at its source and stops the instructions echoing it; the copy check catches leftovers. Rejected: 1b (moves identity out of the persona for the same effect). Dissent: none (A,B). Built personas keep their stored values; only new personas and new writes change.
