# Brief: humanizer-exemptions

## What
The humanizer validator carries blockquote paragraphs and derives conventional-title exemptions from the IA standard pages.

## Why
Intake A24, A25. `paragraph-splitter.ts:79` knows only tables; `render-ready-prohibitions.json:10-17` hand-lists exempt titles and lacks `terms`.

## Done-criteria
1. `humanizer-validator` splitter and types carry `kind: blockquote`; `rule-runner.ts` skips it where rules declare the exemption.
2. `render-ready-core.ts` derives exempt conventional titles from the standard pages list in `arch-create-ia/SKILL.md:294-305` (single source) rather than the hand list.
3. Fixtures: a blockquote no longer trips paragraph rules; a `terms` page title passes without a data row.
