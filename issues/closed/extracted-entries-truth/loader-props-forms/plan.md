# Plan: loader-props-forms

Scope: port #749 item 3 to main under signpost 2a — `component-loader/index.js` reads `type Props = {...}` like `interface Props`, gives unresolved named member types unknown shape, and returns the unreadable result for non-literal `type Props`, `import type { Props }`, and `interface Props extends Base`; `component-build.md` Step 2 names the readable forms.

## Decisions

- D1 (readable forms): `loadComponentProps` keeps the consumer's ported scan (consumer commit `61909e327` over `e3c55ccc7`): an `interface Props` declaration or a `type Props = <TSTypeLiteral>` declaration contributes its `TSPropertySignature` members; every other declaration named `Props` yields `null` (unparseable-equivalent: the loader cannot read it). Readable empty forms (`interface Props {}`, `type Props = {}`) also yield `null`, mirroring today's empty-interface rule on a broader signal than the regex (adapted under D4). `import` of a specifier/local named `Props` (`import type { Props }`, `import { Props }`) counts as an unreadable Props declaration: the imported symbol's members cannot be read. The unreadable verdict wins over any readable declaration.
- D2 (unknown member shape, ported verbatim): `tsTypeShape` returns `null` for `TSTypeReference` that is not `Array`/`ReadonlyArray` (an imported alias such as `CtaProp = string | CtaLink` has unknown shape); `TSUnionType` returns `null` when any member shape is `null`. `propsMisfit` already treats falsy `spec.shape` as never-rejected (`candidate-binding.js:520`); `resolvePropValue` treats `shape === 'array'` as the only array trigger, so `null` behaves as a scalar for ref joins — both call sites are `null`-safe without edits. `Array`/`ReadonlyArray` keep shape `'array'` with empty `itemFields` (their inner literal members stay collectible); a `CollectProps`-named member never yields `itemFields`.
- D3 (unreadable result contract): `componentPropsFor` keeps `{ props: null, finding: 'unreadable' }` for every Props form it cannot read; both checkers already surface it as the existing `props-unavailable` finding (check-extracted-entries.js:968, check-candidate-bindings.js:645). No new finding kind, no silent empty-Props pass.
- D4 (unreadable detection site): detection moves from `componentPropsFor`'s regex `/interface\s+Props\b/` into the AST scan itself: `loadComponentProps` returns `null` whenever a Props contract is declared in a form it cannot read (or yields zero members), and `componentPropsFor`'s condition collapses to `loaded === null`, deleting the regex. Reason: the regex misses `type Props`-declared forms entirely and partial-read `interface Props extends Base` as readable; one AST signal covers all three named forms with no second detector. Adapts the consumer mechanism (which kept the regex) to main's contract under signpost 2a — on main the regex exists only to catch the empty-interface case, which the AST check now covers.
- D5 (component-build.md Step 2): one Rules bullet states the readable forms and the unreadable consequence — the checkers read `interface Props` and `type Props = {...}` only; `extends`, imported `Props`, and non-literal aliases produce `props-unavailable`. Model-facing input of `internal-gate-function` re-captured under `internal-gate-function-rerecord` (design).
- D6 (extraction fixtures `props-type-forms` + `props-type-forms-absent`): two readable-form components — `comp-hero` carrying `type Props = { heading: string; body: string }` and `comp-benefits` carrying `type Props = { heading: string; cta?: CtaProp }` with `import type { CtaProp }`. The pass run asserts zero blocking findings with `cta` bound. The absent-prop failure is a second fixture dir sharing `writer`/`writer_manifest` (the runner supports one `composition` per dir): `shown` adds `strap`/`discount` (absent from Props, present non-blank in the entry so `blank-shown` is suppressed), expecting exactly `props-misfit strap design-create-compositions` and `props-misfit discount design-create-compositions` — an absent prop from `shown` is the composition's defect, matching producer-routing's `badge` precedent.
- D7 (extraction fixture `props-forms-unreadable`): one composition, three sections, one component file per unreadable form — `comp-intersect` (`type Props = HeroProps & Extra`), `comp-import` (`import type { Props }`), `comp-extends` (`interface Props extends Base { body: string }`, non-empty so it cannot reuse the already-covered empty case). One run expecting exactly the three `props-unavailable` findings. New directory; `producer-routing` stays untouched.
- D8 (candidate-binding test): new `.claude/skills/design-create-compositions/test/props-forms.test.ts` plus a self-contained `props-forms-fixtures/` dir (writer, components, component-map, three composition variants — pass, misfit, unreadable) spawning the real `check-candidate-bindings.js` CLI like `action-function-regressions.test.ts`. Covers `type Props` correct-binding, absent-prop `props-misfit` for `strap`/`discount` bound props, an alias-member literal passing shape judgment, and three `props-unavailable` lines. The consumer's adaptations to existing tests port too: `object-prop`'s `season: Fact` stub becomes an inline literal (same change, consumer diff), and `composition-spine.test.ts`'s literal-shape test gets the same substitution — a named member type is no longer shape-rejected (Test-Change trailer).
- D9 (test commit shape): new test files and fixtures plus the `object-prop` and `composition-spine` stub adaptations carried in the test commit with the `Test-Change` trailer. Tests commit before product code.
- D10 (conflict note): none — brief and design agree. `interface Props extends Base` is listed as unreadable even though the ported mechanism only rejects it when empty; the leaf makes non-empty extends unreadable (D4).

## Read-first paths

- `.claude/skills/_shared/libraries/component-loader/index.js` — the surface being changed.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js:516-535` (`propsMisfit`), `:620-650` (synthesized binding loop), `:825-855` (membership + literal misfit) — sole consumers of `shape`.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:338-575` (`synthesize`), `:862-870` (`componentPropsFor` call), `:963-1050` (finding emission and literal pass).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:513-526`, `:638-660` — second `componentPropsFor` call site.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/{fail-props-misfit,producer-routing}/` — fixture shape to mirror.
- `.claude/skills/design-create-compositions/test/action-check-fixtures/cases/action-missing/` and `action-check-fixtures/components/` — candidate fixture shape.
- Buffalo Exterminators evidence (read only): `git show 619814fae:.claude/skills/_shared/libraries/component-loader/index.js`, `git diff e3c55ccc7 61909e327` — the ported mechanism.
- `learnings/LESSONS.md` — read; no lesson covers this mechanism.

## Interfaces

- `componentPropsFor(componentId, mapEntry, componentRoot)` → `{ props }` | `{ props: null }` | `{ props: null, finding: 'unreadable' }` — unchanged contract.
- `loadComponentProps(astroSource)` → props map | `null`. New: `null` also for a declared Props contract in an unreadable form; `{}` means "no Props contract declared" (unchanged).
- `tsTypeShape(annotation, itemFields)` → `'scalar' | 'object' | 'array' | null`. New: `null` = unknown shape, never shape-rejected.
- Fixture runner `verify-check-extracted-entries-fixtures.ts` auto-discovers case dirs; no registration edits.

## Checklist

### Wave 1 — criterion tests (land before product code)

U1 — extraction fixtures (owns `.claude/skills/dev-build-astro/test/check-extracted-entries/props-type-forms/`, `.../props-type-forms-absent/` and `.../props-forms-unreadable/`, plus the `object-prop` stub adaptation):
- [x] `props-type-forms/`: `type Props` + alias-member components, pass run; `props-type-forms-absent/` shares its writer and asserts the two `props-misfit` findings; `props-forms-unreadable/` asserts the three `props-unavailable` findings.
- [x] `object-prop/components/comp-section-content.astro`: `season: Fact` → inline object literal (consumer's adaptation; a named member type is never shape-rejected under D2).

U2 — candidate-binding test (owns `.claude/skills/design-create-compositions/test/props-forms.test.ts` and `.../test/props-forms-fixtures/`, plus `.claude/hooks/tests/composition-spine.test.ts`):
- [x] `props-forms.test.ts` spawning `check-candidate-bindings.js` against fixture compositions: pass (readable forms, alias literal), fail (absent-prop misfit), unreadable (three `props-unavailable` lines).
- [x] `props-forms-fixtures/`: writer/page1.md, `components/` stubs for the five forms, component-map.json, `composition-pass.json`, `composition-misfit.json`, `composition-unreadable.json`.
- [x] `composition-spine.test.ts` literal-shape test: `season: Fact` → `season:{name:string}` (same adaptation).

### Wave 2 — product code and doc (after wave 1)

U3 — loader + Step 2 (owns `.claude/skills/_shared/libraries/component-loader/index.js`, `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`):
- [x] `tsTypeShape` null-shape port (D2).
- [x] `loadComponentProps` AST readability scan; `componentPropsFor` unreadable condition becomes `loaded === null`, regex deleted (D1, D4).
- [x] component-build.md Step 2 readable-forms bullet (D5).
- [x] Header comment updated: unreadable set now includes unreadable Props forms; no other callers changed.

Doc lines: `component-build.md` Step 2 (this leaf); no other agent or human doc affected.

## Criterion proofs and condition checks

Criterion 1 — readable forms pass correct binding and fail absent-prop binding; unreadable forms yield `props-unavailable` in both checkers.

| Case | Boundary | Main (before) | Fixed (after) | Command |
|---|---|---|---|---|
| `props-type-forms` pass run | fixture→CLI exit+findings | findings suppressed (Props unread) | exit 0, zero blocking findings | `akrogon run-check --name props-type-forms -- bun run test:check-extracted-entries` |
| `props-type-forms-absent` run | same | `props-misfit` never emitted (membership check skipped on empty props) | exactly `props-misfit strap` + `props-misfit discount` | same |
| `props-forms-unreadable` run | same | `comp-intersect`: zero findings (no `interface Props` match); `comp-import`: zero findings; `comp-extends`: partial read passes as readable | exactly 3×`props-unavailable` | `akrogon run-check --name props-forms-unreadable -- bun run test:check-extracted-entries` |
| `props-forms.test.ts` | CLI exit+stdout | pass case green (contract unread), misfit case no findings, unreadable case no findings | pass=exit 0 no findings; misfit=`props-misfit strap`,`props-misfit discount`; unreadable=3×`props-unavailable` | `akrogon run-check --name props-forms-candidate -- bun test --isolate ./.claude/skills/design-create-compositions/test/` |

Condition checks (each traced to the decision that can break it; a checked condition gets a case that fails on the violation):
- C-D2: `propsMisfit` must never reject a `null` shape — traced: `shape` flows `tsTypeShape`→`entry.shape`→`propsMisfit`→`!spec.shape` guard; violation = reverting `TSTypeReference` to `'object'`, which makes the `cta` literal a `props-misfit`. Case: alias-member pass run in both fixtures. Shown red on main's `return 'object'` mechanism via a temporary edit: keep the D1 readable-forms scan, revert only the alias return — `props-misfit cta` fires. Red output recorded below.
- C-D4a: unreadable forms must never silently pass — traced: `componentPropsFor` is the sole `finding` producer; violation = restoring the regex/omitting the unreadable branch, equivalent to main. Case: `props-forms-unreadable` + candidate unreadable composition expect exactly `props-unavailable` lines; red on main (zero findings for intersect/import, partial read for extends).
- C-D4b: readability must come from the AST, not a source regex — `interface Props extends Base { body }` and `import type { Props }` both carry Props syntax the regex cannot see or mis-sees. Case: `comp-extends` and `comp-import` components.
- C-D1: readable forms must actually be read — membership check runs only when `Object.keys(props).length > 0`; violation = skipping `TSTypeAliasDeclaration`, which suppresses the misfit findings. Case: misfit runs red on main for this reason.
- C-D5: Step 2 must name readable forms — the reviewing seat reads the bullet; no mechanical case (criterion 2).

Criterion 2 — `component-build.md` Step 2 names the Props forms the loader reads. Proof: reviewing seat reads Step 2 (no command; observation = the Rules bullet exists and names `interface Props` and `type Props = {...}` plus the `props-unavailable` consequence).

Rerun triggers: `props-type-forms`, `props-forms-unreadable` reruns when `component-loader`, `check-extracted-entries`, or the fixture dirs change; `props-forms-candidate` when `component-loader`, `candidate-binding`, or `check-candidate-bindings` changes. Size: seconds each. Recorded-output rule: no model or outside stage; the proofs are real checker invocations on synthetic fixtures committed beside the tests.

## Planned red evidence

Observed on main (before the fix landed):
- `check props-type-forms` (whole fixture dir, pre-fix): `props-type-forms-absent` — expected exit 1, got 0 with zero findings (membership skipped, contract unread); `props-forms-unreadable` — expected exit 1, got 0, zero findings. `props-type-forms` pass run stays green on main for the wrong reason (contract unread, never checked): noted in plan, distinguished by the absent-prop run. Log: check-props-type-forms-1795245195483-604176.log.
- `check props-forms-candidate` (bun test on `test/`, pre-fix): both new tests red — misfit expected two findings, got `[]`; unreadable expected three findings, got `[]`. Log: check-props-forms-candidate-1795245214598-607673.log.
- Alias condition (C-D2) temp edit red: `TSTypeReference` reverted to `'object'` while D1 stayed — `page1 benefits props-misfit cta design-create-compositions` fired in the pass case. Log: check-alias-shape-break-1795245289340-616784.log. Edit discarded after the run.

Observed green on the committed fix:
- `check check-extracted-entries` (full `bun run test:check-extracted-entries`): all fixtures pass including the three new dirs and the adapted `object-prop`. Log: check-check-extracted-entries-1795245306461-618364.log.
- `check props-forms-candidate` (bun test on `test/`): 20 pass 0 fail. Log: check-props-forms-candidate-1795245308341-625309.log.
- `check composition-spine` (the other `loadComponentProps` consumer): red once before the `season: Fact → {name:string}` adaptation (`literal wrong shapes still report props-misfit` lost the `season` finding — the null-shape port's intended effect, adapted like the consumer did), green 110/0 after. Logs: check-composition-spine-1795245339664-642443.log (red), check-composition-spine-1795245349216-645138.log (green).
- `check cheap` (configured merge-covering check): green. Log: check-cheap-1795245335405-626411.log.

Commits on the leaf branch: `2edf12df7` test (all fixtures, `props-forms.test.ts`, `object-prop` and `composition-spine` adaptations, Test-Change trailer) then `439f479a1` product code (loader + component-build.md).
