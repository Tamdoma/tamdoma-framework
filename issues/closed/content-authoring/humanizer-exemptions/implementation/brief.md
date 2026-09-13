# Implementation brief: humanizer-exemptions

## 1. Goal

Implement plan.md D1-D6: the humanizer validator carries `kind: blockquote` with per-rule declared exemptions, and render-ready derives conventional-title exemptions from the IA standard pages list instead of a hand-listed JSON map.

## 2. Acceptance criteria

1. A paragraph whose lines all start with `>` is emitted as `kind: 'blockquote'`; `rule-runner.ts` skips paragraphs whose kind a rule's YAML `exempts` list names; the hardcoded table skip is gone.
2. `render-ready-core.ts` parses the classification-rules table in `arch-create-ia/SKILL.md` for standard-page slugs and skips `taxonomy-particle-leak` on those pages; `conventional_titles` is removed from `render-ready-prohibitions.json`; `contracts.md:233` describes the derived rule.
3. New fixtures pass: `edge/blockquote` (validator) and `render-ready-conventional-title-terms` (content-quality, `/terms/` + `Terms of Service` H1, no data row). All existing fixtures still pass.

## 3. Read-first

- `issues/open/content-authoring/humanizer-exemptions/plan.md` (decisions D1-D6, slug-parse detail)
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/{types,paragraph-splitter,rule-runner}.ts`
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/arch-create-ia/SKILL.md` L294-305
- `ponytail.md` in this skill folder

## 4. Units

- brief-1: validator library (types, splitter, rule-runner, 10 rule YAMLs) + `edge/blockquote` fixture.
- brief-2: render-ready (core, JSON, contracts.md) + `render-ready-conventional-title-terms` fixture + `run-fixtures.ts` expectRun line.

## 5. Do-not

- Do not change `authoring_label_prefixes` handling or the `$schema` string.
- Do not exempt `conditions` or any non-standard slug; `render-ready-conventional-title-nonlisted` must keep failing.
- Do not add `exempts` to the humanizer-contract rule frontmatter or INDEX consistency checks.
- Do not edit files outside the owned surface (validator library, render-ready constants/core, contracts.md:233, fixtures, run-fixtures.ts).
- Mismatch: return evidence to B instead of changing scope.

## 6. Verification

- Unit 1: `bun run validators:verify-fixtures`
- Unit 2: `bun run test:content-quality`
- B full pass: `bun run validators:verify-fixtures && bun run validators:rule-consistency && bun run test:content-quality && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d`

## 7. Known limitation

Slug-scoped exemption: any heading on a standard page is exempt from `taxonomy-particle-leak`; the IA table names slugs, not titles.
