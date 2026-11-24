# Brief: photos-render-as-supplied

## What

`validateSitePackage` (`_shared/libraries/site-design.ts`) gains one rule `SITE_PACKAGE_PHOTO_PIXELS` over the three sources `checkPackageCssContent` already walks (`site.css`, `<style>` blocks, `style` attributes in chrome and templates), from one shared source list. Property names are unescaped, lowercased and stripped of `-webkit-`. `filter` passes only `none` or a list of `drop-shadow()`; `backdrop-filter` only `none` or `blur()`; `mix-blend-mode` and `background-blend-mode` only `normal`; `var()` and the global keywords `initial`, `unset`, `revert` in any of them refuse (B). `sitePackageRules` gains one line: photos render as supplied, the package frames them (crop, shape, size, position) and never changes their pixels. `rendered-satellite-variety.md` Step 3 redefines `imagery` as how photos are framed and placed plus the site's own artwork (logo, mark), excluding photo subject, colour and tone. The rule is not added to the `--network` gate.

## Why

#857: a variety review asked the designer to make two sites' photos read differently; CSS is the designer's only lever, so the repair greyed the operator's photos with `filter: grayscale(1) contrast(1.08)` and every check passed. Approval is recorded on photo bytes, so no check could see it. Taking pixel changes out of package CSS and out of the request leaves photo look with the photo step.

## Done-criteria

1. A package with `figure img { filter: grayscale(1) contrast(1.08) }` is refused at save with `SITE_PACKAGE_PHOTO_PIXELS`. Proof: own test, failing before the change.
2. Each refused property is refused in each of the three sources, including a `-webkit-` prefixed name, an escaped name and a `var()` value. Proof: own tests.
3. `filter: none`, `filter: drop-shadow(...)`, `backdrop-filter: none`, `backdrop-filter: blur(...)` and `normal` blend modes pass. Proof: own tests. (B,C)
4. The package rules text carries the photo rule once. Proof: existing rules-context tests green.
5. The variety unit's `imagery` aspect asks for framing, placement and artwork only; committed `variety-findings.json` files stay schema-valid. Proof: the diff and existing tests. The new wording's effect on a reviewing model is unproven (a paid variety review).
6. `--network` checks and the gate's other callers report nothing new for an existing package holding a refused property. Proof: the diff.
7. No committed fixture package changes and no paid recording changes. Proof: the diff.
