# Plan: qa-transition-pools (synthesis, debate off)

Direct synthesis from brief.md + design.md + live surfaces. No positions or rebuttals (debate: no).

## Read-first

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:12-30` (BRAND_ARCHETYPES), `:138-146` (entry shape), `:371-375` (pickMany), `:460-493` (composeVoiceSeed)
- `.claude/skills/arch-define-entity/data/voice-pools/transitions.json:1265-1421` (QA block, 12 tainted entries)
- `.claude/skills/arch-define-entity/data/voice-pools/banned-transitions.json` (QA block, disjointness reference)
- `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json` (exclusion set)
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` (baseHandoff, runPersona, archetype_override)
- `.claude/skills/arch-define-entity/data/persona.schema.json` (signature/banned minItems 5: schema will not catch a 7-draw shortfall, the test must assert 7)
- `learnings/LESSONS.md` (bun test needs `./` prefix; assertions land in the named test file; leaf artifacts go to the authoritative checkout)

## Needed interfaces

- Entry shape stays `{ phrase: string, archetype_affinity: BrandArchetype[] }`; draw stays `pickMany(..., 7, seed, label)`.
- `pickMany` dedupes then slices with no halt on shortfall, so pool depth means unique phrases, not entry rows.
- `generatePersona(handoff)` with `site_type: local_qa` plus `archetype_override: { brand_archetype }` forces each QA archetype through the existing harness.
- `siteTypeEligibility.local_qa` is the four QA archetypes; exclusions: no change to `generate-persona.ts`, `archetypes.json`, `universal-bans.json` content, or any consumer persona.

## Decisions

- D1: Each QA archetype ends with exactly 26 entries that are 26 unique phrases, pairwise distinct across all four QA archetypes and disjoint from every legacy phrase. This matches the legacy invariant (verified: only the 8 QA phrases are shared across archetypes; all legacy phrases are archetype-exclusive) and fixes the 7-from-8 draw overlap. Do not copy the legacy triplicated-8 row pattern.
- D2: The 12 tainted entries become 12 distinct neutral phrases, 3 per archetype, keeping each source shape: `for <neutral audience> <reading verb> this, the safest distinction is`; `in <neutral> terms, the answer turns on`; `before <neutral choice verb> <neutral object>, the evidence to check is`. No industry audience noun or trade term.
- D3: The remaining 18 entries per QA archetype are new neutral lead-in clauses ending in a connective (`is`, `on`, `with`, `to`), in each archetype's existing voice (master_practitioner decisive, patient_teacher guiding, field_veteran plainspoken, methodical_diagnostician procedural). Every new phrase must pass the D5 scan and the D1 uniqueness check.
- D4: `banned-transitions.json` is unchanged. Verified live: per QA archetype sig∩ban=0, sig∩univ=0, ban∩univ=0, so 8 banned entries yield 7 after exclusions. Constraint: no new signature phrase may exactly equal any phrase in its archetype's banned pool or in `universal-bans.json`; the C2 test catches any collision.
- D5: One test addition in `generate-persona.test.ts` with four parts: (a) vocabulary scan over `transitions.json`, `banned-transitions.json`, `universal-bans.json` using the design's 14-term list as lowercase substring match, failing with file plus phrase plus term; (b) depth assertion that every `BRAND_ARCHETYPES` value has at least 26 `transitions.json` entries; (c) per-QA generation via `archetype_override` asserting 7 signature and 7 banned transitions with empty intersection; (d) negative case proving the scanner flags a deliberately tainted inline phrase. Scanner is a pure helper so (d) needs no temp files.
- D6: No fixture regeneration. Verified: no file under `test/` or `examples/` pins a QA persona's `signature_transitions`; only legacy brand/temperament/persona_id are pinned and legacy pools are untouched. The implementation report records this with the grep evidence.
- D7: Data-only fix, no `generate-persona.ts` change, per the locked design.

## Acceptance criteria

- C1 (brief 1): The 12 entries at transitions.json:1265-1421 are neutral phrases of the same grammatical shape with no industry audience noun or trade term.
- C2 (brief 2): Each QA archetype has exactly 26 `transitions.json` entries; per-QA generation yields 7 signature and 7 banned transitions with no overlap.
- C3 (brief 3): The vocabulary test fails on any listed-term hit in any of the three pools and asserts at least 26 entries per `BRAND_ARCHETYPES` value; the negative case fails on a deliberately tainted phrase.
- C4 (brief 4): Fixture check done; any regenerated fixture plus reason recorded, or no-op recorded with evidence.
- C5 (brief 5): `bun test ./.claude/skills/arch-define-entity/test/` passes.

## Checklist

1. `data/voice-pools/transitions.json` (D1, D2, D3 → C1, C2): rewrite 12 entries, add 72 entries; verify per-archetype count 26, per-archetype uniqueness 26, cross-archetype QA disjointness, legacy disjointness, D4 exact-disjointness from banned plus universal.
2. `test/generate-persona.test.ts` (D5 → C2, C3): add the four-part test; verify it passes on the fixed pools and part (d) detects taint.
3. Fixture grep (D6 → C4): grep `test/` and `examples/` for QA archetype names plus `signature_transitions`; record result in the report.
4. Full skill suite (→ C5): `bun test ./.claude/skills/arch-define-entity/test/` green.

## Verification

- `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts` (note `./` prefix, per 2026-09-13 lesson).
- Count check: per-archetype entry counts from `transitions.json` equal 26 for the four QA archetypes.
- Scan check: 14-term lowercase substring scan over all three pool files returns zero hits.
- Generation check: one `generatePersona` call per QA archetype via `archetype_override` in the harness, asserting 7 plus 7 plus empty intersection.

No agent or human doc is affected: SKILL.md and kit/quickref.md document pool shapes, not pool contents or depth.

## Open limitation

The 14-term substring list is heuristic: novel trade vocabulary outside the list passes the scan, so future pool additions are only guarded for listed terms.

Dependencies: none. Credentials: none named by the design; no env check required.
