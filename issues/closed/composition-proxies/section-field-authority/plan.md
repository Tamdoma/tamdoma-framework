# Plan: section-field-authority

## Sources of truth

- Brief: `issues/open/composition-proxies/section-field-authority/brief.md` — 3 done-criteria.
- Design: same folder `design.md` — locked lines 4a (shown props = one authority + outside-source form checked to exist), V2 P7 (remove alias-shadow + hero H1 eyebrow duplication, keep `N1_SOURCE_DUPLICATE_BODY`), S2 blocked-by S1 for the outside-source reader.
- Consumed output (extraction-coverage-evidence, merged at `0e6856c`): `binding.outside`, an optional object map `{ "<prop>": "<producer-name>" }` on the composition section's `binding`. Shape validation (non-object, array, non-string/blank value → `binding-invalid`) lives in `design-create-compositions/scripts/lib/candidate-binding.js:605-615`; the `blank-shown` exemption at :852-856, :901. `check-extracted-entries.js:330` copies `outside` onto synthesized bindings. Contract text: `design-create-compositions/kit/contracts.md:260`, `subroutines/build/page-composition.md:153`, `subroutines/finalize/composition-validator.md:362`.

## Read-first paths

1. `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `shownFieldErrors`, `requiredSectionFieldErrors`, `propsOnlyFieldErrors`, `validateSectionContentPurity`, `loadSectionShapeContract`.
2. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — entry-shape lane (`validate{Required,PropsOnly}SectionFields`, `validateSectionContentPurity` calls at :680-700 and :950-975), `componentSourceFor` (:351-361), anti-shadow block (:1220-1235), header doc.
3. `.claude/skills/_shared/libraries/binding-resolution/index.js` — `resolvePropValues`, `valueBlank`, `propBinding`, `bindingPropsOf` (empty array is blank; literals pass verbatim).
4. `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:605-615,840-905` — the upstream `outside` reader this leaf consumes; mirror its validity rule exactly (all-or-nothing map of prop → non-blank string).
5. `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` + `test/section-required-fields/` — fixture runner and the suite the new criteria extend.
6. `.claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` + `test/section-content-purity/` — hero-eyebrow fixtures to delete; disclaimer fixtures stay.
7. `.claude/skills/dev-build-astro/test/n1-content-source-fixtures/fail-n1-duplicate-body-strict/` — existing proof of the kept N1 check.
8. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:588-600,730-740` — `SECTION_FIELD_EMPTY` halt sites sharing the same functions.
9. `.claude/skills/_shared/schemas/section-shape-contract.ts` + `.md` — `required_fields` stays in the schema; only its gate read becomes conditional.
10. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:197,214` — Step 3c text to rewrite.
11. `.claude/docs/validation.md:54-56`, `.claude/skills/dev-build-astro/verification-gates.json` gate entry, `.claude/skills/dev-build-astro/kit/contracts.md:357`, `.claude/skills/write-content/kit/contracts.md:274`.
12. `learnings/LESSONS.md` read; no line changes this mechanism.

## Decisions

- **D1 — `binding.shown` is the naming authority only when the section carries a `binding` object.** `requiredSectionFieldErrors` gains an early return: `section.binding` present as a non-null, non-array object → return `shownFieldErrors(section, entry)` alone (role-keyed `required_fields` skipped). Absent or malformed shape → today's role-keyed `required_fields` plus `shownFieldErrors` (unbound `shown` is empty, so behavior is unchanged). This is the locked "dropped where a binding exists" wording: unbound sections keep the literal contract check. Rejected: dropping role-keyed checks unconditionally (brief names no authority for unbound sections; `fail-custom-hero-empty` family stays green).
- **D2 — `binding.outside` read mirrors candidate-binding exactly.** New export `outsidePropsOf(binding)` returns `Set<string>` of declared props when `binding.outside` is a non-null, non-array object whose every value is a non-blank string, else the empty set. `shownFieldErrors` skips `outside.has(field)` before the hasOwnProperty/`valueBlank` test. Malformed maps exempt nothing — no dedicated finding here because `binding-invalid` already owns that class upstream (composition-validator.md:362) and an empty covered prop still fails `SECTION_FIELD_EMPTY` (fail-closed).
- **D3 — bound props-only sections check `shown` only; unbound props-only keep the stats contract.** `propsOnlyFieldErrors` early-returns `requiredSectionFieldErrors` when a binding object is present (the `stats[].value`/`stats[].label` item walk is a name pin, dropped under 4a). Unbound sections keep `required_fields` + per-item `stats[N].{value,label}` checks verbatim — `verify-composition-rules-fixtures.js`'s `props-only-item-field-negative` and the extractor's `fail-props-only-missing-{label,value}` fixtures stay green. The `'stats' → 'stats (count=0)'` label rename moves inside the unbound branch (scoped to `role !== 'shown'`, preserving today's shown-prop messages).
- **D4 — `HERO_H1_EYEBROW_DUPLICATION` and the alias-shadow check are deleted outright (V2 P7).** `validateSectionContentPurity` keeps only the disclaimer/narrative walk. Deleted with it: `H1_LABEL_FIELDS`, `H1_SEPARATOR_PATTERN`, `legacyHeadingCandidates`, `renderedHeadingCandidates`, `heroLabelValues`, `hasLabelPrefixWithRemainder`, `normalizeComparisonText` (sole consumer), the `hero` role block, the `componentSource` param at both call sites, `componentSourceFor` (:351-361), `componentRoot` arg, `componentFileFor` import, and the `hero-render-scan` import in section-contract. `lib/composition/alias-shadow.js` is deleted with its import, the `:1220-1235` block and header items 8/11's alias sentence. `N1_SOURCE_DUPLICATE_BODY` code untouched (`n1-source.js`, `checkN1DuplicateBodies`).
- **D5 — new criterion fixtures extend `test/section-required-fields/`** with a new `pageFiles` fixture input (map of project-relative path → verbatim content) in `verify-section-required-fields-fixtures.js` so the alias-`||` case materializes a real `.astro` page. The hero-eyebrow pass case lands here too (moved out of the purity suite, which loses its whole H1 family). Runner stays a plain node script; no new machinery.
- **D6 — deleted tests judged as one batch (standing-design).** Nine purity fixtures die with the removed check (each was a proxy for the deleted rule; no kept check loses coverage — disclaimer fixtures remain, `N1` fixtures remain). Kept-check proofs already exist: `fail-n1-duplicate-body-strict` (deliberate break, criterion 3), `fail-custom-shown-unbound` / `fail-custom-hero-eyebrow-empty` / `fail-custom-hero-subheadline-empty` (bound missing shown prop, criterion 1 fail arm).
- **D7 — doc edits are part of U2**, one line each: `verification-gates.json` gate `composition-coverage` description (drop the H1-label clause); `validation.md:54` (required-fields authority reword), `:56` (drop the eyebrow clause, purity stays); `dev-build-astro/kit/contracts.md:357` (bound → `binding.shown` + `binding.outside`; unbound → `required_fields`; bound props-only → `shown`); `write-content/kit/contracts.md:274` (drop the `HERO_H1_EYEBROW_DUPLICATION` gate sentence; H1-hygiene style rule stays verbatim); `content-extraction.md:214` (3c reword: bound sections check `binding.shown` with `outside` exemptions, unbound sections keep `required_fields`; malformed `outside` exempts nothing); `content-extraction.md:197` (props-only sentence: bound → `shown`; unbound → stats contract); `section-shape-contract.md:59-61` (gate applies `required_fields` on unbound sections only). `_shared/schemas/section-shape-contract.ts` unchanged (D8).
- **D8 — Open for the plan (design): `generate-emdash-block-map.ts` unaffected.** It imports `SECTION_SHAPE_VOCABULARY`/`required_fields` from the schema for block-map generation, a different read than the coverage gate's `loadSectionShapeContract`; the schema itself is not edited (the gate only conditions its read).

## Interfaces

- `section-contract.js` exports (unchanged names): `requiredSectionFieldErrors`, `propsOnlyFieldErrors`, `validateRequiredSectionFields`, `validatePropsOnlySectionFields`, `validateSectionContentPurity` (loses `componentSource` param), `declaredSectionRoles`, `recordMessage`, `DISCLAIMER_PHRASES`, `NARRATIVE_FIELD_PATHS_BY_ROLE`, `FIELD_ROLES_BY_ROLE`. New export: `outsidePropsOf`.
- Consumed: `binding.outside` per `design-create-compositions/kit/contracts.md:260`; `binding.shown[]`, `binding.props` per existing contract.
- `extract-template-family.ts` needs no signature changes — it calls `requiredSectionFieldErrors`/`propsOnlyFieldErrors` and inherits the bound/unbound split.
- Fixture runner new input: `fixture.pageFiles` (`{ "<project-relative path>": "<verbatim content>" }`), optional.

## Condition tracing (per done-criterion)

- **C1 conditions**: (a) shown props resolve non-blank → `outsidePropsOf` + `valueBlank` unchanged; `entryInventory`/`propTargetedProps` untouched so heading-only refs keep working (`heading-only-extraction.test.ts` cases). (b) missing shown prop fails → `fail-custom-shown-unbound` (existing) + new `fail-custom-shown-props-authority-missing` pins it on the bound path where role required_fields also differ. (c) `outside` validity gating → new `fail-custom-outside-malformed-empty` (map with blank/number values exempts nothing); a valid map must not exempt undeclared props → `fail-custom-outside-undeclared-empty` (empty `items` without the key fails). (d) unbound sections still fail role-required → `fail-custom-hero-empty`, `fail-template-conditional-present-empty` existing. (e) props-only unbound still fails item fields → `fail-props-only-*` extractor fixtures + `props-only-item-field-negative` existing.
- **C2 conditions**: `outside` empty-list pass → `pass-custom-outside-empty-list` (literal `[]` bound prop, declared, passes) and `pass-custom-outside-ref-empty` (ref-bound prop resolving blank, declared, passes). Undeclared twin fails → `fail-custom-outside-undeclared-empty`.
- **C3 conditions**: alias `||` page passes → `pass-custom-alias-fallback` (real `src/pages` file carrying `data.heading || data.headline` — both non-META keys so today's check would fire); eyebrow-prefixed H1 passes → `pass-custom-hero-eyebrow-prefix` (unbound hero, `heading` = eyebrow + separator + remainder; also pins D1 since `required_fields` heading is satisfied); N1 duplicates still fail → existing `fail-n1-duplicate-body-strict` named as proof.

## Done-criterion proofs

| Criterion | Boundary / before→after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | `verify-composition-coverage` on a materialized custom project; bound section whose entry satisfies `shown` but lacks the role-required name — before: `SECTION_FIELD_EMPTY:...:hero:heading`; after: pass | props-named fields forced back into shape-schema names (#658) | `bun run test:section-required-fields` (`pass-custom-shown-props-authority`); fail arm: `fail-custom-shown-unbound` + `fail-custom-shown-props-authority-missing` | seconds | any edit to `section-contract.js`/`verify-composition-coverage.js` |
| 2 | same boundary; `child-listing` bound section, `items` literal `[]` or ref-resolving-blank | outside-fed data forced into writer-file completeness (#659); also undeclared/malformed-`outside` bypasses | `bun run test:section-required-fields` (`pass-custom-outside-empty-list`, `pass-custom-outside-ref-empty`, `fail-custom-outside-undeclared-empty`, `fail-custom-outside-malformed-empty`) | seconds | any edit to `outsidePropsOf`/`shownFieldErrors` |
| 3 | same boundary + `.astro` page scan; alias fallback page and prefix H1 — before: violations; after: pass; kept check: identical bodies still `N1_SOURCE_DUPLICATE_BODY` | removed checks still blocking (regression); kept check deleted by accident | `bun run test:section-required-fields` (`pass-custom-alias-fallback`, `pass-custom-hero-eyebrow-prefix`); `bun run test:n1-content-source` (`fail-n1-duplicate-body-strict`) | seconds | any edit to `verify-composition-coverage.js` lanes |
| — support | `validateSectionContentPurity` survivors | disclaimer check regressions | `bun run test:section-content-purity` | seconds | purity edits |
| — support | extractor halt sites | bound/unbound split reaching `SECTION_FIELD_EMPTY` halts | `bun run test:extract-template-family` (`fail-field-empty`, `fail-props-only-*`, `pass-props-only` stay green) | seconds | `section-contract.js` edits |
| — support | composition-rules fixture runner | bound props-only shown-only; unbound stats contract | `bun run test:composition-rules` (`props-only-item-field-negative`, `shown-unbound-negative` stay green) | seconds | `propsOnlyFieldErrors` edits |
| — support | heading-only extraction chain | `entryInventory`/`shownFieldErrors` ref resolution | `bun test ./.claude/hooks/tests/heading-only-extraction.test.ts` | seconds | `shownFieldErrors` edits |

Configured `checks.cheap` runs at merge via `akrogon verify --attempt <id>` (per `merge_checks`); this leaf adds no whole-suite requirement beyond what the brief names.

## Checklist / waves

Test commit first (planned red shown below), then product units. All files are touched by exactly one unit; no shared live fixture, account, or site exists.

- **U1 — `section-contract.js` + `extract-template-family.ts`** (wave 1). D1 early-return in `requiredSectionFieldErrors`; D2 `outsidePropsOf` + `shownFieldErrors` exemption; D3 `propsOnlyFieldErrors` bound/unbound split and scoped `stats (count=0)` label; D4 purity hero block, `componentSource` param, `hero-render-scan`/`loadSectionShapeContract`-adjacent dead code removal; header/export updates. `extract-template-family.ts` inherits behavior (no edits expected beyond any call-site comment the diff requires).
- **U2 — gate + docs + alias-shadow removal** (wave 1). `verify-composition-coverage.js` (anti-shadow block, `componentSourceFor`/`componentFileFor`/`componentRoot`, call-site param, header); delete `lib/composition/alias-shadow.js`; `verification-gates.json`; `validation.md`; `dev-build-astro/kit/contracts.md`; `write-content/kit/contracts.md`; `content-extraction.md`; `section-shape-contract.md`.
- **U3 — fixture updates + purity-runner trim** (wave 1). Delete the nine hero-eyebrow fixtures; move the prefix case into `section-required-fields` as `pass-custom-hero-eyebrow-prefix`; remove `verify-section-content-purity-fixtures.js` component-materialization path (only eyebrow fixtures consumed it; surviving fixtures carry no top-level `component`).

U1/U2/U3 share no owned path, no test resource and no prerequisite — wave 1 holds all three (≤3).

### Deleted-test batch (D6)

`fail-custom-hero-eyebrow-prefix` (replaced by `pass-custom-hero-eyebrow-prefix` — same scenario asserts the removed check is gone), `fail-custom-hero-eyebrow-carrier-impure`, `fail-custom-hero-custom-title-impure`, `fail-template-hero-eyebrow-prefix`, `pass-custom-hero-eyebrow-carries-h1`, `pass-custom-hero-eyebrow-h1-pure-display`, `pass-custom-hero-unshown-heading-skipped`, `pass-custom-hero-bare-with-label`, `pass-custom-hero-exact-equality`, `pass-custom-hero-category-label` — all were proxies for the deleted eyebrow rule; no kept check loses coverage (`fail-n1-duplicate-body-strict`, disclaimer fixtures, `fail-custom-shown-*` family remain).

## Test-first commit (run via `akrogon run-check`)

New fixtures (all in `test/section-required-fields/`): `pass-custom-shown-props-authority`, `fail-custom-shown-props-authority-missing`, `pass-custom-outside-empty-list`, `pass-custom-outside-ref-empty`, `fail-custom-outside-undeclared-empty`, `fail-custom-outside-malformed-empty`, `pass-custom-alias-fallback` (+`pageFiles` runner input), `pass-custom-hero-eyebrow-prefix` (moved). Commit on the leaf branch before product code; `Test-Change` trailer where an existing file gains cases (`verify-section-required-fields-fixtures.js` runner edit + any fixture.json edits to surviving files).

Recorded red run (`check plan-red-section-required-fields: 1 implementation/check-plan-red-section-required-fields-1794939745189-3487663.log`, base `0e6856c`, after `bun install --frozen-lockfile --backend=copyfile`):

- `pass-custom-shown-props-authority` — red: `SECTION_FIELD_EMPTY:homepage/hero:hero:heading` (bound section whose shown props resolve but whose role-required name is absent — the #658 mechanism).
- `pass-custom-outside-empty-list`, `pass-custom-outside-ref-empty` — red: `SECTION_FIELD_EMPTY:homepage/catalog:child-listing:items` and `SECTION_FIELD_EMPTY:homepage/catalog:shown:items` (the #659 mechanism; after the fix the bound arm drops the role-required line and `outside` exempts `shown:items`).
- `pass-custom-alias-fallback` — red: `Alias-chain shadow: src/pages/index.astro:4: Alias-chain shadow pattern "headline || heading" — both keys are render-eligible but only first renders when truthy`.
- `pass-custom-hero-eyebrow-prefix` — red: `HERO_H1_EYEBROW_DUPLICATION:homepage/hero:heading — H1 duplicates the "eyebrow" label as a prefix`.
- `fail-custom-shown-props-authority-missing`, `fail-custom-outside-undeclared-empty`, `fail-custom-outside-malformed-empty` — pass at base (kept-behavior guards: `shown:title`, `shown:items` ×2 all already fail today; the malformed-map case proves only that a non-exempting reader is required).
- All 25 pre-existing fixtures pass at base, including `fail-custom-hero-empty`, `fail-custom-shown-unbound`, `fail-custom-stats-empty`, `fail-template-conditional-present-empty` (kept unbound and bound-miss arms).
- `node .claude/skills/dev-build-astro/scripts/verify-section-content-purity-fixtures.js` — green at base before deletions (fixtures deleted after product code in the same leaf diff as U3).

## Notes

- Design/brief alignment: brief criterion 2's "declaration" is `binding.outside` from the merged blocked-by leaf (D2 consumes exactly the S1 output; no re-validation of its shape — `binding-invalid` owns malformed declarations upstream).
- Model-facing inputs this leaf changes: none — all edits are mechanical gate code, fixture files and doc text; no paid call, no recording replayed (`content-extraction.md` is worker-facing doc text; named here for the report's recorded-output line, never re-recorded).
- Credentials: none — `env_names` empty, no `Missing:` lines in `akrogon status`.
- Limitation kept: bound props-only sections no longer verify stats item `value`/`label` names (that was a name pin, dropped under 4a); the writer's own component contract owns item shape.
