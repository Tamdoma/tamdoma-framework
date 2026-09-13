# Brief: render-census-and-meta

## What
Make render-coverage check every route, add the shared section-content kit reader, and script the meta plan self-check.

## Why
Intake F39 A100-A102: 433 paragraphs were dropped because render-coverage sampled one page per template and the meta plan check was prose.

## Done-criteria
1. `.claude/skills/dev-build-astro/kit/section-content.ts` exists as the single reader for a page's section content blocks, and the page templates in the kit use it instead of ad hoc access.
2. `.claude/skills/test-verify/subroutines/verify/render-coverage.md` runs the paragraph census over every route in the build, not a sample; the report lists per-route missing paragraph counts.
3. The meta plan summary in `test-audit-technical-seo/subroutines/planning/` is produced by a script that reuses `extract-meta-slice.js`, and `meta-content-coverage.md` consumes that output rather than re-deriving it in prose.
4. A fixture build with one dropped paragraph on a non-first route fails the census; the same build passes after the paragraph is restored.
