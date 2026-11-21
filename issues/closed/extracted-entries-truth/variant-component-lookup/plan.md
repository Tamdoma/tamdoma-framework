# Plan: variant-component-lookup

Slot A synthesis for #749 item 4 (leaf under `extracted-entries-truth`).

## Decisions

- **D1 — Mechanism port verbatim per signpost 2a.** Both checkers resolve a section's component map entry through `sectionComponent(component, section, components)` in `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js`. `variant: "image"` follows the base entry's `imageVariant` id. The consumer port (Buffalo Exterminators `61909e327`, read-only evidence) is copied unchanged: add the `sectionComponent` require and replace `components[section.component]` with the resolver, feeding `componentPropsFor` the resolved entry (`components[resolvedEntry.component]` when the resolver returns a finding, so the loader reports the variant entry's unreadable file). The loader call keeps `section.component` as its id argument — it is only used for the call signature; the map entry is authoritative.
- **D2 — Finding text keeps `section.component` (the base id) as target.** Verbatim from the consumer port. The done-criterion requires the `props-unavailable` kind and no base-Props fallback, which the mechanism satisfies; the target line reads `<base-component>:unreadable` on both checkers. Recorded for review: if review wants the resolved id named instead, that is a deviation from the port worth a note, not a blocker — the criterion does not pin the target text.
- **D3 — Test evidence.** Extracted-entries side: three new fixture dirs under `.claude/skills/dev-build-astro/test/check-extracted-entries/` (`image-variant`, `image-variant-shown-misfit`, `image-variant-missing-file`), run by the existing `bun run test:check-extracted-entries` fixture runner. Candidate-bindings side: new case `action-check-fixtures/cases/image-variant/` (picked up by `verify-action-check-fixtures.js` under `test:action-check`) plus new `test/variant-component-lookup.test.ts` exercising all three criterion cases through the real CLI, run by `bun test --isolate ./.claude/skills/design-create-compositions/test/`.
- **D4 — Adaptation to main's contracts.** The consumer fixture's `type Props` literal and `CtaProp` import are loader-forms leaf (`loader-props-forms`) machinery; this leaf's stubs use `interface Props`. The consumer's `/media/` src is adapted to `/public/hero.webp` because main's media target rule resolves only `/.spec/` or `/public/` paths (media-value-assets leaf's `MEDIA_VALUE` is not on this base).
- **D5 — No change to `verify-composition-coverage.js` or `section-contract.js`.** Design's "Open for the plan" list has no questions for this leaf; the third consumer of `component-loader` (coverage purity source) has no variant lookup because `sectionComponent` is a page-map concern and the design names only the two checkers as owned surfaces. Check 16's import accounting is `check16-used-imports`, excluded by the leaf architecture.
- **D6 — Env/grants.** `akrogon status variant-component-lookup` shows `env_names: []` and no `Missing:` lines; the design names no credentials. No paid or live operation: proof is local fixture tests only.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` — `sectionComponent` (line ~96): resolution, needs-creation/absent/inline findings.
- `.claude/skills/_shared/libraries/component-loader/index.js` — `componentPropsFor`/`componentFileFor`: what makes an entry `unreadable` (matched status + missing path/file/dir/parse).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `normalizeSections` (~line 861): the lookup being replaced; `props-unavailable`/`props-misfit` report paths (~lines 963–1078).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — `normalizedSections` (~line 515): same replacement; `props-unavailable` emit (~line 645).
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — fixture contract (fixture-level `composition`/`component_map`, run-level `data`/`log`).
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` + `test/action-function-regressions.test.ts` — case-dir contract and CLI invocation shape.
- Consumer evidence (read-only): Buffalo Exterminators `git show 61909e327 -- .claude/skills/{dev-build-astro/scripts/check-extracted-entries.js,design-create-compositions/scripts/check-candidate-bindings.js}` and `test/check-extracted-entries/image-variant/`.
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; no lesson contradicts this port.

## Interfaces needed (all exist)

- `sectionComponent(component, section, components)` → map entry | `{ finding: 'needs-creation-or-absent' | 'import-source-unresolvable', component }` | `{...entry, marker:'inline'}`.
- `componentPropsFor(componentId, mapEntry, componentRoot)` → `{ props }` | `{ props: null }` | `{ props: null, finding: 'unreadable' }`.
- Section shape: `variant: "image"`; map entry field `imageVariant: "<comp-*>"`.

## Checklist (waves)

### Wave 1 — single unit (serial-solo per the one-unit-wave rule)

Owns: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`. No other file changes; no shared test resource; no prerequisite units.

1. In both files, add the `sectionComponent` require and replace the map-entry lookup in the section-normalization block with the resolver (consumer port verbatim — see D1/D2).
2. `bun run test:check-extracted-entries` → all fixtures pass including the three new variant dirs.
3. `bun test --isolate ./.claude/skills/design-create-compositions/test/` → `variant-component-lookup.test.ts` 3 pass; also `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` passes with the new `image-variant` case dir (it shares `cases/`; runs under `test:action-check` in `cheap`).

Docs: none affected (mechanism internals; contracts.md already declares the `variant`/`imageVariant` contract).

## Done-criteria proof mapping

Criterion 1 (a variant binding a variant-only prop passes; a binding to a prop neither has fails; missing variant file → `props-unavailable`, no base fallback):

- Observation: finding stream of the two CLIs on a `variant: "image"` section — exit codes and finding lines (`props-misfit`, `blank-shown`, `props-unavailable`). Product failure caught: variant sections silently judged against the base component's Props.
- Commands: `bun run test:check-extracted-entries` (fixture runner, whole suite — criterion's named runner) and `bun test --isolate ./.claude/skills/design-create-compositions/test/variant-component-lookup.test.ts` (one direct CLI invocation per case; runs inside the criterion's named `bun test --isolate ./.claude/skills/design-create-compositions/test/`).
- Boundary: `sectionComponent` is the real resolution boundary; tests drive the real CLI processes, not the helper, so they prove the consumer-facing result.
- Case shape: variant Props `{heading, body, image}` vs base Props `{heading, body, cta?}`; `image` exists only on the variant.
- Conditions checked against each decision (traced value flow: `section.variant` → `sectionComponent` → `mapEntry` → `componentPropsFor` → `componentProps` → `checkBinding` shown/bound membership):
  - C1 (variant-only prop must resolve): `image-variant` pass run — on unmodified code emits `props-misfit image design-create-compositions` and exit 1 (red, recorded below). Decision D1's resolution is the only reachable way the wrong Props reach the membership check; no later code re-reads the map.
  - C2 (prop neither has must still fail): `image-variant-shown-misfit` (`props-misfit bogus design-create-compositions` + `blank-shown bogus dev-extract-batch`) and candidate `composition-bad.json` (`props-misfit bogus`). A `bogus` prop could be masked by fall-through only if the resolver substituted base Props for the variant's — the variant's Props are non-empty, so `knownProps.length > 0` keeps membership live; the failing case itself proves the variant's Props, not the base's, are in force (base Props also lack `bogus`, so the distinguishing evidence is run C1 passing while C2 fails on the same section).
  - C3 (missing variant file → `props-unavailable`, no base fallback): `image-variant-missing-file` and `composition-missing-file.json` — on unmodified code the base Props load fine and the only output is `props-misfit image`, never `props-unavailable` (red below). Fall-through is impossible after D1 because `mapEntry` becomes the variant entry and `componentFileFor` returns `unreadable` for the missing file; the `{finding}` branch maps absent/needs-creation variant ids to `components[resolvedEntry.component]` (undefined → `{props: null}`, silent, matching base-entry-absent precedent — not in the criterion).
- Sizes: seconds. Rerun trigger: any change to either checker file, `component-loader`, or `composition-page-map-resolver`.
- Recorded red output (unmodified base, `akrogon run-check` logs cited): `check variant-entries-red: 1 implementation/check-variant-entries-red-1795246204489-1355191.log` — all three fixture cases fail (`props-misfit image` where the criterion expects pass / `props-unavailable`); `check variant-bindings-red: 1 implementation/check-variant-bindings-red-1795246208126-1360802.log` — 2 of 3 tests fail (pass case emits `props-misfit image`; missing-file case emits `props-misfit image` instead of `props-unavailable`). The "prop neither has fails" test passes on base, correctly (it holds both before and after).

## Notes for review

- Brief vs design: no conflict — both name the same two checkers and `sectionComponent`.
- D2 is the only ported wart: the `props-unavailable` target names the base id, not the resolved variant id. Kept verbatim; reviewable.
- `verify-action-check-fixtures.js` picks up `cases/image-variant/` automatically; its `case.json` expects exit 0 with no findings on the pass composition.
- The literal-pass membership rule in `check-extracted-entries` (valueBinding filters to `hasProp || isFieldPath`) means the "prop neither has" fail proves via `shown` membership + literal `props-misfit`, not via an entry key.

## Implementation notes

- 2026-11-21. The brief's What section and the design's Leaf architecture require an unreadable selected file to produce a finding. Add a CLI case for an existing image variant whose file cannot be read, and handle the failed read in the shared component loader.
