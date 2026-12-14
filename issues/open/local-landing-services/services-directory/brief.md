# Brief: services-directory

## What

`design-create-components` gains `comp-section-services-directory`, a canonical local-business section bound to the `child-listing` shape role: a heading per group, featured items (with `content`) as cards with one inline service icon defined in the canonical section (the same on every card; no icon data field exists or is added), name and one line in a 1/2/3-column grid, plain items as pill links. New `libraries/canonical-sections/services-directory.md`, one Local-Business Coverage Contract row, the id in `verify-local-business-coverage.ts`, the local-business-coverage fixtures, and one line in `design-create-compositions/kit/contracts.md` binding a local `services-grid` writer section to it.

Consumes: services-section (see Leaf architecture).

## Why

#936 item 2 bullet 6 names this component. It consumes the row and copy form services-section fixes.

## Done-criteria

1. `verify-local-business-coverage.ts` requires `comp-section-services-directory` for PLB and SAB businesses, and the local-business-coverage fixtures' expectations hold it. Proof: the kept coverage fixtures run by the existing verifier.
2. A local `services-grid` section written in services-section's form (H3 per group, `[name](href)` and `[name](href): line` rows, "More services") extracts as `child-listing` groups with each item's `href` and featured `content`, and binds to the component through `groups` with no `GROUP_WITHOUT_PROP`; a flat section binds through `items`. Proof: the kept `extract-template-family-spine.test.ts` fixture `pass-groups` if it already holds this form, else one step there, red before.
3. `services-directory.md` gives the prop interface, the render rule (an item with `content` is a card, never a separate featured field), the one-icon rule and the accessibility contract; the compositions contract states the binding. Proof: the reviewing seat reads them against #936 item 2 bullet 6.
