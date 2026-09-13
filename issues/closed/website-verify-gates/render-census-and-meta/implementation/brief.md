# Implementation brief: render-census-and-meta

## 1. Goal

Ship the leaf per `../plan.md` (D1-D11): a per-route paragraph census for `verify/render-coverage`, the `section-content.ts` kit reader, and a scripted meta plan summary consumed by `verify/meta-content-coverage` and the planning subroutines.

## 2. Acceptance criteria (leaf level)

1. `.claude/skills/dev-build-astro/kit/section-content.ts` exists exporting `sectionParts`, `sectionBody`, `sectionProse`, `itemText`, `firstLink`; `pattern-page-template.astro` and `page-assembly.md` use it; `dev-assemble-batch/SKILL.md` forbids page-local block parsing.
2. `render-coverage.md` runs a census over every built route via a new `_shared/libraries/render-paragraph-coverage/` runner; its JSON report lists per-route `missing_count`.
3. `test-verify/scripts/meta-plan-summary.js` produces the plan summary JSON reusing `extract-meta-slice.js`; `meta-content-coverage.md` consumes it; the three planning `*-meta-tag-generation.md` subroutines produce their summary from the script.
4. `bun run validators:verify-render-coverage-fixtures` proves a fixture build with one dropped paragraph on a non-first route fails and the restored build passes.

## 3. Units

- brief-1: render-paragraph-coverage library + fixtures + render-coverage.md + package.json wiring (criteria 2, 4)
- brief-2: section-content.ts kit reader + template/subroutine/batch-skill updates (criterion 1)
- brief-3: meta-mapping parser + meta-plan-summary.js + meta-content-coverage.md + planning subroutines + test extension (criterion 3)

## 4. Commands

Changed-tests (every worker): `AKROGON_BASE=99ec6e93c53bd63afe1c7c0df2b3668c10e21065 bun run hooks:parity && bun run contracts:verify`

B runs the full suite once after the last unit.
