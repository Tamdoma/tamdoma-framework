# Brief: render-ready-loud

## What
Make the standard-page slug reader in `.claude/skills/test-content-quality/scripts/render-ready-core.ts:56-77` fail loudly and export it. Today it reads the `**Classification rules:**` table in `.claude/skills/arch-create-ia/SKILL.md` and returns an empty or short set without any error when the marker, the table or a row shape changes. After this leaf it throws a named error in those cases, and its output on today's text is pinned in a test as a literal list.

## Why
The arch-create-ia rewrite (the pilot) can reword that table. Today the reader would then silently stop checking taxonomy particles in client content. The rewrite proof harness (leaf `rewrite-proof-harness`) also needs to call this reader at two commits, so it must be exported with the file path as an argument.

## Done-criteria
1. The reader throws a named error when the marker is missing, when no table follows the marker, or when a table row can neither be parsed nor skipped by a named rule. Each case is shown by a test that fails before the fix and passes after.
2. On today's `arch-create-ia/SKILL.md` (table at `:303-312`) the reader returns exactly `home, about, pricing, 404, privacy, terms, contact`. No correction to today's output is expected. (C)
3. The reader is exported and takes the skill file path (or a root) as an argument. Called with today's path it returns the same seven slugs. `taxonomyParticleViolations` keeps using it with the default path.
4. Content-quality verdicts for client content do not change: every existing render-ready case keeps its pass or fail result. (B)
