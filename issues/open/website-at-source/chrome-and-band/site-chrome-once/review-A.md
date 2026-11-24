# Review A: site-chrome-once

Seat A, check.review, blind. Base `4817c44c1b`, reviewed head `c39d8ce0b7`. Verify receipt: `verify leaf c39d8ce0b79c5bb7ac22f1e359d6a5f89270c56d: green`.

## Verdict: fix

## Fix findings

**F1 — Schema example marks a content section `mount: "layout"` (`design-create-components/kit/contracts.md` line ~177).**
The `_component-map.json` schema example shows `"mount": "layout"` on the canonical content-section entry `comp-section-{root}` — the component ID pattern every content section binds. An agent writing a real `_component-map.json` copies this example shape and marks `comp-section-*` entries layout-mounted; every composition section binding such an entry is then refused `layout-mounted` by `check-candidate-bindings.js` (the refusal this leaf adds — the leaf's own `layout-mounted-refused` case proves the consequence path). Source: the map-generation step (`whole-skill-default.md` Step 7) emits maps from this contract's shape. Consequence today: a correctly-followed contract produces maps whose compositions halt at the finalize binding check. Hits criterion 1/3: the contract example teaches the marker on the component class the refusal targets. Fix: drop `"mount": "layout"` from the example's `comp-section-{root}` entry, or carry it on a named chrome key; the field row and Layout Mount Contract already teach the field.

**F2 — `typed-nav-rendering.md` line ~74 quotes the layout pattern with `<slot name="nav" />`.**
The "Slot Recipe" block still shows `pattern-layout-template.astro` owning `<slot name="nav" />`; the pattern now mounts `<Header />`/`<MobileNav />` inside its `<nav>` — the slot no longer exists and line ~97 of the same file (edited in this diff) now says "mount it in the base layout's `<header>`", leaving the file self-contradictory. Source: a dev-build-astro run reading the recipe emits a `slot="nav"` (or keeps a slot expectation when generating `Header.astro`) against a layout whose `<nav>` mounts `Header` directly — the generated header never renders. Consequence today: contradictory spec text teaching a deleted surface; same class of stale doc as `layouts.md:85` repaired in `cc2933ccf8`, missed here. Fix: update the quoted block to the mount shape, or quote without the slot.

## Nit findings

**N1 — Refusal reads `resolvedEntry.mount`, plan D2 reads `components[section.component].mount`.**
`check-candidate-bindings.js` ~544 computes `layoutMounted` on the image-variant-resolved entry; D2's lock reads the section component's own map entry. They diverge only when a `mount: "layout"` entry also carries `imageVariant` and the section sets `variant: image` — then the plan refuses and the implementation proceeds. Deferred: no real map/build shows a chrome entry carrying `imageVariant`; the schema permits it, so this is a plan-fidelity divergence without a reachable consequence today. Promotion evidence: a component map where a `mount: "layout"` entry also declares `imageVariant`, or a review decision that D2's literal read is the contract.

## Checked clean

- `check-candidate-bindings.js`: `mounted` joins every `mount === "layout"` map key; `composition.chrome` read deleted; refusal inside per-page `active` loop after `authorityError`, `continue`s, reports `<page> <consumer> layout-mounted <component> design-create-compositions`; runs in both modes (map read, not `--component-library`); atoms/binding/background untouched per D2.
- Proofs: `c1-layout-refused` 0, `c2-anchor-collision` 0, `c1-refusal-break` 1 (deliberate `mount === 'never'` flip → refusal + anchors + id-collision red; revert green), `c3-cheap` 0 — all on head, logs under `implementation/`.
- Fixtures: 8 rewritten cases keep identical expected lines; `layout-id-collision` expects per-member `id-collision site-nav`; 9 hooks maps + 3 composition-rules fixtures carry trailers; `Test-Change:` trailer list complete.
- Residue greps: no `Chrome Zone Fields`, `Define Chrome Zones`, `pageComposition`, `chrome zones`, or `slot="nav"` teaching left outside recordings/test fixtures (which keep `chrome`/slots by the leaf's lock). `_shared` `chrome` hits are the site-package template, unrelated.
- No `AREA.md` in the diff. No lesson lines touched. Report covers changed files, commands, commits, known limitations.

Doc-page check: changed-behavior docs (composition-validator Gate 12/13 paragraph, kit README layout entry, page-assembly item 4 + SECONDARY line, Phase 3C item 3) all updated to the mount-once rule; components contracts gained `mount` + Layout Mount Contract + popup `form_name` line citing `forms/formspark`/`site/quote`. F2 is the one stale line remaining.
