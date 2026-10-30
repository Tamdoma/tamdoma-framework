# Final shape: output-signatures, A's autopilot pick 1a 2a 3a 4a (round 1)

Corrections beyond the round's base options are marked [added].

1. Next frozen renderer version (the next free number after 1.13.2 at merge):
   - Drop the four banner comments in `templates/styles.ts` `packageStylesheetLines`; package CSS stays verbatim with its own comments.
   - [added] `04-content/chrome.json` required for package renders: `site-dist.ts` `loadSiteInputs` halts naming the missing file; no English 404, derived-nav or "Menu" fallback in the new version. Frozen older versions keep their chromeless behaviour and tests.
   - 404 from `chrome.json` `not_found`: title = heading, meta description = body, body = body + `[return_link](/)`; [added] one shared 404 source used by `renderSitePackage` and `checkPackagePagesRender`; noindex, no canonical, empty schema graph kept.
   - Photo source and WebP derivative basenames from the sitemap page slug, [added] slug carried through `loadPhotos`, one basename in `copyPhotosToAssets`.
   - Share tags in `packageHead`: `og:image` = absolute URL of this page's first `hero-image`/`hero-background` photo (photos.json order), [added] with `og:image:width`, `og:image:height`, and `og:image:alt` when non-decorative; no `og:image` without a hero; `og:type` `website`, `og:site_name` = business name.
   - [added Q4] `copyPackageFonts` writes each family's licence under a family-scoped name (e.g. `<family>-LICENSE` from the `licence_path` parent segment) so every family's notice ships in dist and previews.
   - Unchanged: head order, robots.txt, loc-only sitemap, skip link, breadcrumbs incl. "Home" root, carriers, token names, 16-hex hashes, declared faces.
2. [added Q3] Host code `_shared/libraries/build-record.ts`: `currentBuildInputHashes` hashes `04-content/chrome.json` for package sites; `staleBuildInputs` skips `chrome` when the record holds EMPTY_SHA256 for a package site. Non-package behaviour unchanged.
3. Proposed split (one issue, two parallel leaves, no blocked-by): `package-output-signatures` (item 1, the renderer version freeze) and `package-chrome-freshness` (item 2, host code, can merge alone with its own tests; it already fixes nav-label staleness on current versions).

Off route: unused declared faces (package manifest owns them), twitter:card (consumers fall back to OG), breadcrumb root text (archetype-templates #504 owns home titling), preview 404 (preview emits none).
