# Plan: shown-rule-one-definition

#749 items 1 and 7, ported per mechanism from Buffalo Exterminators commits f772a0b07/61909e327, adapted to main's structure (signpost 2a).

## Decisions

- **D1. One exported predicate `blankShownCovered` in `.claude/skills/_shared/libraries/binding-resolution/index.js`.** Signature: `blankShownCovered(prop, { props, render, units, evidence }) -> boolean` — true means the blank `shown` prop stays covered (no finding).
  - `props`: the caller's prop map (what `bindingPropsOf` returns, after the caller's own retargeting if any).
  - `render`: `Map<prop, Set<unitId>>` — which units each prop's rendered entry value claims. For entry-inventory callers it is `resolvePropValues`'s `units` map; for the entry checker it is the value-match claims built in `synthesize`.
  - `units`: the caller's inventory units (writer units for `check-extracted-entries`; entry-inventory units for `section-contract`).
  - `evidence`: `null` for the coverage-gate call, or `{ sourceHeadings: Map<source, string[]>, bodyTexts: Map<source, string[]>, entry: object }` where the caller holds writer evidence (entry checker, template extractor).
  - Rule inside the predicate: (a) prop not ref-bound (`propBinding` ≠ `ref`, or absent from `props`) → `false`; (b) the prop's own ref-claimed units non-empty and all heading-kind → `false` (a blank shown heading never passes); (c) body coverage — evidence `null`: `render` units of every other ref-bound prop intersect the caller's units with `!isHeading` and normalized text not equal to any same-source heading unit text; evidence present: `propTexts` (built from `evidence.entry`: for every top-level key except `blocks`, each non-blank normalized scalar leaf value plus each normalized joined top-level value) intersects `bodyTexts` for the prop's ref sources, where a propText matches a bodyText on normalized equality or either-way `includes` with a minimum length of 8; (d) only with evidence: every `refSource`'s `sourceHeadings` (H1/H2 texts) each appear in `propTexts`; (e) `normText` (new internal export alongside it, or module-local helper): markdown inline strip (`!\[alt](u)`→alt, `[label](u)`→label), emphasis/underline/backtick strip, whitespace collapse, lowercase.
- **D2. `check-extracted-entries.js` exemption filter, ported per mechanism.** In `main()`'s `sectionFindings` loop, after the existing `norm(rawEntry[target])` skip: `finding.rule === 'blank-shown'` is dropped when `blankShownCovered(finding.target, { props: bindingPropsOf(entry.section.binding), render: claimedByProp, units: inventory.units, evidence: { sourceHeadings: null (derived from units internally: `kind==='heading' && level<=2` filtered to refSources), bodyTexts: null (unused — render claims carry body evidence), entry: rawEntry } })` holds. Evidence `entry: rawEntry` for propTexts; render from `synthesize`'s returned `claimedByProp` (new third return field, inverted `matched` map over composed-prop keys only). Literal and `outside` props unchanged: the filter only short-circuits a finding the predicate approves, and the predicate is `false` for non-ref props.
- **D3. `section-contract.js` `shownFieldErrors(section, entry, evidence)` gains the optional evidence arg and calls the predicate.** Default `evidence = null` keeps the coverage-gate call (F1 fix: gate keeps the retargeted entry-inventory form; the F1 wrong-source hole is closed by the extractor's evidence call, per final-check-B). `render` = `resolvePropValues`'s `units` map over `propTargetedProps`; the blank/shown filter gains `&& !blankShownCovered(field, { props: propTargetedProps(binding, inventory).props, render: units, units: inventory.units, evidence })`. `requiredSectionFieldErrors` and `propsOnlyFieldErrors` take and forward the same optional arg; `validateRequiredSectionFields`/`validatePropsOnlySectionFields` keep their current signatures (no evidence — the coverage gate).
- **D4. `extract-template-family.ts` `extractPage` passes writer evidence.** `checkRequiredFields(section, entry, cid, slug, evidence)`: for writer-authority sections, `evidence = { sourceHeadings: mapBySource(lines matching /^#{1,2}\s+/ → text), bodyTexts: mapBySource(non-heading text blocks + whole-source joined text), entry }` built from `parsed` (the full per-source section markdown); the props-only branch keeps `propsOnlyFieldErrors(section, entry)` un-evidenced. `requiredHeadingTexts` for a prop = `sourceHeadings` union over the prop's `refSources` (whole-source scoping; uniform with the checker's derivation). `bodyTexts` per source: the source's markdown minus blank lines, heading lines (`/^#{1,6}\s/`) and `---` rules, joined with spaces (one joined text per source); heading-equal content is excluded by the predicate's heading-text comparison, not pre-filtered; per-item list text matches through the equal-or-includes(≥8) rule.
- **D5. Step 3c and kit G doc updates state the rule and the predicate's outcome.** `subroutines/phases/content-extraction.md` Step 3c names the HALT condition as the predicate failing (not "any blank shown prop"), and `dev-build-astro/kit/contracts.md` §G states the same rule: a blank `shown` prop bound by `ref` to a writer source fails only when no other prop of that section renders non-heading body text from that source (heading text does not count) and, where the caller holds writer evidence, the source's H1/H2 text is present in an entry prop outside `blocks`; a blank shown heading always fails; literal and `outside` props keep the per-prop rule.
- **D6. Semantics change: five section-required-fields fixtures rename to `pass-*`.** `fail-custom-cta-empty`, `fail-custom-hero-eyebrow-empty`, `fail-custom-hero-subheadline-empty`, `fail-custom-shown-missing-fragment`, `fail-custom-shown-props-authority-missing` each expect `SECTION_FIELD_EMPTY` lines the one-rule exemption now legitimately removes (non-heading body text from the same source in a sibling prop). Renamed `pass-custom-cta-blank-exempt`, `pass-custom-hero-eyebrow-blank-exempt`, `pass-custom-hero-subheadline-blank-exempt`, `pass-custom-shown-fragment-blank-exempt`, `pass-custom-shown-authority-blank-exempt` with `expectStatus: "pass"` and `expectIncludes` dropped. Note for review: the exemption is prop-agnostic by design; blank CTA props on a source that renders other body text are the accepted cost (Buffalo's own suite is already red on these, D ran both).
- **D7. `synthesize` returns `claimedByProp` (Map<composed-prop-key, Set<unit-id>>) inverted from `matched`.** Only keys present in `bindingPropsOf(entry.section.binding)` seed the map (per-prop scoping the rule requires); the existing `direct` set is unchanged for coverage audit.

## Read-first

- `.claude/skills/_shared/libraries/binding-resolution/index.js` (the library; resolver conventions)
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`checkBinding` — the blank-shown emitter; not a call site)
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`synthesize`, `main()` sectionFindings loop, `leafRoleOf`, `norm`)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`entryInventory`, `propTargetedProps`, `shownFieldErrors`, `requiredSectionFieldErrors`, `propsOnlyFieldErrors`, `outsidePropsOf`, `normalizeRequiredFieldValue`)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`extractPage`, `checkRequiredFields`, `propsOnlyFieldErrors` call site, `groups`, `parsed`)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` lines 52–53, 641, 922 (gate call sites)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3c (line ~213)
- `.claude/skills/dev-build-astro/kit/contracts.md` §G (line ~355)
- `.claude/hooks/tests/heading-only-extraction.test.ts` (target file for new cases)
- `.claude/hooks/tests/extracted-entries-regressions.test.ts`, `conditional-consumer-ts-binding.test.ts`, `writer-proof.test.ts`, `composition-spine.test.ts`, `internal-gate-function.test.ts` (replay consumers that must stay green)
- `learnings/LESSONS.md` — 2026-10-26 shared-detector-input-preparation applies here directly: the two callers' input preparation (entry-inventory retargeted vs writer-inventory value-match) differs by design; the predicate contract is written so each caller passes only what it has.

## Interfaces

- `blankShownCovered(prop: string, { props, render, units, evidence }): boolean` — `_shared/libraries/binding-resolution/index.js` export.
- `claimedByProp` — third return field of `synthesize` in `check-extracted-entries.js`: `Map<entryKey, Set<unitId>>`, inverted `matched`, keys filtered to `bindingPropsOf(entry.section.binding)` keys.
- `shownFieldErrors(section, entry, evidence?)`, `requiredSectionFieldErrors(section, entry, evidence?)`, `propsOnlyFieldErrors(section, entry, evidence?)` — optional third param, `null` = gate form.
- `checkRequiredFields(section, entry, cid, slug, evidence)` — module-local, gains evidence.
- Evidence shape: `{ sourceHeadings: Map<string, string[]>, bodyTexts: Map<string, string[]>, entry: Record<string, unknown> } | null`.

## Units and waves

### Wave 1

- **U1 — predicate.** Owns: `.claude/skills/_shared/libraries/binding-resolution/index.js` (new export `blankShownCovered`, `normText` helper). No prerequisites.

### Wave 2 (prerequisite: U1 landed)

- **U2 — entry checker.** Owns: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (`claimedByProp` in `synthesize`; exemption filter in `main()`); `.claude/skills/dev-build-astro/test/check-extracted-entries/ref-list-or-prose{,-wrong-source,-literal,-outside}/` (4 new fixture dirs). Prereq: U1.
- **U3 — contract + extractor + docs.** Owns: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`; `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 3c); `.claude/skills/dev-build-astro/kit/contracts.md` (§G); `.claude/skills/dev-build-astro/test/section-required-fields/` (5 renamed fixtures + 1 new `fail-custom-shown-heading-only`); `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/` (`pass-template-shown-list-member`, `pass-template-shown-prose-member`, `fail-template-shown-heading-only`, `fail-template-shown-intro-repeat`, `fail-template-shown-wrong-source`); `.claude/hooks/tests/heading-only-extraction.test.ts` (new describes). Prereq: U1.

Waves are serial: U1 first (the export both units import), then U2 and U3 in one wave (disjoint files, disjoint fixture dirs, no shared test resource).

Docs affected, one line each: `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` (Step 3c) and `.claude/skills/dev-build-astro/kit/contracts.md` (§G). No other agent or human doc is affected.

## Done-criterion → observation mapping

**DC1** (entry checker: prose and list members pass; heading-only, blank-heading, wrong-heading, intro-repeat, wrong-source, all-blank, literal/outside each fail or keep per-prop verdict).
- Boundary: `check-extracted-entries.js` `main()`'s `sectionFindings` report loop (the blank-shown line) at the synthesized-binding + writer-inventory boundary.
- Before: `blank-shown items` fires whenever `items` is blank, regardless of `intro` rendering the source's prose.
- After: `blank-shown items` drops when the same source renders non-heading body text and its H1/H2 text appears in an entry prop outside `blocks`; `blank-shown heading` still fires.
- Failure caught: a list member of a template halting on `SECTION_FIELD_EMPTY` on a correct prose member, or a heading-only entry silently passing.
- Command: `akrogon run-check --name ref-list-or-prose -- bun run test:check-extracted-entries` (the new `ref-list-or-prose/` dir's runs; also `bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts` for contract-boundary cases). Size: seconds. Rerun trigger: any diff in `check-extracted-entries.js` or `binding-resolution/index.js`.

**DC2** (`shownFieldErrors` holds the same verdicts for its evidence reach; wrong-source fails through the template extractor with writer evidence — F1).
- Boundary: `section-contract.js::shownFieldErrors` (gate) and `extract-template-family.ts::checkRequiredFields` (extractor, evidence form).
- Before: gate sees per-prop; extractor has no evidence to distinguish same-source vs other-source body.
- After: gate keeps the retargeted entry-inventory rule; extractor's evidence path uses `sourceHeadings`/`bodyTexts`/`entry` so `types`-bound `items` fails when `body` is filled from `other`.
- Failure caught: the F1 wrong-source credit (entry-inventory assigns every field to every source).
- Command: `akrogon run-check --name section-required-fields -- bun run test:section-required-fields`, `akrogon run-check --name extract-template-family -- bun run test:extract-template-family`. Size: seconds each. Rerun trigger: diffs in `section-contract.js` or `extract-template-family.ts`.

**DC3** (live-check replays keep exit 0 with no finding).
- Boundary: the replay tests themselves — they run the real `verify-composition-coverage.js` / `check-extracted-entries.js` over recorded output.
- Before/after: identical verdicts on recorded inputs.
- Command: `akrogon run-check --name replays -- bun test --isolate ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/internal-gate-function.test.ts`. Size: minutes. Rerun trigger: any diff in the changed source files. Model-facing inputs: none changed (recordings replay deterministic stages). Real consumers that replay: the tests above plus `extracted-entries-regressions.test.ts` and `conditional-consumer-ts-binding.test.ts` run inside `test:check-extracted-entries` / the spine suite already cited. A flipped verdict is a finding to the operator, never a recording edit.

**DC4** (Step 3c and kit §G state the rule and name the predicate's outcome as the HALT condition).
- Boundary: two documentation files; the reviewing seat reads them.
- Proof: `git diff` on the two files (mechanical presence of the rule text); no model run. Size: seconds.

## Condition-check cases (failing before the change, red-shown by temporary edit)

| Condition | Decision | Case | Temporary break |
|---|---|---|---|
| Literal prop keeps per-prop verdict | D1/D2/D3 | the `ref-list-or-prose-literal` run + gate fixture `fail-custom-shown-blank-literal` | Drop `(a)` — exempt literals; `fail-custom-shown-blank-literal` flips |
| `outside` prop exempt | D2 | the `ref-list-or-prose-outside` run | Outside set not consulted — but `outside` is handled by `checkBinding`'s own skip; the case pins the union, not the predicate |
| Blank shown heading always fails | D1/D2/D3 | the `page-blank-heading-prose`/`page-blank-heading-list` runs; contract `blank-heading` evidence case | Remove `(b)` — blank `heading` retargeted to `src#field-heading@heading` would exempt; blank-heading-with-prose run expects `blank-shown heading` and loses it |
| Heading text is not body | D1 | the `page-intro-repeat` run | Drop the `headingTexts` exclusion — `intro` covering `types#property-types` would exempt `items` |
| Wrong-source body fails (F1) | D4 | extractor fixture `fail-template-shown-wrong-source`; the `ref-list-or-prose-wrong-source` run | Extractor: pass `evidence=null` or a shared inventory; `items` gets exempted by `body` filled from `other` |
| Whole-source H1/H2 required | D1/D4 | extractor fixture `fail-template-shown-intro-repeat` + checker run 7 | Scope required headings to `resolveRefTargets`-claimed units — bare `ref: 'types'` still claims the H2 so the case stays red only if scoping is narrowed to claimed; the break is "require only claimed-unit H1/H2s" |
| Gate evidence-null keeps F1 hole | D3 | gate fixture `pass-custom-shown-*` family stays green; the hole itself is unproven at gate scope (by design — extractor catches it) | None needed — the gate's own cases pin the gate form |

## Test commit (before product code)

- `.claude/skills/dev-build-astro/test/check-extracted-entries/ref-list-or-prose/` — single-section `types` composition (`shown: ['heading','items']`; binding props `heading/intro/items: {ref:'types'}`; writer `plumbing.md` = `## Property Types` + paragraph):
  1. `page-prose.json` `{heading:'Property Types', intro:'Ants nest…', items:[]}` → `pass`.
  2. `page-list.json` `{heading:'Property Types', intro:'', items:[{title:'Ant',description:'kitchens'},{title:'Roach',description:'wall voids'}]}` → `pass`, `expectEvidence:['unbound-unit types#paragraph-1']`.
  3. `page-heading-only.json` `{heading:'Property Types', intro:'', items:[]}` → `fail` `'plumbing types blank-shown items dev-extract-batch'`, `expectCount:1`, `expectEvidence:['unbound-unit types#paragraph-1']`.
  4. `page-blank-heading-prose.json` `{heading:'', intro:'Ants nest…', items:[]}` → `fail` `['… blank-shown heading dev-extract-batch','… blank-shown items dev-extract-batch']`, `expectCount:2`.
  5. `page-blank-heading-list.json` `{heading:'', intro:'', items:[…]}` → `fail` `'… blank-shown heading dev-extract-batch'`, `expectCount:1`.
  6. `page-wrong-heading.json` `{heading:'Different Heading', intro:'Ants nest…', items:[]}` → `fail` `'… blank-shown items dev-extract-batch'`, `expectCount:1`.
  7. `page-intro-repeat.json` `{heading:'Property Types', intro:'Property Types', items:[]}` → `fail` `'… blank-shown items dev-extract-batch'`, `expectCount:1`, `expectEvidence:['unbound-unit types#paragraph-1']`.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/ref-list-or-prose-wrong-source/` — two-section composition (`types` + `cta`); writer `plumbing.md` carries both sections; `page-wrong-source.json` has `types.intro='Call the office.'` (the cta source's paragraph) → `fail` `'… types blank-shown items …'`, `expectCount:1`, `expectEvidence:['unbound-unit types#paragraph-1','unbound-unit cta#call-us']`.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/ref-list-or-prose-literal/` — composition binds `items: {literal: []}`; `page-prose.json` → `fail` `'… blank-shown items …'`, `expectCount:1` (literal props keep the per-prop rule).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/ref-list-or-prose-outside/` — composition adds `outside: {items: 'dev-build-astro'}`; heading-only page → `pass`, `expectEvidence:['unbound-unit types#paragraph-1']` (outside props keep their existing exemption).
- `.claude/skills/dev-build-astro/test/section-required-fields/` — 5 renames (D6) + `fail-custom-shown-heading-only/` (custom `comp-features` binding `shown:['heading','body','items']`, `props:{heading:{ref:'types'},body:{ref:'types'},items:{ref:'types'}}`, entry `{heading:'Property Types',body:'',items:[]}` → `SECTION_FIELD_EMPTY:homepage/types:shown:body` and `:shown:items`).
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/`:
  - `pass-template-shown-prose-member/` — writer `types` `## Property Types` + paragraph; composition `shape:'section-intro'`, `content_mapping:'types'`, binding props `heading/body/items: {ref:'types'}`, `shown:['heading','body','items']`, `props:{items:[]}` forcing a present-blank shown field → `pass` (exempted by the rendered `body`). A shown prop absent from the entry resolves the whole bare-ref source on main and is never flagged, so pass fixtures inject `props` overrides.
  - `pass-template-shown-list-member/` — composition `shape:'list-items'` with `props:{heading:'Property Types', body:''}`; writer `types` `## Property Types` + `- Ant: kitchens` + `- Roach: wall voids`; entry `items` populated, `body` present-blank → `pass` (blank shown `body` exempted: `items[].title/description` leaf text matches `bodyTexts`, and the composition-prop heading satisfies the H1/H2 requirement).
  - `fail-template-shown-heading-only/` — writer `types` `## Property Types` only + `props:{body:'',items:[]}` → `fail` `shown:body` and `shown:items`.
  - `fail-template-shown-intro-repeat/` — writer `types` `## Property Types` + paragraph `Property Types` + `props:{items:[]}` → `fail` `shown:items` (heading-equal body excluded).
  - `fail-template-shown-wrong-source/` — writer `types` `## Property Types` only + `other` `## Other Section` + `Outside the types source.`; composition `props:{body:'Outside the types source.', items:[]}` → `fail` `shown:items` (F1: `body` is not `types` body).
- `.claude/hooks/tests/heading-only-extraction.test.ts` — new describes `list and prose members of one writer source` (gate form, Buffalo-parity) and `writer evidence for one writer source` (evidence form via `requiredSectionFieldErrors(section, entry, {sourceHeadings, bodyTexts, entry})`: pass prose member; fail blank-heading (`heading`+`items`); fail wrong-heading (`items` only); fail wrong-source body (`items`); fail intro-repeat (`items`); fail all-blank (`heading`,`body`,`items`)).

## Red evidence (run on main through `akrogon run-check`)

- `check ref-list-or-prose-red: 1` — `test:check-extracted-entries`: `ref-list-or-prose` run 1 expected exit 0, got `plumbing types blank-shown items dev-extract-batch`. The `-wrong-source`, `-literal`, `-outside` dirs already hold their own verdicts on main (fail cases fail for the right reason; `outside` passes by the existing outside exemption). Log: `implementation/check-ref-list-or-prose-red-1795243404706-3889331.log`.
- `check section-required-fields-red: 1` — `test:section-required-fields`: all five renamed `pass-*` fixtures red (`SECTION_FIELD_EMPTY` still emitted on main); new `fail-custom-shown-heading-only` `[PASS]` on main (expected-fail holds). Log: `implementation/check-section-required-fields-red-1795243414675-3891587.log`.
- `check extract-template-family-red2: 1` — `test:extract-template-family`: `pass-template-shown-list-member` red `HALT: SECTION_FIELD_EMPTY: service-b/types:shown:body`; `pass-template-shown-prose-member` red `HALT: SECTION_FIELD_EMPTY: service-a/types:shown:items`. All three `fail-template-shown-*` fixtures hold their fail verdict on main. Log: `implementation/check-extract-template-family-red2-1795243476922-3895923.log`.
- `check heading-only-red: 1` — `heading-only-extraction.test.ts`: `a blank shown list passes when the same source renders prose` red (`[shown:items]`) and `a prose member passes with writer evidence` red (`[shown:items]`). The remaining writer-evidence tests hold their expected fail verdicts on main for the wrong reason (no exemption yet): `wrong-heading` and `wrong-source` both flag `items` on main; post-change `wrong-heading` still flags `items` (heading requirement) but `wrong-source` flags `items` through `bodyTexts` scoping — the distinguishing deliberate break is D4 dropping `sourceHeadings`/`bodyTexts` source scoping, which turns `wrong-source` green. Log: `implementation/check-heading-only-red-1795243481680-3897831.log`.

Deliberate-break demonstrations during implementation (discarded before the product commit): (1) drop D1 clause (a) → `ref-list-or-prose-literal` flips pass; (2) drop the heading-text exclusion → `page-intro-repeat` flips pass and `fail-template-shown-intro-repeat` goes green; (3) drop source scoping in `bodyTexts`/`sourceHeadings` → `fail-template-shown-wrong-source` goes green; (4) skip the D2 exemption for `finding.rule==='blank-shown'` on the composed prop's ref test → `ref-list-or-prose` pass runs flip fail.

Every new pass case is red on main before the product commit. The test commit carries `Test-Change:` trailers for the renamed fixtures under `.claude/skills/dev-build-astro/test/`.

## Blockers

None. `akrogon status shown-rule-one-definition` reports no `Missing:` env names; `readiness.yaml` `env_names: []`.

## Notes for review

- The `ctaText`/`ctaHref`/`eyebrow`/`subheadline` exemption is the rule's cost (one definition, prop-agnostic); Buffalo's own suite is already red on these fixtures. D6 names them; the diff is the evidence.
- `checkRequiredFields` evidence is built from `parsed` (whole-section markdown), so a conditional source absent on the page yields no `sourceHeadings`/`bodyTexts` for that source — consistent with the section being skipped earlier for that page.
- `sourceHeadings`/`bodyTexts` are per-source Maps; multi-source sections use the prop's `refSources` to pick the right map.
- A bare `ref` on `blocks` is intentionally excluded from `propTexts` (the extractor's envelope, not a rendered field) — K2.
- Buffalo's gate copy had the `headingTexts`-exclusion on `values[other]`; the unified rule keeps that on both forms (gate via `headingTexts`, evidence via `bodyTexts` excluding heading-equal lines).

## Implementation notes

- 2026-11-21 — predicate argument shapes pinned during implementation: `render` accepts a `Map<prop, Iterable<unitId>>` or a plain object `prop -> unitId[]` (the entry checker supplies a Map, `section-contract` supplies `resolvePropValues`' plain `units` object); the predicate normalizes internally. `evidence.sourceHeadings: null` means "derive per refSource from `units`" (`kind==='heading' && level<=2`); `evidence.bodyTexts: null` means "use the render-claim coverage form". These refinements follow plan D1/D2 as written.
- 2026-11-21 — render-form body coverage requires the claimed unit's normalized text to be non-blank (a blank claimed unit must not satisfy coverage; entry-inventory emits paragraph units for blank fields).
- 2026-11-21 — the checker's `props` argument is `bindingPropsOf(entry.section.binding)` (the composition binding). The synthesized binding literalizes blank props, which would defeat the predicate's ref test.
- 2026-11-21 — align `finalize/coverage.md` Step 4 with kit §G because the design's Leaf architecture names finalize coverage as a consumer of the shown-field verdict.
