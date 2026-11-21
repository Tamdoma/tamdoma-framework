# Review A: variant-component-lookup

Slot A, phase=check.review. Reviewed head `8e36dfd108` on base `008cc39638` (2 product commits + 2 test commits).

## Evidence

- `git diff 008cc39638..HEAD`: product diff is two 7-line hunks — `sectionComponent` require + map-entry resolution in `check-extracted-entries.js` `normalizeSections` and `check-candidate-bindings.js` `normalizedSections`. Mechanism matches the consumer port (`61909e327`) verbatim, per design's locked source decision and signpost 2a.
- `sectionComponent` re-read live (`composition-page-map-resolver.js:96`): image variant follows `imageVariant`; absent/needs-creation resolved entry returns `{finding, component: resolvedId}` which the diff maps back to `components[resolvedId]` (absent id → `componentPropsFor` gets `null` → `{props: null}`, consistent with base-entry-absent precedent; matched-but-missing-file → `unreadable` → `props-unavailable`, no base fallback).
- `componentPropsFor` consumers: only the two patched files (`grep -rn componentPropsFor`). `verify-composition-coverage.js` has no Props load — design's owned-surfaces scope is complete.
- `verify leaf 8e36dfd1085694f99ac7552d4025b662fc751d99: green` (receipt 874add51); criterion proofs green on head (`check-variant-entries-green`, `check-variant-bindings-green`); red on base before fix (`check-variant-entries-red`, `check-variant-bindings-red`) — each pass case fails on main as the criterion requires, and the negative case (`props-misfit bogus`) holds before and after.
- Docs checked live: both file headers still describe `<component>:unreadable` — accurate (target text is the base id, matching header semantics); `contracts.md` already declares `variant`/`imageVariant`. No documented behavior claim changed; no AREA.md in the diff.

## Findings

None. One reviewable note carried from plan D2: a `props-unavailable` on a missing variant file names the base component id in its target text (verbatim port); the criterion pins the finding kind and the no-fallback behavior, which hold.

## Verdict

ready
