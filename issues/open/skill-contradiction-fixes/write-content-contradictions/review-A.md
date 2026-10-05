# review-A — write-content-contradictions (check.review)

Reviewed head: `e30978a5f90c63074206a8970aa057c5f7968b5d` on `write-content-contradictions`, base `e612d10ee07104ad28aa51abe8a1a6520b4dad76`. 37 commits, 28 files, all under `.claude/skills/write-content/` (verified: `git diff --name-only` outside-skill count = 0).

## Verification evidence

- Done-criterion mapping: every decided row id in `implementation/decisions.md` (36: R1-R8, R10-R21, R23-R24, R32-R35, R40-R45, R47, R49-R50, R52) appears exactly once in `git log` subjects; `row-lines.md` has all 36 rows (R24 twice — see N2).
- Losing-side greps at head inside the skill, all zero hits: `units_per_agent_per_round: 5`, `# 5` comment, `min(total_units`, `functional-pages/`, `guide-pages/`, `core-pages/pricing`, `Semantic Embeddings`, `Definition Nugget`, `Step Na`, `inputs.brand.`, `press-release units also load`. Winning sides present (`Citation Nugget` ×9, `business.*` consumers).
- Excluded surfaces untouched: `git diff` on `extract-unit-specs.md` contains no `IA Page Type` table or `Step 2.6c`/local-business-trigger lines; `description:` and frontmatter keys diff-clean; `routes.default` reorder (R33) verified consistent with Step 0.7 and the `content_research_path` input contract.
- Spot-checked diffs: R4 (manifest ownership, incl. catalog tails marked direct-dispatch-only — matching pre-existing unit-file wording at base), R10 enum widening, R16 init-manifest claim verified real (`init-manifest.md:63` does read `_batch-assignments.candidate.yaml`), R21 marker replacements (41 literal `### X Section` → `<!-- section: id -->`, matching `section-markers.json` regex evidence), R41-R44 relaxations, R47 additions, R49 unconditional 12-row tables, R50 producer-side emission.
- Checks at head: `bun run hooks:parity` 17/0, `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings unchanged), `bun run hooks:selftest` 2196/0 — identical to base.
- Report holds the scan record verbatim (65 rows embedded), decisions, evidence, judge picks, row-lines, seed candidates, K11 list. DC1 satisfied.

## Findings

### Nits

- **N1 — R24 spans two commits** (`c0f086c80` producer-side `business.*` emission; `e30978a5f` consumer rename). "Own commit" is satisfied loosely (both name R24), and the split is documented in row-lines.md and the report's limitations. Consequence: none today; reviewability only. Evidence to promote: none — a same-row second commit is report-traceable.
- **N2 — R35 wording widened the mandatory set**: "the in-scope content types (...) and legal-page" adds legal-page beyond the 8 SKILL.md-named types. Consistent with R50 (legal specs must emit `business.*` populated from `business_data_path`), so the two fixes agree; strictly it extends the policy pick. Consequence today: none — extract emits the fields it now documents. Promotion: a real handoff producing a legal spec without `business_data_path` would fail fast; whether that is wrong is a judgment, not a defect.
- **N3 — R5 competitor-analysis/entity-extraction annotations** now cite "Step 3 (Dispatch)" with named predecessors rather than a numbered step (those subroutines have no Process step number). Reads slightly indirect; behavior-neutral.
- **N4 — judge blind score 18/22** recorded per the locked fork as a gap, not a blocker; the 4 disagreements (R8, R17, R18, R32) are evidenced rows where evidence ruled.

### Fixes

None.

## Operator actions

None.

## Verdict

`nits`
