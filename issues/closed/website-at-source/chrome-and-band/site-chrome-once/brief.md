# Brief: site-chrome-once

## What

`_component-map.json` entries may carry `mount: "layout"` (design-create-components kit contracts). The components step marks every site-wide piece it builds from the mockup: header, footer, mobile nav, action bar, contact popup. The kit layout patterns (`dev-build-astro/kit/pattern-layout-template.astro`, `pattern-emdash-layout.astro`) mount exactly the marked components once, so they render on every page.

Compositions stop naming chrome: the per-template `chrome` object is deleted from design-create-compositions kit contracts "Chrome Zone Fields", `template-composition.md`, the SKILL examples and the validator prose; the legacy `pageComposition` is deleted from design-create-components `kit/contracts.md`, `kit/quickref.md` and `subroutines/phases/whole-skill-default.md`. `check-candidate-bindings.js` reads the layout list from the component map it already takes as its third argument: chrome ids feed the fragment-anchor and id-collision checks, and a composition section whose component is on the list is refused. Readers ignore an old `chrome` key in recorded compositions; no rejection is added. design-create-components kit contracts state that a contact popup component, when the mockup has one, posts the site quote form's form name. (B,C)

## Why

#842: the action bar and popup were placed per page composition, so most pages shipped without them (operator item 15), and Buffalo's verified fix mounts them once in `BaseLayout.astro`. The composition `chrome` object is a second copy of what the layout mounts, read by one script for anchors only. One list in the component map removes the copy and the class of pages missing chrome.

## Done-criteria

These are the door's criteria: seed decision #842 has no `Done when:` clause.

1. A composition section that binds a `mount: "layout"` component is refused by the bindings check, naming the section and component. Proof: own test, failing before the change.
2. A template member's `#fragment` link to an anchor inside a layout-mounted component (the footer) still resolves, and an id collision between a section and a layout-mounted component is still reported, with no `chrome` object in the composition. Proof: own tests on the component-map list. (B,C)
3. Both kit layout patterns mount every `mount: "layout"` component of the component map once, and no framework contract, unit or validator text teaches a per-template `chrome` object or `pageComposition`. Proof: model-choice form, the reviewing seat reads both layout patterns and the compositions and components contracts. (C)
4. The components contract states the popup form-name rule with its named source. Proof: model-choice form, the reviewing seat reads the contract line. (B,C)
