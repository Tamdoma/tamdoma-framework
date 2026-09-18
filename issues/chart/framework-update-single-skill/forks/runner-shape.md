# Runner shape

## Question
Q1 · Is the update one program with typed halts, or a SKILL.md step list that invokes several scripts?

### Carries
- Lock: one public skill `admin-factory-update`, script lane, no arguments by default.
- Lock: root-artifact merger (`run-root-artifact-merge.ts`, 928 lines) moves unchanged.
- Related: forks/commit-boundary.md, forks/transition.md.

## Findings
- (A) Today the order lives in prose across admin-factory-update/SKILL.md:30-149 and admin-fetchmerge/SKILL.md:34-59, and the model types git commands by hand (fetch, rev-parse, merge --no-commit, checkout --ours/--theirs, commit). Tier better-than-training, inspected 2026-09-18.
- (B) Thin model wrapper over retained deterministic modules; model supplies only ambiguous decisions and operator confirmations. No disagreement with one entry program in rebuttal.
- (both) Deterministic first; the skill session is the only model; no nested Skill dispatch, no fork, no handoff JSON.
- Tests: six package.json scripts (57-62) and five fixture suites become one `test:factory-update` with one fixtures file per stage; fixture topology rebuilt around the release publisher (fetchmerge test/run-fixtures.ts:642,710,787 still build `tamdomasource/main`).

## Taken
2026-09-18 operator: `1a`. One entry script with typed halts, thin SKILL.md. Foreclosed: prose step list.
