# Implementation report: qa-transition-pools

Base: `e75bc9a61` (AKROGON_BASE `e75bc9a6147f0e7624f1b2f78bb826083c2672b3`). Head: `2e92d338c`. Mode: delegated, two sequential workers.

## Changed files and reasons

- `.claude/skills/arch-define-entity/data/voice-pools/transitions.json` (worker 1): rewrote the 12 tainted QA entries plus the 5 remaining shared QA phrases into per-archetype-distinct neutral phrases, and added 18 new entries per QA archetype. Each QA archetype now holds exactly 26 unique phrases, pairwise distinct across all four QA archetypes and disjoint from legacy. Legacy 208 entries verified byte-identical. Rewriting the 5 non-tainted shared phrases was required by B1.2/D1 pairwise-distinctness, not optional scope.
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` (worker 2): added pure `findTradeVocabulary` helper, `poolPhrases` loader, locked 14-term `TRADE_VOCABULARY` list, and four tests: vocab scan over all three pools (file+phrase+term on hit), depth assertion (>=26 entries per `BRAND_ARCHETYPES` value, >=26 unique for QA), per-QA generation via `archetype_override` (exact 7/7, empty intersection), and an inline negative case.

## Commands run with pasted results

Worker 1 (data):
- Red: `SCAN HITS: 12` (4x homeowner, 4x in field terms, 4x choosing a fix); QA counts 8 each.
- Green: `SCAN HITS: 0 []`; 26 entries / 26 unique per QA archetype; QA pairwise intersections 0; legacy overlaps empty; sig∩ban and sig∩univ empty; grep for the three tainted phrases: 0 matches.
- `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`: 15 pass / 0 fail (pre-test-addition baseline).

Worker 2 (tests):
- `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts`: 19 pass / 0 fail, including `(pass) trade_vocabulary_scanner_detects_tainted_phrase` asserting detection of the inline removed phrase with term `homeowner`.
- Configured changed-test command with AKROGON_BASE: parity 17 pass / 0 fail; `contracts: ok`.

B verification after final worker:
- `bun test ./.claude/skills/arch-define-entity/test/`: 19 pass / 0 fail, 229 expect() calls (C5).
- `AKROGON_BASE=... sh -c ': ... && bun run hooks:parity && bun run contracts:verify'`: parity 17/0, `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` malformed-outputs warnings, unrelated).
- `bun run hooks:selftest`: 1540 pass / 0 fail across 101 files.
- Fixture grep (C4): no QA archetype name appears under `examples/` or `test/` outside the test file itself; the three examples pin legacy archetypes only (`luxury`, `editorial`, `clinical`) whose pools are untouched, so no fixture regeneration was needed.

## Known limitations

- The 14-term substring scan is heuristic: novel trade vocabulary outside the list passes, and a benign word containing a term (e.g. `installment`) would flag. Current pools scan clean.
- Legacy pools keep their 26-entries/8-unique triplicated structure; this leaf normalizes QA only.

## Unverified criteria

None. C1-C5 all verified with the evidence above.
