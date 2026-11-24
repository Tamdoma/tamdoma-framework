# Brief: thin-states-declared

## What

Port the Buffalo walk's thin-state rule, as the operator verified it (need N3), into the framework: `design-create-components` declares, for each collection component (cards, steps, tiles, quotes, FAQ items), its `empty` and `single` states in an optional `_component-map.json` field (absence means no declared state) (default thin form the shared `section-note` component, a component-specific form where the component declares one), renders one specimen per declared state in `_component-library.html` built from the longest and shortest real member, and `dev-build-astro`'s component guidance has the built component render the declared state from its own items length, keeping its own `data-section` on the section root and adding `data-state="<state>"`; thin copy of more than one paragraph group renders as prose (the walk's `SectionNote.astro` rule, as N3 confirms it). In page data (page-data-by-script's typed props), a blank collection prop on a member whose component declares that state is valid, a blank heading stays a finding, and `blankShownCovered` is deleted with its callers.

## Why

Town pages shipped card sections with zero or one card, the review then flagged the approved thin state as a library mismatch, and a repair split 10 templates into 49 (Tamdoma/tamdoma-framework#805). No framework rule exists; each layer guessed. Consumes page-data-by-script's `page-data-derivation` typed-prop page data.

## Done-criteria

1. A fixture component map and library for a collection component with members holding 3, 1 and 0 items render, in a headless Playwright build of a fixture page, a collection, the declared single form and the declared empty form, each thin root keeping the component's `data-section` and carrying `data-state`; thin copy with more than one paragraph group renders as prose.
2. A check script run on built dist and page data refuses, naming page and section, a declared-state collection with 0 or 1 items whose built section root lacks the matching `data-state`; proven red and green on hand-written dist and page data. That a generated component passes it is read on the next build recorded under N2, unproven here.
3. A member whose collection prop is blank in page data passes the page-data check when its component declares the matching state, and fails naming the member and prop when it does not; a blank heading fails either way.
4. `blankShownCovered` and its callers are gone, with tests that pin it deleted under #805 as the reason.
5. The `_component-map.json` schema holds the optional state field, and `design-create-components` guidance states the states and the one-specimen-per-state rule once; a component map without the field stays valid.
6. Unproven, stated: that the review judges a correct thin state as no finding is read on review-by-template's `site-review-rerecord-by-unit` recording after this leaf.
