# Review B: qa-transition-pools

Base: `e75bc9a61`. Reviewed head: `2e92d338c`. Scope: 2 files, data JSON plus skill test only. No `banned-transitions.json`, `universal-bans.json`, `generate-persona.ts`, or `archetypes.json` change, matching the design exclusions.

## Verification evidence (independent rerun)

- Legacy rows old/new 208/208, byte-identical: true.
- Per QA archetype: rows 26, unique 26, cross-QA duplicates 0, legacy duplicates 0, exact banned overlap 0, exact universal overlap 0.
- 14-term lowercase substring scan over all three pool files: 0 hits.
- `bun test ./.claude/skills/arch-define-entity/test/`: 19 pass / 0 fail, 229 expect() calls.
- Read all 104 QA phrases: replacements keep the source grammatical shapes, no industry audience noun or trade term; new phrases end in connectives and match each archetype voice.
- Test diff: vocab list matches the design's 14 terms exactly; scan covers all three files with file+phrase+term on failure; depth asserts >=26 per `BRAND_ARCHETYPES` value plus >=26 unique for QA; per-QA generation via `archetype_override` asserts exact 7/7 with empty intersection; negative case detects the inline removed phrase. No mocks of the unit under test.
- Fixture check confirmed: examples pin legacy archetypes only (`luxury`, `editorial`, `clinical`); no QA `signature_transitions` pinned anywhere. C4 no-op stands.
- Docs: no AREA.md in the diff; SKILL.md and kit/quickref.md name no pool depth or QA phrases, so no documented behavior changed and no doc update is owed.

## Findings

None. The >=26 (rather than exactly-26) test assertion follows the plan's D5(b) and the design's literal depth rule; the live data holds exactly 26 per QA archetype as D1 requires.

## Verdict

ready
