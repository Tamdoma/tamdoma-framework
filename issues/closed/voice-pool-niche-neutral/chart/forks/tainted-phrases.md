# Tainted phrases

## Question
Q1 Are the 12 home-services phrases rewritten to niche-neutral phrasing in place, or does the pool gain a niche affinity that the persona step filters on?
Q2 Are the four QA archetype pools deepened from 8 entries to match the 26-entry legacy pools?

### Carries
None.

## Findings
(A 2026-09-22, better-than-training) `transitions.json:1265-1421`, `generate-persona.ts:463-468,183-188`. Draw is 7 from an 8-entry pool for every `local_qa` archetype. `arch-define-entity` receives `niche` (SKILL.md:18) but nothing in the voice pools keys on it. `banned-transitions.json` and `universal-bans.json` hold no industry vocabulary (grep for homeowner, contractor, field terms, fix: 0 hits outside transitions.json).

## Taken

## Taken
Q1 "1a", Q2 "2a" (2026-09-22): rewrite the 12 phrases to niche-neutral phrasing of the same grammatical shape, deepen each of the four QA archetype pools to 26 entries, and add a test that scans all three voice pools for trade vocabulary and asserts pool depth per archetype. Data-only fix, no persona code change. Foreclosed: a `niche_affinity` field with filtering in `generate-persona.ts`; leaving the QA pools at 8.

## Leaf review merge (2026-09-22)
B (codex, slots/leaf-review-B.md D1): no disagreement. Draft handed off unchanged.
