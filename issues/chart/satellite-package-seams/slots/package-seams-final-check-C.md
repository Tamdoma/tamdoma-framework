# Final-shape check, slot C: package-seams (round 1)

Checked against live source on 2026-10-29. Seven findings. No pick reopened except F3, on new evidence stated there.

## F1. Q1 line misses the third caller of `packageMenuHtml`

Line: "`packageMenuHtml` renders the escaped `menu_label` at both call sites (build and `checkPackagePagesRender`)". A signature change also hits `dev-render-satellite/test/package-menu.test.ts`, which imports and calls `packageMenuHtml([...])` with one argument to build its browser fixture. The Taken line never states the new signature, so where the label enters is a guess.

Evidence: `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` `packageMenuHtml` and its two internal calls; `.claude/skills/dev-render-satellite/test/package-menu.test.ts` top-level `navHtml` call. Read 2026-10-29.

Replacement text: "`packageMenuHtml(nav, menuLabel)` gains a second parameter and renders `esc(menuLabel)`; both internal call sites pass `loaded.chrome?.menu_label ?? "Menu"`; `test/package-menu.test.ts` passes `"Menu"`."

## F2. Q2 line: the named selector is neither scoped to photo sections nor low-specificity

Line: "the photo `section[data-section]` gets cover sizing, position and padding … low-specificity … package rules win by source order". Two problems. First, `section[data-section]` also matches any package-authored section carrying `data-section`; the renderer photo section is the only emitter that pairs it with an inline `style` (`render-page.ts` `bodyWithPhotos`), as #472's own title states the wrapper. Second, source order only breaks specificity ties: `section[data-section]` beats a package rule written as a single class or element selector, so "package rules win by source order" is false for those packages.

Evidence: `.claude/skills/dev-render-satellite/scripts/render-page.ts` `bodyWithPhotos` (emits `data-section` plus inline `background-image` style together); `.claude/skills/dev-render-satellite/templates/styles.ts` `packageStylesheetLines` (renderer rules first, package stylesheet appended after). Read 2026-10-29.

Replacement text: "the default is `:where(section[data-section][style])` for cover sizing, position and padding, so it is scoped to renderer photo sections and zero-specificity; any package rule beats it."

## F3. Q3 line: dropping photo-gate's `commitPackageFavicon` orphans the preview's favicon reference

Line: "package-era sites with a package keep `prepareSiteDist` previews and drop the `commitPackageFavicon` call (build owns it)". New evidence against the parenthetical: the two commits write different directories. Photo-gate commits with `distDir` = `06-images`, producing the `06-images/favicon.png` that prepare-mode preview pages reference as `../favicon.png`. The build commits with `distDir` = `07-build/dist`, and the build's own preview copy goes to `07-build/preview/favicon.png`. Nobody writes `06-images/favicon.png` after the drop, so every prepare preview references a missing file, and the existing photo-gate test contract (preview PNG sha equals the favicon record's `png_sha256`) breaks without being named.

Evidence: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` package-site branch (`commitPackageFavicon` with `distDir` under `06-images`); `site-package-render.ts` prepare branch (`faviconHref: "../favicon.png"`, pages written flat into the preview dir) and build branch (copies `distDir/favicon.png` to `07-build/preview/`); `render-sites.ts` `commitPackageFavicon` calls with `distDir: out.distDir` / `partial.distDir`; `favicon-assign.ts` `commitPackageFavicon` (writes the record and `<distDir>/favicon.png`); `test/photo-gate.test.ts` header-mark test (reads `06-images/favicon.png`, matches record sha). Read 2026-10-29.

Replacement text: "package-era sites with a package keep `prepareSiteDist` previews and the `commitPackageFavicon` call (photo-gate writes `06-images/favicon.png` for the preview's `../favicon.png`; the build's commit writes `07-build/dist/favicon.png`; the record write is idempotent)."

## F4. Q3 line: `planFavicons` exclusion location is a guess, and the build caller has the same defect

Line: "`planFavicons` input excludes package-era sites". Inside `favicon-assign.ts`, or in photo-gate's `targets` map? The choice matters: `render-sites.ts` also calls `planFavicons` with all targets, before its site-package pre-pass, so a package-less 1.12+ site at build hits the same catalog planning (and possible exhaustion) before halting `SITE_PACKAGE_MISSING`. Filtering only photo-gate's input leaves that caller with the class B found. `favicon-assign.ts` already imports `versionLt` from `render-sites.ts`, and `variant-assignment.ts` `ensureNetworkAssignments` excludes by version inside the shared function, which is the precedent B cited.

Evidence: `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` `planFavicons` (`faviconTargets` filter by `FAVICON_MIN_VERSION` and `hasSitePackage`; imports from `render-sites.ts`); `render-sites.ts` `planFavicons` call ahead of the pre-passes in `renderSites`; `variant-assignment.ts` `ensureNetworkAssignments` version filter. Read 2026-10-29.

Replacement text: "in `favicon-assign.ts` `planFavicons`, catalog eligibility also requires the resolved version to be below `PACKAGE_MIN_RENDERER` (imported from `render-sites.ts` with `versionLt`), so both the photo-gate and build callers exclude package-era sites; neither caller's `targets` map changes."

## F5. Q4 line: "the existing route normalization" does not exist for hrefs, and traversal intermediates are unstated

Line: "same-site anchors resolved against each source route and normalized with the existing route normalization become edges; traversal from home". `pageRoute` in `satellite-vocabulary.ts` is identity plus a leading-slash check; `distRoute` maps files to routes. Nothing normalizes an href. Left open: absolute client-site URLs whose pathname equals a satellite route (the `client_link` anchor to the client's `/contact/` must not become an edge to the satellite contact page), fragments, query strings, trailing-slash exactness, and whether traversal may pass through `noindex` routes and the generated 404 present in `htmlByRoute`.

Evidence: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` `pageRoute`, `distRoute`; `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` `evaluateClientLinkPlan` (anchor extraction, `pageRoute`-keyed `htmlByRoute`); `site-package-render.ts` `checkPackagePagesRender` (adds the `/404` source to `htmlByRoute`). Read 2026-10-29.

Replacement text: "an anchor becomes an edge when `new URL(href, 'https://site.invalid' + sourceRoute)` keeps host `site.invalid` and its pathname exactly equals a `pageRoute` key (sitemap `url_path` values carry their trailing slash; fragment and query fall away with `pathname`); traversal starts at `/` and walks every route present in `htmlByRoute`, including `noindex` routes and the generated 404 as intermediates; the reach requirement applies only to the stated target set."

## F6. Q4 line: the chrome-copy instruction states the deleted rule twice, not on one line

Line: "Delete the markdown section-root check in `verify-network.ts` and its line in `chrome-copy-instruction.md`". The instruction carries it in the selection-contract bullet ("A section root left out of `nav_routes` must be reachable from the home page body…") and again in the enforcement paragraph ("verify additionally flags a section root omitted from `nav_routes` that the home page never links"). Deleting one leaves the doc claiming a verify behaviour that no longer exists, in the file that declares itself the single source of the chrome writing rule.

Evidence: `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` selection-contract section and final enforcement paragraph. Read 2026-10-29.

Replacement text: "Delete the markdown section-root check in `verify-network.ts`, the selection-contract bullet that states it in `chrome-copy-instruction.md`, and the 'verify additionally flags…' clause in that file's enforcement paragraph."

## F7. Q5 line: the version bump has a hardcoded-text consumer

Line: "one leaf makes Q1 and Q2 and freezes once as patch `1.13.1` (`RENDERER_VERSION` bump, `freeze-renderer.ts`, expectations)". `dev-render-satellite/SKILL.md` states "New sites use 1.13.0." as prose. After the bump that line is false in the skill's own entry document, and nothing in the freeze script rewrites it (`freeze-renderer.ts` bundles the version dir and re-records expectations only).

Evidence: `.claude/skills/dev-render-satellite/SKILL.md` renderer section; `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` header and freeze steps. Read 2026-10-29.

Replacement text: add to the Q5 parenthesis: "`dev-render-satellite/SKILL.md` 'New sites use 1.13.0.' becomes 1.13.1".
