# Review A: template-faq-headings

Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`
Reviewed head: `a9172643cee8dfc8eb57fdd7bce47abe6d9bc2fe`
Debate: off (`debate: "no"`); missing position/rebuttal artifacts expected.

## Diff inspected

- `extract-template-family.ts`: `case 'faq'` sets `entry.heading = sectionHeading` before `items`; `splitTitleDescription` matches a leading `**X** rest` before the `**`-strip + `:`/`—` split. 8 added lines, no signatures changed.
- `section-shape-contract.ts` + `.md`: faq `extractor_projection` line now names the heading projection (`.md` is the hand-maintained mirror; no test parses it — verified by grep).
- Tests: new `synthetic-faq-lead-ins` fixture (faq + three list-item forms, post-fix golden), new `extract-template-family-spine.test.ts` with recorded `extract-script/` goldens. `pass-three-families/electrical.json` golden gained `faq.heading` — change carries `Test-Change:` trailer citing criterion 1; verified the only delta is the added field.
- No AREA.md files touched; `git status` clean.

## Judged against plan/criteria

- D1–D3 implemented verbatim; D4 (keep lead-in period) holds — `item.title` renders verbatim in components, criterion 2's `**Lead-in.**` example keeps the punctuation.
- Criterion 5: spine test exercises the real script over recorded writer copy + stage-2 composition and feeds output to `verify-composition-coverage.js` — the correct downstream check for this producer (D5). `check-extracted-entries.js` is the dev-extract-batch agent-path certifier; stage-6 recordings untouched as required.
- Design exclusions respected: no render-coverage or component changes; no registry copy.
- Report matches runs: both criterion commands green on this head, `akrogon verify` green (`reuse receipt 525e38ab`).

## Edges examined (no Fix)

- `**Note:** body` → `title: "Note:"` keeps a trailing colon. Consistent with D4's verbatim-title rule; a colon-form lead-in is unrecorded writer input with no realistic source today — Nit at most, not raised.
- faq section with no H2 → `heading: ""`. Identical to `section-intro`'s existing behavior (`entry.heading = sectionHeading` unconditionally); `required_fields` is `[]` so no gate expects a value, and the writer pattern supplies an H2 in every recorded and fixture input.
- `**A.**` alone (no body) falls to the fallback: `title: "A."` — reasonable; empty body is not a `**X** rest` case.

## Docs

Changed behavior is described only by the two contract lines, both updated. `kit/contracts.md` already documents FAQ output as `{ heading, items }` — now true. No other doc claims the colon-only split.

## Verdict evidence

- `check synthetic-fixture: 0` — `implementation/check-synthetic-fixture-1792269665134-4029467.log` (all 24 fixtures).
- `check spine-golden: 0` — `implementation/check-spine-golden-1792269666720-4032982.log`.
- `verify leaf a9172643c: green` — `implementation/check-cheap-1792269722020-4046834.log`.

## Verdict: ready

No Fixes, no Nits raised.
