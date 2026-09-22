# Brief: qa-transition-pools

## What
`.claude/skills/arch-define-entity/data/voice-pools/transitions.json` carries no phrase naming an industry's audience or trade, the four `local_qa` archetypes (`master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician`) each have 26 entries like the legacy archetypes, and a test in `test/generate-persona.test.ts` fails when any voice-pool phrase carries trade vocabulary or any archetype pool holds fewer than 26 entries.

## Why
The 12 entries at transitions.json:1265-1421 say "for a homeowner reading this", "in field terms", "before choosing a fix". The persona step draws 7 phrases from an 8-entry pool for every `local_qa` archetype (`generate-persona.ts:463-468,183-188`), so every `local_qa` persona in any niche publishes at least two of them, and two same-archetype sites share 6 of 7 signature transitions (Tamdoma/tamdoma-framework#36).

## Done-criteria
1. The 12 tainted phrases are replaced by phrases of the same grammatical shape (a lead-in clause ending in a connective such as "is" or "on") with no industry audience noun or trade term.
2. Each of the four QA archetypes has exactly 26 entries in `transitions.json` and its `banned-transitions.json` pool is large enough that `pickMany(..., 7)` for banned transitions still succeeds after excluding signature and universal phrases; run `generate-persona.ts` for each QA archetype through the existing test harness and assert 7 signature and 7 banned transitions with no overlap.
3. A test scans `transitions.json`, `banned-transitions.json` and `universal-bans.json` for the vocabulary list fixed in design.md and fails on any hit, and asserts every archetype in `BRAND_ARCHETYPES` has at least 26 `transitions.json` entries.
4. Any fixture in `test/` that pins a QA persona's `signature_transitions` byte-for-byte is regenerated and the reason recorded in the report.
5. `bun test ./.claude/skills/arch-define-entity/test/` passes.

Credentials: none.
