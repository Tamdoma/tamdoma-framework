# Brief: shape-membership

## What

One shared function decides whether a component must declare `consumes_shape` and whether a section's `shape` is in it. It replaces the two disagreeing copies, `requiresConsumesShape` in `dev-build-astro/scripts/verify-mockup-fidelity.js` and `validateComponentEntry` in `.claude/hooks/scripts/scan-section-shape-alignment.ts` (B W2),, applies to every component a composition section binds whatever its prefix (`comp-hero` included), and composition finalize refuses a section whose `shape` its component does not declare, as its own check beside the bindings check, not inside `check-candidate-bindings.js`. (A) The components step declares `hero` on every component it builds for a hero section. Buffalo's verified `comp-section-text-units` and `comp-section-note` become canonical sections in `design-create-components/libraries/canonical-sections/`. The components step receives the block-shape labels of every member of each stem as evidence, never a halt. No shape vocabulary change.

## Why

#840: sub-headed prose and note sections rendered flat because no component in the library consumed their shape, and nothing compared a section's shape with its component until the operator saw it. Two copies of the membership rule disagree on which components need a declaration.

## Done-criteria

These are the door's criteria: seed decision #840 has no `Done when:` clause.

1. Composition finalize refuses a section bound to a component that does not list the section's `shape` in `consumes_shape`, naming section, shape and component, including a `comp-hero` component. Proof: own test, failing before the change.
2. A synthetic composition and component map in the shape of Buffalo's verified files (hero components declaring `hero`, text-units and note sections) pass. Proof: own test. (B,C)
3. `verify-mockup-fidelity.js` and the fixture scan use the one shared declaration rule and no second copy remains. Proof: their existing checks pass; the reviewing seat reads both call sites. (B)
4. The canonical sections library holds the text-units and note sections with their declared shapes, and the components step's input carries each stem member's block-shape labels as evidence. Proof: model-choice form, the reviewing seat reads the two section files against Buffalo's verified components and the input step. (B)
