# Brief: link-style-rule

## What

One rule `:where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class])` with `color: var(--role-link, currentColor)` and an underline sits in the mockup template (`design-create-mockup/kit/pattern-mockup-template.html`) and in one kit CSS file the build imports into `app.css` `@layer components` after `variant.css`, the way `dev-build-astro/kit/pattern-motion-styles.css` is imported; `dev-build-astro` `tailwind-setup.md` names the import. (B) The container list is named once and reused. `tailwind-integration-reference.md` stops teaching link underline removal. Per-component link restorations are deleted except `prose-a:text-role-link`. `test-verify/scripts/measure-text-contrast.ts` adds one finding: an `a[href]` inside those containers (classed included; buttons, `role="button"`, headings and whole-block links excluded) with no underline and under 3:1 against its block text fails.

## Why

#841: links in body copy looked like plain text. Tailwind preflight strips link styling, the framework restored it per component and taught removing underlines. One rule in the two templates removes the class; the existing contrast pass enforces the outside standard on every route.

## Done-criteria

These are the door's criteria: seed decision #841 has no `Done when:` clause.

1. An unclassed link in a paragraph takes the link color and an underline from the kit CSS file and from the mockup template, also when `variant.css` carries a bare `a { color: inherit; }`. Proof: own test over both files' selector and import order (0,1,1 against 0,0,1). (B)
2. `measure-text-contrast.ts` reports a body-copy link with no underline and under 3:1 against its text, and passes an underlined one and a button-styled link. Proof: own test, failing before the change.
3. No framework reference teaches removing link underlines, and the only per-component link class left is `prose-a:text-role-link`. Proof: model-choice form, the reviewing seat reads `tailwind-integration-reference.md`, `tailwind-setup.md` and the component patterns.
