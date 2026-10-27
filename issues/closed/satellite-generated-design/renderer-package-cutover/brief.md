# Brief: renderer-package-cutover

## What

A new frozen `dev-render-satellite` version (1.12.0) renders every satellite page from the site's design package: the model-written chrome on every page, the page-kind template for each page with bindings filled, the model logo in the header, a favicon derived from the package mark, package fonts with weight and style and a first-screen preload, and the contact form with no action. Pool profiles, slot modules, variant assignment, the chrome plan, profile fonts, header offset measurements and the logo and favicon catalogs leave the 1.12.0 path. Host code that pinned pooled sites need to rebuild stays, and runs only for versions below 1.12.0. (B,C) Frozen pooled versions stay for already-built sites only, and a new or redesigned site that resolves a pooled version is refused.

Consumes from site-design-contract: `site-design.ts` (`parseSitePackage`, `validateSitePackage`, the token key set, the palette-to-tokens function, `sitePackageHash`), the `check-site-design.ts` CLI and the two hand-written fixture packages.

## Why

Sites built today share 16 profiles and 18 slot modules, and several slot variants render alike, so header, menu, footer, logo and favicon repeat across a network (#399, #403, #405, #406, #407, #415). Only the homepage body is designed; inner pages and chrome stay pooled. The one-preload rule leaves heading and bold faces late and fails the Lighthouse layout-shift floor (#396).

## Done-criteria

1. The committed light and dark-only fixture packages from `site-design-contract` render through the frozen 1.12.0 bundle: every page kind the fixture sitemap uses shows its own template, every page shows the package chrome, the header shows the package logo in a box sized from the logo's `viewBox` before it loads, so it shifts nothing (#416 class) (C), and the dist favicon files are rasterised from `mark.svg`, with no catalog favicon planned or committed for a package site. (C)
2. The built site passes the existing satellite audit, including the Lighthouse floor, with preload links for exactly the faces the package marks as first-screen, and the design phase then closes for each fixture site. This is the first full unpaid real path. (B)
3. The built phone menu opens and closes natively, Escape closes it and returns focus to its toggle, and focus leaving it closes it, under package markup that differs from the pooled menu.
4. A built contact page holds one `<form>` with the package's named fields and no `action` attribute.
5. A topic hub page lists every sitemap child with its title and link, and shows a summary, image or date only where verified data for that child exists.
6. A new or redesigned site pinned to a pooled version (below 1.12.0) halts with a named refusal before rendering; an already-built pooled site still rebuilds through its frozen bundle unchanged.
7. The fixture packages build through 1.12.0 with no `profiles.json`, `modules.json`, `header-measurements.json`, `variant-assignment.json`, `chrome-plan.json`, catalog favicon or catalog logo in the site or the 1.12.0 bundle, and freezing 1.12.0 copies none of them. (B,C)
8. The save check from `site-design-contract` also renders the package's pages through the same 1.12.0 render function the build uses, so a package that passes the save check cannot fail the build for a design reason.
9. A package site's build record holds the package hash as its design input, so changing any declared package file makes the build stale. Pinned pooled sites keep their current record fields. (B,C)
10. The spine registers `chain-per-site-site-render` (script, real) and deletes `chain-per-site-homepage-render` and its recordings.
