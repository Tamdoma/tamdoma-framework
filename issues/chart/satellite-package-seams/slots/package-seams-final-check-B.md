# Package seams final-shape check, Slot B

Three implementation gaps. Evidence: live source, 2026-10-29, HEAD `4561e7959c`. No picks reopened.

## B-F1. Q3 drops a producer but retains its preview consumer

**Taken line:** “package-era sites with a package keep `prepareSiteDist` previews and drop the `commitPackageFavicon` call”.

**Evidence:** `dev-render-satellite/scripts/site-package-render.ts::renderSitePackage` passes `faviconHref: "../favicon.png"` for photo previews. `packageHead` emits that link unconditionally. `favicon-assign.ts::commitPackageFavicon` currently produces `06-images/favicon.png`; removing its photo-gate call leaves a missing file on fresh package previews, or an old file after a mark changes. Final build writes its PNG under dist, so that later call does not repair the photo-preview reference.

**Exact replacement:** “Package-era sites with a package keep `prepareSiteDist` previews and drop photo-gate's `commitPackageFavicon` call. Those photo previews omit the favicon link, since this path no longer produces its PNG. Final build continues to emit its favicon link and commit its PNG/record unchanged. Existing preview PNGs are not treated as current output.”

## B-F2. Q3 omits the Procedure consumer

**Taken line:** “`subroutines/phases/photo-gate.md` placement and Output text: preview where a package exists, markdown and target catalog otherwise.”

**Evidence:** `dev-render-satellite/subroutines/phases/photo-gate.md`, “Procedure”, step 2, promises variant assignments for every affected site, frozen prepare for every site, and favicon planning/commit for every renderer >=1.7.0. Updating only placement and Output leaves the instructions that drive the phase contradicting the new branches. Pooled sites also still have previews, despite having no package.

**Exact replacement:** “Update `subroutines/phases/photo-gate.md` Procedure step 2, Placement agent instructions and Output together: pooled sites retain frozen previews, assignments and eligible catalog favicon outputs; package-era sites with a package receive package previews without photo-gate favicon outputs; package-era sites without a package receive no preview or rendering artifacts. Collection folders/request and validated `photos.json` apply to every case. Placement inspects a freshly generated preview on either renderable path and uses markdown plus the target catalog on the package-less package-era path.”

## B-F3. Q4 names normalization that the existing helpers do not provide

**Taken line:** “same-site anchors resolved against each source route and normalized with the existing route normalization become edges”.

**Evidence:** `workspaces/seo/satellite-network/lib/satellite-vocabulary.ts::pageRoute` validates the leading slash and returns the string unchanged. `distRoute` converts filesystem paths, not anchor URLs. Neither normalizes an anchor's trailing slash, query or fragment. `dev-render-satellite/scripts/site-dist.ts::distRoutePath` emits directory index files. `checkPackagePagesRender` renders with a synthetic `https://<siteId>.check` origin, while audit reads production HTML. The evaluator's base-origin input and URL-to-route matching must therefore be explicit, rather than left to unrelated helpers.

**Exact replacement:** “The evaluator receives the rendered site's base URL from its adapter. Resolve each anchor against that base and the source page route, reject non-HTTP(S) and different-origin targets, and use the resolved pathname for graph matching. Normalize sitemap routes, HTML-map keys and target paths consistently: preserve `/`, remove a terminal directory `index.html` and non-root trailing slash, and ignore query/fragment. `pageRoute` and `distRoute` remain the adapters' route-key helpers, not anchor normalizers. Save check uses its rendered check origin; audit uses the built homepage's canonical origin. Cover relative links, `/contact` versus `/contact/`, query/fragment variants and an external URL with the same pathname.”
