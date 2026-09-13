# Plan: humanizer-exemptions

Debate off; synthesized directly from brief and design. Owned surface: humanizer-validator library, render-ready constants and core.

## Decisions

- D1: `Paragraph.kind` becomes `'table' | 'blockquote'`. In `paragraph-splitter.ts`, `flush()` tags a pending paragraph as `blockquote` when every pending line's trimmed text starts with `>` (F13's rule verbatim). The `>` marker is stripped from carried text; sentences split normally. Mixed quote/prose paragraphs stay prose.
- D2: `RuleAdapter` gains `exempts?: ParagraphKind[]`. Every rule YAML declares it: `paragraph-structure` gets `[table, blockquote]`; all nine humanizer rules get `[blockquote]`. Rationale: A24 — contract-forced verbatim content (review quotes) is exempt by construction from every deterministic rule; tables remain scanned by humanizer rules, preserving current behavior.
- D3: `runRules` filters each rule's paragraph set by `rule.exempts` before dispatch, composing with the existing skip-marker filter. The hardcoded `kind === 'table'` skip inside `runParagraphStructure` is removed — the exemption is now declared data. Density denominators use the rule's evaluated set.
- D4: `render-ready-core.ts` derives standard-page slugs by parsing the classification-rules table in `arch-create-ia/SKILL.md` (the single source, ~L294-305). When a page's first route segment is a standard slug, `taxonomyParticleViolations` is skipped entirely: on a one-segment standard page the first segment is the page itself, never a taxonomy. The classification table yields slugs, not titles, so the exemption is slug-scoped — this is what makes `Terms of Service` on `/terms/` pass with no data row while `Conditions We Treat` on `/conditions/` still fails.
- D5: `conventional_titles` is removed from `render-ready-prohibitions.json` and from the `RenderReadyProhibitions` interface; `authoring_label_prefixes` stays data-driven. `write-content/kit/contracts.md:233` is updated to describe the derived exemption — leaving the pair-keyed JSON claim live would contradict the code (lesson: sibling-doc-claim-scope).
- D6: Fixtures. New validator edge fixture `edge/blockquote/` (a long multi-sentence blockquote that would trip `paragraph-structure` as prose; expect pass). New content-quality fixture `render-ready-conventional-title-terms` (`route: /terms/`, H1 `Terms of Service`; expect pass). One `expectRun` line added to `run-fixtures.ts`. No existing fixture changes.

## Standard-slug parse (D4 detail)

Read `arch-create-ia/SKILL.md`, take table rows under `**Classification rules:**`, skip the header and separator. Per row: skip when the pageType cell contains `Named template` (drops "Dynamic route pages"). Slugs come from a parenthesized comma-list matching `^[a-z0-9-]+(\s*,\s*[a-z0-9-]+)+$` (yields `privacy, terms`; rejects "such as …" and "unless generic form-only → SECONDARY"). Otherwise strip a trailing `page`/`pages`/`Homepage` word from the condition and slugify (yields `about`, `pricing`, `404`, `contact`, `home`). "When uncertain" yields nothing. Result today: `{home, about, pricing, 404, privacy, terms, contact}`.

## Read-first

- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/paragraph-structure.yaml` and one humanizer YAML for shape
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/_shared/constants/render-ready-prohibitions.json`
- `.claude/skills/arch-create-ia/SKILL.md` (classification table, ~L294-305)
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (`expectRun`, fixture layout)
- `.claude/skills/write-content/kit/contracts.md` §Render-Ready Field Contract (L227-233)
- Fixture references: `humanizer-validator/kit/fixtures/edge/fenced-code/`, `test-content-quality/test/fixtures/render-ready-conventional-title-pass/`

## Interfaces

- `types.ts`: `export type ParagraphKind = 'table' | 'blockquote'`; `Paragraph.kind?: ParagraphKind`; `RuleAdapter.exempts?: ParagraphKind[]`.
- `render-ready-core.ts`: internal `standardPageSlugs(): Set<string>`; `taxonomyParticleViolations` loses the `conventionalTitles` parameter; `RenderReadyProhibitions` loses `conventional_titles`.

## Ordered checklist

| # | File | Change | Criterion |
|---|------|--------|-----------|
| 1 | `humanizer-validator/scripts/lib/types.ts` | `ParagraphKind` union; `kind` and `exempts` fields | 1 |
| 2 | `humanizer-validator/scripts/lib/paragraph-splitter.ts` | tag all-`>` pending paragraphs as `blockquote`, strip marker | 1 |
| 3 | `humanizer-validator/kit/rules/*.yaml` (10 files) | add `exempts` per D2 | 1 |
| 4 | `humanizer-validator/scripts/lib/rule-runner.ts` | per-rule exempts filter; remove hardcoded table skip | 1 |
| 5 | `test-content-quality/scripts/render-ready-core.ts` | parse classification table; skip taxonomy check on standard slugs; drop `conventional_titles` plumbing | 2 |
| 6 | `_shared/constants/render-ready-prohibitions.json` | remove `conventional_titles` | 2 |
| 7 | `write-content/kit/contracts.md` | update L233 exemption wording to the derived rule | 2 |
| 8 | `humanizer-validator/kit/fixtures/edge/blockquote/` | new fixture: `sample.md` + `expected.json` (exit 0, pass, no rules) | 3 |
| 9 | `test-content-quality/test/fixtures/render-ready-conventional-title-terms/` + `run-fixtures.ts` | new fixture `content/core-pages/terms.md`; add `expectRun('render-ready-conventional-title-terms', 'pass', [])` | 3 |

## Acceptance criteria

1. A blockquote paragraph produces `kind: 'blockquote'` and is skipped by every rule declaring the exemption; a prose paragraph is unchanged.
2. `/terms/` page with H1 `Terms of Service` passes `taxonomy-particle-leak` with no `conventional_titles` data; `/privacy/` with `Privacy Policy` still passes; `/conditions/` and `/services/privacy/` still fail.
3. `bun run validators:verify-fixtures` passes (includes the new blockquote fixture).
4. `bun run validators:rule-consistency` passes (exempts is not a consistency-checked field; adapters still parse).
5. `bun run test:content-quality` passes (includes the new terms fixture and all existing render-ready fixtures).
6. Blocking checks: `bun run hooks:parity && bun run contracts:verify` pass.

## Open limitation

The exemption is slug-scoped, not title-scoped: any heading on a standard page is exempt from `taxonomy-particle-leak`, so a genuinely leaky heading on `/privacy/` would not be caught. The IA classification table names slugs, not titles, and its own templates disagree on the terms title (`Terms` vs `Terms of Service`) — slug scope absorbs that drift, which is the point of the derivation.
