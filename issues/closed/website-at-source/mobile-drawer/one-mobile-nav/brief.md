# Brief: one-mobile-nav

## What

`dev-build-astro/kit/typed-mobile-nav-template.astro` ships the drawer Buffalo verified (`MobileNav.astro` and its `page.js` behavior): backdrop, transform slide from the right, Escape closes, focus trap and focus return, `aria-expanded`, scroll lock, reduced motion, nested `<details>` for sub-menus, and the `data-nav-panel-type` / `data-nav-panel-label` markers kept. `mobile.strategy` is deleted everywhere: the navigation spec type, shared-data-prepass "Mobile strategy match", the compositions contract "Mobile Strategy" lines, canonical-data-source fixtures, `.claude/workflow/scripts/run-extract-worker-reads-proof.ts`, the navigation example in `dev-build-astro/libraries/content-separation-patterns.md` and the accordion line in `libraries/typed-nav-rendering.md`. (B)

## Why

#846: the shipped mobile menu was the accordion default the operator rejected; the drawer was verified on Buffalo. A strategy switch with one verified branch keeps the rejected path as the default.

## Done-criteria

These are the door's criteria: seed decision #846 has no `Done when:` clause.

1. On a built fixture page at 360 px the menu button opens the drawer with a backdrop; Escape and the backdrop close it and return focus to the button; Tab stays inside the open drawer; `aria-expanded` follows the state; the body does not scroll while open. Proof: own Playwright test through the existing `dev-build-astro/test/mpa-navigation` setup, headless Chromium with trace on. (B,C)
2. No framework type, prose, fixture or script reads or writes `mobile.strategy`. Proof: `bun run hooks:typecheck` and `bun run skills:typecheck` pass after the field's removal from the type; the reviewing seat reads the removal list. (C)
3. Nav coverage still finds every panel by its `data-nav-panel-*` markers. Proof: the existing coverage checks that read those markers.
