# Brief: section-root-owns-band

## What

design-create-components `kit/contracts.md` "Wrapper Rules" states: inside each `comp-section-*` wrapper the `data-section` root has no ancestor element other than `comp-wrapper`; a `comp-label` sibling is allowed; block and standalone wrappers are not checked. Two sections that share one band become one section with two blocks. design-create-components validation (whole-skill-default Step 9 / `subroutines/validation/`) refuses a library that breaks the rule, naming the component, using `dev-build-astro/scripts/lib/comp-section-scan.js` as the parser. The rule stays out of `fidelity-gate.md` and pre-page gate text.

## Why

#842: Buffalo's local-area section put its band and wrap outside `section[data-section]`, the build copies from the root, so the band was lost and the section shipped full-bleed with no container (operator item 8). The step that makes the defect is the library; the fix sits there, before any page is built.

## Done-criteria

These are the door's criteria: seed decision #842 has no `Done when:` clause.

1. Component-library validation refuses a `comp-section-*` wrapper whose `data-section` root sits inside another element (Buffalo's pre-fix local-area shape), naming the component, and passes the verified shape with the band inside the root and a `comp-label` sibling. Proof: own test with both shapes, failing before the change.
2. Block and standalone component wrappers, and libraries with bare `section[data-component]` markup, are not refused. Proof: own test; the committed fixture libraries still pass (charting probe B R7). (C)
