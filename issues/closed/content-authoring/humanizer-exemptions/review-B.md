# Review B: humanizer-exemptions

Base: `20816b5b3` (AKROGON_BASE). Reviewed head: `b9e31a42` on branch `humanizer-exemptions`. Debate off; no positions/rebuttals expected.

## Verified

- Criterion 1: `types.ts` adds `ParagraphKind = 'table' | 'blockquote'`, `Paragraph.kind?: ParagraphKind`, `RuleAdapter.exempts?: ParagraphKind[]`. `paragraph-splitter.ts` `flush()` tags all-`>` paragraphs `blockquote` and strips the marker; mixed quote/prose stays prose. `rule-runner.ts` filters per rule by `rule.exempts` composed with `!paragraph.skip`; the hardcoded `kind === 'table'` return is deleted. `paragraph-structure.yaml` declares `[table, blockquote]`; the nine humanizer YAMLs declare `[blockquote]`.
- Criterion 2: `render-ready-core.ts` `standardPageSlugs()` parses the `**Classification rules:**` table in `arch-create-ia/SKILL.md` and `taxonomyParticleViolations` returns `[]` on a standard first segment. `conventional_titles` removed from the JSON and interface; `contracts.md` reworded to the slug-scoped rule.
- Criterion 3: `edge/blockquote` fixture (52-word, 4-sentence quote) passes; `render-ready-conventional-title-terms` (`/terms/` + `Terms of Service`) passes with no data row; `nonlisted` (`/conditions/`) and `wrong-route` (`/services/privacy/`) still fail.
- Checks run by B: `validators:verify-fixtures` 33 PASS, `validators:rule-consistency` PASS, `test:content-quality` 62 PASS / 0 FAIL, `hooks:parity` 36 PASS, `contracts:verify` ok.
- Branch hygiene: `git diff origin/main...HEAD -- issues` is empty; worktree clean.
- AREA.md check: no `AREA.md` in the diff; `.claude/skills/AREA.md` named paths verified present (no edits needed).

## Findings

- Nit: `standardPageSlugs()` silently returns an empty set when the `**Classification rules:**` marker is absent, which would quietly drop all conventional-title exemptions. The existing fixtures catch this (privacy/terms would fail), so it is loud in test but silent in production. Not blocking.
- Nit: `standardPageSlugs()` re-reads and re-parses `SKILL.md` per markdown file. Consistent with `readRenderReadyProhibitions()`'s per-file read; fine at fixture scale.
- Nit: `exempts` is declared but not consistency-checked by `verify-rule-consistency.ts` (contract frontmatter has no matching field). Acceptable per plan; a future drift check could compare it.

## Verdict

ready — all done-criteria met, blocking checks green, no defects found.
