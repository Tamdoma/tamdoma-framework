# Design: qa-transition-pools

## Binding decisions, verbatim
- Tainted phrases, Q1 "1a", Q2 "2a" (2026-09-22): rewrite the 12 phrases to niche-neutral phrasing of the same grammatical shape, deepen each of the four QA archetype pools to 26 entries, and add a test that scans all three voice pools for trade vocabulary and asserts pool depth per archetype. Data-only fix, no persona code change. Foreclosed: a `niche_affinity` field with filtering in `generate-persona.ts`; leaving the QA pools at 8.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth, no secrets, no browser. The end-to-end check is a real `generate-persona.ts` invocation per QA archetype through the existing test harness, leaving the generated persona as the artifact. Negative case: the vocabulary test with a deliberately tainted fixture entry fails.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-define-entity/data/voice-pools/transitions.json`, `banned-transitions.json` (only if criterion 2 needs more entries), `test/generate-persona.test.ts`, and QA persona fixtures under `test/`.
Literal interfaces: entry shape stays `{ "phrase": string, "archetype_affinity": BrandArchetype[] }` (`generate-persona.ts:138-146`); draw stays `pickMany(..., 7, seed, 'signature-transitions')`. Vocabulary list for the test, lowercase substring match on each phrase: `homeowner`, `contractor`, `technician`, `tradesman`, `crew`, `jobsite`, `in field terms`, `choosing a fix`, `install`, `repair call`, `service call`, `patient`, `clinic`, `treatment`. Depth assertion: for each `BRAND_ARCHETYPES` value, count of entries whose `archetype_affinity` includes it is at least 26.
Exclusions: no change to `generate-persona.ts`, `archetypes.json`, `universal-bans.json` content, or any consumer persona.
Dependencies: none.
