# Brief 2 — prose-asserts unit B: test-verify + scan-skill-shape

## 1. Goal

Delete wording-only (P-class) assertions in your owned files and remove the `checkCrossSkillLane` exact-sentence enforcement from `scan-skill-shape.ts`, keeping every F/L/H assertion. Executes plan decisions D1, D2, D5, D7, D9, D12. Leaf: prose-asserts. Your worktree: `/home/ivan/.akrogon/worktrees/framework/prose-asserts-u2`.

## 2. Acceptance criteria

- AC1: `.claude/skills/test-verify/test/spec-contracts.test.ts` :51-54 and :149-151: replace each prose-literal anchor with a parsed anchor (frontmatter field, heading, or structural token the checker actually parses — inspect `checkReportCoverageSpec`/`checkInvariantAdherenceSpec` first); if no parsed anchor exists for the case, delete the case. The reword-tolerance intent must survive where a parsed anchor exists: the test still proves a reworded spec passes.
- AC2: `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — keep '60 characters'/'160 characters' (D9: parsed caps). Delete only a prose-wrapper assert with no parsed token; none are expected.
- AC3: `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js` — delete :25 `assert.match(svg, /Files Touched/)`; keep :7-28 everything else.
- AC4: `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — delete wording pins at :229,:233 ('navigation-residency obligation' and sibling prose phrases per inventory section 10); keep table-row and type literals.
- AC5: `.claude/hooks/scripts/scan-skill-shape.ts` — delete `checkCrossSkillLane` (:745-760), its call site, `crossSkillAdjacentText`/`analyzeCrossSkillLane`/`CROSS_SKILL_LANE_SENTENCE` if they become dead, and any Finding codes used only there. Every other check stays.
- AC6: `.claude/hooks/tests/scan-skill-shape.test.ts` — delete the cases covering the removed cross-skill-lane checks; keep all others. Read the test file first to find which cases those are.
- AC7: DC1 experiment per committed md a deleted assert read: reword one prose sentence (no frontmatter/parsed structure/literal token), run the reading command green, `git restore` the md. Files: `test-verify/subroutines/verify/{report-coverage,meta-content-coverage,invariant-adherence}.md`; `design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md`; `.claude/docs/canonical-data-sources.md`; for the removed scan check, one SKILL.md that carried the canonical-lane sentence (e.g. `.claude/skills/_template/SKILL.md` — reword the sentence there, run `bun .claude/hooks/scripts/scan-skill-shape.ts` green, revert). Never committed.
- AC8: Report lists per file each kept committed-md assert with consuming code, plus inventory misclassifications found.

## 3. Read-first

- `implementation/prose-inventory-outside-hooks.md` sections 10,11,12,14,23 (your files; leaf folder path below).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — to see what the checker parses before touching its test.
- `.claude/hooks/scripts/scan-skill-shape.ts` `checkCrossSkillLane`, `analyzeCrossSkillLane`, `crossSkillAdjacentText` and the call site.

## 4. Change list and interfaces

Owned paths:
- `.claude/skills/test-verify/test/spec-contracts.test.ts`
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts`
- `.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js`
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/tests/scan-skill-shape.test.ts`

Untouched (verified no P): `design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`, `test-audit-backlink-portfolio/scripts/kit-smoke-check.py`. Do not edit them.

## 5. Do-not

- Do not touch other files; siblings own them. Exception: none — mismatch return.
- Do not write/edit tests for proof, add cases, or fix a red expectation. Planned deletions and AC1's anchor replacement are the only test edits. Exception: none.
- Do not weaken kept F/L/H asserts. Exception: none.
- Do not commit md rewords or leaf artifacts. Exception: none.
- In `scan-skill-shape.ts`, do not alter finding codes shared with other checks; remove only what the deleted check owned. Exception: none.

Reasons restated: sibling ownership; tests locked; keep-set is coverage; probes never commit; shared codes are other checks' contracts.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. `test-verify` pair: read `verify-spec-contracts.ts` parsing, then edit `spec-contracts.test.ts` per AC1 and the script per AC2.
3. `scaffold.test.js` :25 deletion; `verify-canonical-data-source-fixtures.js` wording deletions.
4. `scan-skill-shape.ts`: remove `checkCrossSkillLane` and dead helpers; then `scan-skill-shape.test.ts`: remove cases covering them.
5. Run section-7 commands green.
6. DC1 experiments per AC7; `git restore` each md.
7. Clean status; one commit of owned paths, `test(prose-asserts): delete wording-only assertions in test-verify/scan-skill-shape` with `Test-Change: <path> prose-asserts brief: wording-only assertion deletion` per matched file (`spec-contracts.test.ts`, `scaffold.test.js`, `scan-skill-shape.test.ts` match the rule; the `scripts/` verify files do not — apply per file).

Advisory: ~6 files, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/test-verify/test/`
- `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts`
- `bun test ./.claude/skills/design-bootstrap-image-slots/test/`
- `node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`
- `bun .claude/hooks/scripts/scan-skill-shape.ts`
- `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`

## 8. Done-when, evidence, report

All ACs met; commands green with pasted output; DC1 evidence per file; kept-assert list per file. Commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
