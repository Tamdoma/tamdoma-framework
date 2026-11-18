# Sub-brief U1 — section-contract shown-props authority, outside exemption, eyebrow-check removal

## 1. Goal

Plan D1, D2, D3 and the D4 purity half: make `binding.shown` the naming authority for bound sections, consume `binding.outside` for the empty-list exemption, keep the unbound contract, and delete the hero-H1 eyebrow machinery from `section-contract.js`. Leaf `section-field-authority`, repo `framework`.

## 2. Numbered acceptance criteria

1. `requiredSectionFieldErrors(section, entry)` returns `shownFieldErrors(section, entry)` alone when `section.binding` is a non-null, non-array object; otherwise it returns today's role-keyed `required_fields` errors concatenated with `shownFieldErrors`.
2. New export `outsidePropsOf(binding)` returns a `Set` of declared prop names when `binding.outside` is a non-null, non-array object whose every value is a non-blank string; every other shape returns an empty `Set` (malformed maps exempt nothing — `binding-invalid` owns malformed declarations upstream).
3. `shownFieldErrors` skips props in `outsidePropsOf(binding)` before the hasOwnProperty/`valueBlank` test. A shown prop absent from `binding.props` or resolving blank still reports `{ role: 'shown', field }` unless declared outside.
4. `propsOnlyFieldErrors` returns `requiredSectionFieldErrors(section, entry)` when `section.binding` is a non-null, non-array object; otherwise it keeps today's role-keyed `required_fields` + `shownFieldErrors` + per-item `stats[N].{value,label}` checks verbatim, including the `'stats' → 'stats (count=0)'` label rename applied only to `role !== 'shown'` results (move the rename into the unbound branch so a bound `shown:stats` failure keeps `shown:stats`, never `stats (count=0)`).
5. `validateSectionContentPurity` loses the `componentSource` param and the whole hero block: delete `H1_LABEL_FIELDS`, `H1_SEPARATOR_PATTERN`, `legacyHeadingCandidates`, `renderedHeadingCandidates`, `heroLabelValues`, `hasLabelPrefixWithRemainder`, `normalizeComparisonText`, the `roles.includes('hero')` block, and the `hero-render-scan` import (regions/interpolates/stripScanned) which becomes unused. The disclaimer/narrative walk (`SECTION_DISCLAIMER_IN_NARRATIVE`) is unchanged.
6. Error objects stay `{ role, field }`; `SECTION_FIELD_EMPTY` message formats unchanged. `declaredSectionRoles`, `recordMessage`, `DISCLAIMER_PHRASES`, `NARRATIVE_FIELD_PATHS_BY_ROLE`, `FIELD_ROLES_BY_ROLE`, `entryInventory`, `propTargetedProps`, `loadSectionShapeContract` (keep `requiredFieldsByRole` — unbound sections still read it) are unchanged.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — the whole file (this unit owns it).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `resolvePropValues`, `valueBlank`, `propBinding`, `bindingPropsOf` (empty array is blank; literals pass verbatim).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:605-615` — the upstream `outside` reader; mirror its all-or-nothing validity rule.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts:588-600,730-740` — callers of the two functions; no edits needed (they inherit behavior).
- `.claude/skills/dev-build-astro/test/section-required-fields/` — committed fixtures; do not edit.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` only. Sibling workers own `verify-composition-coverage.js` (removes the `componentSource` call-site arg) and fixture dirs — do not touch them. No shared test resource. No prerequisite on other units. Interfaces: `check-extracted-entries.js` imports `FIELD_ROLES_BY_ROLE`/`declaredSectionRoles` (keep); `verify-composition-rules-fixtures.js` imports `propsOnlyFieldErrors` (keep signature `(section, entry)`); `extract-template-family.ts` imports both `*FieldErrors` (keep signatures). `validateSectionContentPurity` drops `componentSource` from its options — the gate call sites are updated by U2.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture or runner — a red or wrong planned test returns a mismatch, never a fix.
- Do not touch `n1-source.js`, `entryInventory`, `propTargetedProps` — they are the ref-resolution machinery criterion 1 depends on.
- Do not add a `BINDING_OUTSIDE_INVALID` finding — the plan explicitly rejects a new code (upstream `binding-invalid` owns malformed declarations; an empty covered prop still fails `SECTION_FIELD_EMPTY`).
- Do not weaken `required_fields` for unbound sections — the literal contract stays where no binding exists.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Add `outsidePropsOf` (mirroring candidate-binding.js:605-615), wire it into `shownFieldErrors` (criteria 2, 3).
2. Rewire `requiredSectionFieldErrors` and `propsOnlyFieldErrors` per criteria 1 and 4, moving the `stats (count=0)` rename into the unbound branch.
3. Delete the hero/H1-label block and helpers and the `componentSource` param/import (criterion 5); update the module header comments that describe the removed check.
4. Update `module.exports` (add `outsidePropsOf`; keep everything else).
5. Run the targeted command (section 7) and confirm expected reds are gone and no new reds appear.

Advisory size: 1 file, under 12 turns.

## 7. Commands

`node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — expected after your change: the four `pass-custom-{shown-props-authority,outside-empty-list,outside-ref-empty,hero-eyebrow-prefix}` and `pass-custom-alias-fallback` still report the alias lane separately (U2 removes it; its fixture may remain red on the alias check alone — that is fine and out of your scope); every `fail-*` fixture stays green; all other `pass-*` stay green. Also run `bun run test:section-content-purity` — hero fixtures may still fail on the now-removed code path gone (U3 deletes them; expect `fail-custom-*-hero-*`/`pass-custom-hero-*` dirs to behave per your change: with the check deleted they all pass, which is why U3 deletes them). `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` must stay fully green. `bun test ./.claude/hooks/tests/heading-only-extraction.test.ts` must pass.

## 8. Done-when, evidence and report

All steps landed; the two fixture suites behave as above; `extract-template-family` and `heading-only-extraction` green; commit `test: section-field-authority` style — product commit only, no test changes. Report via akrogon run-check kept output for each command.

Changed files and reasons: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (sole owned file): added `outsidePropsOf` mirroring candidate-binding's all-or-nothing validity (criterion 2); `shownFieldErrors` skips outside-declared props (criterion 3); `sectionBound` helper rewires `requiredSectionFieldErrors` to shown-only when bound and `propsOnlyFieldErrors` to return it verbatim when bound, with the `stats (count=0)` rename moved to `role !== 'shown'` in the unbound branch (criteria 1, 4); deleted the `componentSource` param, the `roles.includes('hero')` block, all H1-label helpers and the `hero-render-scan` import (criterion 5). Exports: added `outsidePropsOf`, kept all others (criterion 6).

Tests run:
- `node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` — check section-required-fields: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/section-field-authority/implementation/check-section-required-fields-1794940132157-3758321.log — 33/34 fixtures pass; only red is `pass-custom-alias-fallback` on the alias-shadow lane alone (expected per §7, U2 removes that lane). All four new `pass-custom-*` and both new `fail-custom-outside-*` pass.
- `bun run test:section-content-purity` — check section-content-purity: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/section-field-authority/implementation/check-section-content-purity-1794940138894-3760503.log — all disclaimer fixtures and all `pass-custom-hero-*` pass; the 4 `fail-*-hero-eyebrow-*`/`fail-custom-hero-custom-title-impure` fixtures no longer find `HERO_H1_EYEBROW_DUPLICATION` (check deleted; U3 deletes these fixtures).
- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — check extract-template-family: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/section-field-authority/implementation/check-extract-template-family-1794940165320-3767286.log — fully green.
- `bun test ./.claude/hooks/tests/heading-only-extraction.test.ts` — check heading-only-extraction: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/composition-proxies/section-field-authority/implementation/check-heading-only-extraction-1794940168088-3771379.log — 3 pass, 0 fail.

Known limitations: `fail-custom-hero-custom-title-impure` now surfaces `SECTION_FIELD_EMPTY:shown:title`/`:shown:tagline` instead of the deleted code, so it still fails but on a different code (U3 owns cleanup). `verify-composition-coverage.js` still passes a now-ignored `componentSource` option (U2 removes the call-site arg).

Unverified criteria: none — criteria 1-6 all exercised by the fixture suites above.
