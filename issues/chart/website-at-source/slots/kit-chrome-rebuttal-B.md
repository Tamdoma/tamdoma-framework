# kit-chrome rebuttal, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `BUF/` = Buffalo `website/src/`, `SPEC/` = Buffalo `.spec/workspaces/website/`.

## Misstatement

- M1 Offices. The merge tags `contact.offices[]` as (A,B,C). I proposed replacing `contact` with a top-level `offices[]`. That was wrong. `FW/dev-build-astro/kit/emdash/adapters.ts` `siteEntryToChrome` keeps only `header`, `footer`, `logo`, `contact`, so a fifth key is dropped. C's nesting stands.

## D1 chrome list home

I withdraw `_navigation-spec.json`. The component map is the earlier producer.

One condition. The map already holds a second page-membership list, the legacy `pageComposition`. After the Buffalo fix it still listed `comp-action-bar` on all 15 entries (`SPEC/deliverables/design/components/buffalo-exterminators/_component-map.json:1040-2718`). No `.ts`, `.js` or `.mjs` file outside fixtures reads `pageComposition`. Consequence: `mount: "layout"` beside it gives one file two answers. The leaf deletes `pageComposition` from `FW/design-create-components/kit/contracts.md` "Page Composition Schema (`pageComposition`) -- Legacy" or bars chrome ids from it.

## D2 address check

I withdraw "none". My argument covered the data only. A model-built footer can still render `offices[0]` alone, and I found no existing step that catches it. C's check stands if it compares against the shared parser's output and lives in an existing post-build script.

## D3 map embeds

I hold "out of the data".

- Buffalo's `map.src` is a pure function of name and address (`BUF/data/shared/footer.json:10-11`, `https://www.google.com/maps?q=<name, address>&z=15&output=embed`). Storing it in `offices[]` stores a derived value, against 1a.
- Seed #845 "Expected behavior" names offices and addresses only.
- Operator item 2 was a design request for one site. A footer that shows a map builds the URL from `address` in the component.

Consequence of C: every site's data carries map URLs and a CSP check, whether or not its design shows a map.

## D4 `mobile.strategy`

I hold "delete". C's branch is not the verified fix.

- `BUF/components/navigation/MobileNav.astro:10-15` has no `strategy` prop. `BUF/data/shared/navigation.json:221` still says `"accordion"` while the drawer ships. Nothing reads the field.
- The lock's words are the two decision bullets. "The drawer strategy ships a backdrop..." sits in the intake's "Expected behavior", marked "Unverified intake".
- `FW/dev-build-astro/kit/typed-mobile-nav-template.astro:63` defaults to `'accordion'`, and `FW/design-create-compositions/kit/contracts.md` "Mobile Strategy" calls accordion the default.

Consequence of C: a new walk on the default path ships the menu the operator rejected in item 14.

## D5 band

I hold O3.

Against O4 (geometry):
- It runs in `measure-text-contrast.ts` on built routes, after the build. The maker is the component library.
- It needs thresholds and a `full_bleed: true` opt-out that a model sets.
- Buffalo already breaks a padding threshold on purpose. `BUF/components/layout/SectionNote.astro:23` zeroes top padding after another note (`[[data-section=note]+&]:pt-0`).

Against O5 (kit container root):
- `FW/dev-build-astro/kit/pattern-section-container.astro` roots at a bare `<section data-section id class>` with no padding and no inset. A root-identity check passes a band-less section, so it does not stop the defect.
- It refuses the verified fix, which roots at a `div` (`BUF/components/layout/SectionLocalArea.astro:20`).

O3 consequence my notes left out: two sections sharing one band (Buffalo `AreaBand`, `BUF/pages/[...location].astro:297`) become one section with two blocks.

## D6 writer shapes

I hold "no new role, no detector gate".

- `detectShapeKind` (`FW/dev-build-astro/scripts/extract-template-family.ts:274-283`) is a regex chain: table separator, blockquote, headings ending in `?`, list markers, markdown links.
- The halt built on it was retired on purpose. Commit 15eb0f6c0a, "shape-gate retirement". The comment at `:751-753` says "No shape gate: a form mismatch is an agent finding, never a halt."
- O7 moves that detector into the contract and halts on it at two steps (`WRITER_SHAPE_UNCOVERED`, per-member `shape-mismatch`). That reverses 15eb0f6c0a.
- "Two or more non-question H3" is a count and text-match proxy for a structure choice. The brief bars that.
- The verified fix used no new role. `_component-map.json:914-917` declares `section-intro` and `body-prose`, and `SPEC/deliverables/design/compositions/buffalo-exterminators/templates/industry.json:95` binds `body-prose`.

C's maker is right and my notes missed it: stem sampling shows the components step one page per stem. A fix that keeps the retirement: print the existing block-shape labels for every member of a stem as input to the components worker, as evidence and never a halt.

## D7 link selector

I withdraw "all of `main`". Unclassed card title links (the taught default in `FW/design-create-components/kit/contracts.md` "Content Shape Coverage Contract", card navigation line) would be restyled.

Two conditions on O9:

- C1 The CSS selector list and O10's block list are one named list. Buffalo's rule covered `p`, `td` and one card class (`BUF/styles/variant.css:38`), while its check covered seven tags (`c1-dom-census.ts:309`).
- C2 "Placed after the `variant.css` import" must name the layer. The rule goes in `@layer components` after that import. Unlayered, it outranks the utilities layer, so parent `[&_a]:` utilities lose (`FW/dev-build-astro/libraries/tailwind-integration-reference.md` "Cascade Layers"). My own `@layer base` placement was wrong, since `variant.css` loads as `layer(components)`. `tailwind-setup.md` step 2 says global element selectors "MUST be inside `@layer base`". The leaf amends that line, or removes the carried `a { color: inherit; }`, which repeats Tailwind preflight.
