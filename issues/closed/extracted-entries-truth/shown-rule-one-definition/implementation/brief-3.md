# Sub-brief 3: contract + extractor + docs (unit U3)

Worktree: /home/ivan/.akrogon/worktrees/framework/shown-rule-one-definition-u3
Creation commit: 49cd951cf0f4972a6da09b0a5d0e854354f5b28f

## 1. Goal

`section-contract.js`'s shown-field check applies `blankShownCovered` (plan D3), `extract-template-family.ts` feeds writer evidence into it (plan D4), and Step 3c + kit §G state the one rule (plan D5).

## 2. Acceptance criteria

1. `shownFieldErrors(section, entry, evidence)` gains an optional third arg defaulting to `null`/`undefined` (gate form). Its blank-shown filter additionally drops `field` when `blankShownCovered(field, { props, render, units: inventory, evidence })` holds, where `props`/`render` come from the existing `propTargetedProps(binding, inventory)` and `resolvePropValues` calls (`render` = the `units` map `resolvePropValues` returns — a plain object `prop -> unit[]`; the predicate accepts arrays).
2. `requiredSectionFieldErrors(section, entry, evidence)` and `propsOnlyFieldErrors(section, entry, evidence)` take and forward the same optional arg to `shownFieldErrors`. `validateRequiredSectionFields` and `validatePropsOnlySectionFields` keep their current signatures (no evidence — the coverage gate).
3. `extract-template-family.ts` `checkRequiredFields(section, entry, cid, slug, evidence)` gains `evidence` and passes it to `requiredSectionFieldErrors`. Its `extractPage` caller (writer-authority branch, ~line 772) builds `evidence` from `parsed` for the section's writer sources:
   - `sourceHeadings`: `Map<source, string[]>` — text of lines matching `/^#{1,2}\s+/` in that source's markdown, marker stripped.
   - `bodyTexts`: `Map<source, string[]>` — one entry per source: the source markdown minus blank lines, heading lines (`/^#{1,6}\s/`) and `---` rules, joined with single spaces.
   - `entry`: the entry.
   Sources absent from `parsed` contribute nothing (conditional sections).
4. The props-only branch (`propsOnlyFieldErrors` call site ~line 733) stays un-evidenced.
5. Evidence shape consumed by the predicate: `{ sourceHeadings: Map|null, bodyTexts: Map|null, entry: object }`. With `bodyTexts` a Map the predicate requires `propTexts` (non-`blocks` entry prop scalar leaves + joined top-level values, normalized) to match some bodyText of the prop's ref sources (normalized equality or either-way `includes`, shorter side ≥ 8 chars) AND every `sourceHeadings` text of each ref source to appear in `propTexts`. With `evidence` null the predicate uses render-claim coverage and no heading requirement.
6. Docs: `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3c (~line 213) names the HALT condition as the one rule (blank `shown` prop bound by `ref` fails only when no other prop of that section renders non-heading body text from that source — heading text does not count — and, where the caller holds writer evidence, the source's H1/H2 text is present in an entry prop outside `blocks`; a blank shown heading prop always fails; literal and `outside` props keep the per-prop rule). `.claude/skills/dev-build-astro/kit/contracts.md` §G (~line 355) states the same.
7. Fixture results: `test:section-required-fields` — the five renamed `pass-*-blank-exempt` fixtures pass, `fail-custom-shown-heading-only` fails `SECTION_FIELD_EMPTY` on `shown:body` and `shown:items`, existing `fail-*` stay failing; `test:extract-template-family` — `pass-template-shown-prose-member` and `pass-template-shown-list-member` pass, the three `fail-template-shown-*` halt `SECTION_FIELD_EMPTY`; `heading-only-extraction.test.ts` — all cases pass including the two new describes.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `shownFieldErrors` (~line 274), `requiredSectionFieldErrors` (~line 291), `propsOnlyFieldErrors` (~line 306).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `checkRequiredFields` (~line 590), `extractPage` (~line 634), the writer-authority `checkRequiredFields` call (~line 772), `parsed` construction (~line 638).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `blankShownCovered` (landed by U1).
- The committed fixtures under `.claude/skills/dev-build-astro/test/section-required-fields/` and `extract-template-family-fixtures/` for exact expected strings.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`, `.claude/skills/dev-build-astro/kit/contracts.md`.
- Prerequisite: U1's `blankShownCovered` export on the lane your worktree was created from.
- `blankShownCovered(prop, { props, render, units, evidence }) -> boolean` — `render` accepts Map or plain object; `units` is `{units:[...]}` (pass the `entryInventory` result); `evidence.sourceHeadings/bodyTexts` are `Map<source, string[]>`, `null` selects derive/render forms; `evidence` null = gate form.
- Import in `section-contract.js`: extend the existing `require('../../../../_shared/libraries/binding-resolution/index.js')` destructure with `blankShownCovered`.
- `extract-template-family.ts` imports `sectionContract` typed — add the evidence param to the declared `requiredSectionFieldErrors` type signature there and define a local `Evidence` type matching the predicate's shape (`Map<string, string[]>` fields, `entry`).

## 5. Do-not, reasons and exceptions

- Do not change `validateRequiredSectionFields`/`validatePropsOnlySectionFields` signatures — the coverage gate keeps the gate form; threading evidence there is scope creep.
- Do not add `blocks` to `propTexts` inputs and do not pre-filter heading-equal body lines from `bodyTexts` — heading exclusion lives in the predicate (K2/locked shape).
- Do not edit fixtures or test files — expectations are committed; red-after-correct-code is a mismatch return.
- Do not reword docs beyond stating the rule — one paragraph each.
- Never run `git stash`; WIP commits, then `git reset --soft <creation commit>` before the returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. `section-contract.js`: thread `evidence` through `shownFieldErrors` → `requiredSectionFieldErrors` → `propsOnlyFieldErrors`; add the predicate call in the shown filter (compute `props`/`render` once outside the filter from the existing calls).
3. `extract-template-family.ts`: build `evidence` in the writer-authority section loop and pass to `checkRequiredFields`.
4. Run section-7 commands.
5. Update Step 3c and §G.

Advisory size: 4 files, under 16 turns.

## 7. Commands

`akrogon run-check --name u3-section -- bun run test:section-required-fields`
`akrogon run-check --name u3-extract -- bun run test:extract-template-family`
`akrogon run-check --name u3-heading-only -- bun test --isolate .claude/hooks/tests/heading-only-extraction.test.ts`

## 8. Done-when, evidence and report

All three `check` lines exit 0; docs state the rule. One commit, message `feat(shown-rule-one-definition): shown exemption in section contract and template extractor`; report commit ID, the three `check` lines, files changed, limitations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
