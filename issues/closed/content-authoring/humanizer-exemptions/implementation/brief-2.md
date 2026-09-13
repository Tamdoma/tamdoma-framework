# Sub-brief 2: render-ready derives exemptions from IA standard pages

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/humanizer-exemptions`

## 1. Goal

Plan decisions D4-D6: `render-ready-core.ts` derives exempt standard-page slugs from the classification-rules table in `arch-create-ia/SKILL.md` (single source), `conventional_titles` leaves the JSON, and the contract wording follows.

## 2. Acceptance criteria

1. `render-ready-core.ts` reads `arch-create-ia/SKILL.md`, parses the `**Classification rules:**` table, and produces the standard-page slug set `{home, about, pricing, 404, privacy, terms, contact}` from today's table.
2. When a page's first route segment is a standard slug, `taxonomyParticleViolations` is skipped entirely (the first segment is the page itself, never a taxonomy). Non-standard routes are unchanged.
3. `render-ready-prohibitions.json` loses `conventional_titles`; `authoring_label_prefixes` and `$schema` unchanged; `RenderReadyProhibitions` interface updated.
4. `write-content/kit/contracts.md` L233 reworded: conventional titles on standard pages are allowed because the IA standard-pages list defines those slugs; the exemption is slug-scoped, not pair-keyed to a JSON list.
5. New fixture `test/fixtures/render-ready-conventional-title-terms/content/core-pages/terms.md` (frontmatter `title: Terms`, `route: /terms/`, H1 `# Terms of Service`, one clean prose line, `<!-- METADATA -->` trailer — copy `render-ready-conventional-title-pass` shape) plus `expectRun('render-ready-conventional-title-terms', 'pass', [])` in `run-fixtures.ts` next to the other conventional-title cases.

## 3. Read-first

- `issues/open/content-authoring/humanizer-exemptions/plan.md` (D4 slug-parse detail — follow it exactly)
- `.claude/skills/test-content-quality/scripts/render-ready-core.ts`
- `.claude/skills/_shared/constants/render-ready-prohibitions.json`
- `.claude/skills/arch-create-ia/SKILL.md` L294-305
- `.claude/skills/test-content-quality/test/fixtures/render-ready-conventional-title-pass/` and `render-ready-conventional-title-nonlisted/`
- `.claude/skills/test-content-quality/test/run-fixtures.ts` (expectRun block ~L690)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- `render-ready-core.ts`: add `standardPageSlugs()` (reads `SKILL.md` via a path resolved like `constantsPath`); call it in `validateRenderReadyFields`; early-return `[]` from the taxonomy check when `parentSlugSegment` is standard; drop `conventionalTitles` parameter and `conventional_titles` from the interface.
- Slug parse rules (from plan D4): rows under `**Classification rules:**`, skip header/separator; skip rows whose pageType cell contains `Named template`; slugs from a parenthesized comma-list matching `^[a-z0-9-]+(\s*,\s*[a-z0-9-]+)+$`; otherwise strip a trailing `page`/`pages`/`Homepage` word and slugify; "When uncertain" yields nothing.
- `render-ready-prohibitions.json`: delete `conventional_titles` block.
- `contracts.md` L233: one-paragraph rewording.
- New fixture + one `expectRun` line.

## 5. Do-not

- Do not keep a `conventional_titles` fallback or merge the JSON list with derived slugs — derivation replaces the hand list.
- Do not exempt `conditions` or any slug not in the table; `render-ready-conventional-title-nonlisted` and `render-ready-conventional-title-wrong-route` must keep failing.
- Do not change `authoringLabelViolations`, `extractRoute`, `titleCaseSlugSegment`, or the `$schema` string.
- Do not touch humanizer-validator files — brief-1 owns them.
- Mismatch: return evidence to B instead of changing scope or interfaces; the exception is a revised brief from B.

## 6. Ordered steps

1. Write the terms fixture + `expectRun` line first (red: it fails today because `terms` has no data row).
2. `render-ready-core.ts` — `standardPageSlugs()` + skip + interface change.
3. `render-ready-prohibitions.json` — remove `conventional_titles`.
4. `contracts.md` — reword L233.
5. Run `bun run test:content-quality` — green.

Size: ~5 files, under 25 turns.

## 7. Commands

`bun run test:content-quality` (from the worktree root).

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
