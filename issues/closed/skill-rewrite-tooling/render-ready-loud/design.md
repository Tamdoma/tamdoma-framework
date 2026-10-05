# Design: render-ready-loud

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 2a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 2a: two code leaves, each with a failing test first, land before the skills they read are rewritten: `render-ready-core.ts:56-77` fails loudly on a missing marker, a malformed table or lost expected slugs, and the lane-verb skip at `scan-skill-shape.ts:594-595` fails loudly. Their consumed text stays protected after the fix. Existing silent failures in frontmatter readers (`skill-registry.ts`, `subroutine-registry.ts`, `context-build.ts`, `check-batch-reads.ts`) become separate seeds, outside this chart.

### K3 final-shape check, render-ready (forks/protected-text.md, both peers agree)
- render-ready fix (2a): fails on a missing marker, a missing table, or a row it can neither parse nor skip by a named rule. The expected slug set is pinned in the leaf's test from today's corrected output, not computed by the same parser (B,C).
- Snapshot (3a) needs a code leaf first: narrow exports or root arguments for private readers (`render-ready-core.ts:24,56`, `hooks/infrastructure/pack-registry.ts:311`), a lane call list from the scanner, and a base checkout with working dependencies. It runs exactly the functions named by register rows (B,C).

Excluded: protected text 4a (this is a reader fix under 2a, not a test-effectiveness repair). The four frontmatter readers named in 2a are separate seeds. The lane fix is leaf `lane-orphan-check`.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a bug fix in framework code. Each fixed behavior gets a test that fails before the fix and passes after it. No mutation score.
- Tests go under `.claude/hooks/tests/` so the blocking `hooks:selftest` check runs them. A later rewrite leaf cannot change tests, so the guard must be in a check every merge runs.
- No vanity tests. Each negative case proves a done-criterion or names the rewrite mistake it catches.
- No model call, no outside call, no auth, no secrets. Chain and live-run rules do not apply.
- Criterion 2 pins the set by hand as a literal list in the test. A second copy of the rule (the parser and the pinned list) is intended: the list is the independent expected result. A later K4 fix commit that changes the table updates the pin in the same commit.
- Proof (B): the new test under `.claude/hooks/tests/` for criteria 1-3, and `bun run test:content-quality` before and after for criterion 4, recorded in the implementation report.

## Leaf architecture

Owned: `.claude/skills/test-content-quality/scripts/render-ready-core.ts` (reader at :56-77, path constant at :24, call at :39) and one new test file under `.claude/hooks/tests/`.

Interface: `export function standardPageSlugs(iaSkillPath: string = <today's path>): Set<string>`. Name may change. It must take the path and throw a named error class (for example `RenderReadyTableError`) with the path and the failing condition in the message.

Named skip rules: the two header rows after the table start (`tableRows.splice(0, 2)`), rows whose page type contains `Named template`, and the row whose condition cell is exactly `When uncertain` (`SKILL.md:312`). The third rule is an exact match on that cell, so a reworded real row cannot hide behind it (C). Any other row that yields no slug is an error.

Not owned: `arch-create-ia/SKILL.md` text (no edit), the content-quality runner, any other reader.
