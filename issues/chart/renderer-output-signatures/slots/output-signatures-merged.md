# Merged notes: output-signatures (A, B, C)

## Q1 · renderer-owned output
- 1a (A,B,C): drop the four banner comments (`styles.ts` `packageStylesheetLines`); 404 from `chrome.json` `not_found` with the pooled mapping already frozen in `renderers/1.11.0` `render404`: title = heading, meta description = body, body = body + `[return_link](/)` (C); photo asset basenames from the sitemap page slug for the source and every WebP derivative, one basename in `copyPhotosToAssets`, slug carried through `loadPhotos` because `PlacedPhoto.page` is a URL path and home's would be empty (B,C). Keep head order, robots.txt, loc-only sitemap, skip link, breadcrumbs, carriers, token names, 16-hex hashes, licence notice, declared faces, package CSS verbatim with its own comments (A,B,C). Cost: one frozen version, new expectations file; pinned sites unchanged until upgrade.
- 1b rejected (A,B,C): renames break package CSS (token vars), contrast-core (text-role) and measures; seeded output is still a recognizable format; head-order shuffles risk charset/preload order.
- 1c rejected (A,B,C): second writer of dist after checks measured it.
- chrome.json required in the next version (B,C; A pitfall): halt at `site-dist.ts` `loadSiteInputs` naming the missing file; no English fallback. Today optional and documented (`dev-render-satellite/SKILL.md:72`, tests `menu-photo-release.test.ts:274`, `package-freeze.test.ts:93`, both on frozen versions). Also removes the derived-nav and "Menu" fallbacks (C). Normal flow already has it: `write-satellite-content` `verify-network.ts` `checkChrome` halts on a missing file (C), and `homepage-design-render.ts` reads `04-content/chrome.json` unconditionally (A, inspected), so content precedes design. Alternative: keep chromeless English and scope the outcome to sites with chrome.json (B,C).
- One shared 404 source for `renderSitePackage` and the save check `checkPackagePagesRender`; the preview loops emit no 404 (B,C; corrects the fork's "preview" wording).
- Build freshness (B): `_shared/libraries/build-record.ts` pins the `chrome` slot to EMPTY_SHA256 for package sites, so a chrome-only edit leaves the build fresh (B probe: both hashes unchanged). Restore hashing in that existing slot.
- Coverage correction (B,C): audit `chrome-repeat.ts` skips package sites; package chrome variety is checked at write time by `verify-network.ts`; rendered review excludes `not_found` (`prepare-rendered-review.ts:385`) (C).
- Evidence: Google image SEO (better-than-training, updated 2026-03-02, read 2026-10-29): short descriptive filenames, "very light clues" (A,B,C). Google sitemap docs: lastmod only when accurate, so loc-only stays (B,C). SIL OFL 1.1: copies carry the licence, so the notice stays (B,C).
- Existing readers (B,C): no test asserts banner texts, package 404 copy, og tags or photo basenames; `site-dist-photos.test.ts` asserts source basenames (`hero.*`, `drain.*`, `wall.*`, `small.*`, `<base>-<w>w`) and must follow the new naming (B); `record-expectations.ts` whole-dist hashes re-record at freeze (B,C); `audit-core.ts` `structuralHash` hashes tags only (B,C).
- Other identical public strings found: breadcrumb root "Home" (`packageBreadcrumbs`): B sources it from the home page `display_title`, C leaves it (conventional wording; home titling belongs to archetype-templates #504). `aria-label="Breadcrumb"`, "Skip to content", the menu script, `site.*.css`/`logo.*.svg`/`favicon.png` names: leave (B,C).
- Licence collision (C R4): `fetch-font.ts` writes `fonts/<family>/LICENSE`; `copyPackageFonts` copies each to `dist/assets/fonts/LICENSE`, so with two families the second overwrites the first and one required notice is lost today. C lists it as an unasked question, not in the pick.
- Unused declared faces (C U3, B O3): off route; the package manifest owns the face set.

## Q2 · share tags
- 2a (A,B,C): `og:image` = absolute URL of the first photo of this page whose placement is `hero-image` or `hero-background` (the `heroFigures` filter, photos.json order), else no `og:image`; add `og:type` `website` and `og:site_name` = business name. `packageHead` needs the page's photos passed in (C).
- Add `og:image:width`/`og:image:height` from `PlacedPhoto`, and `og:image:alt` when the photo is non-decorative (C). A, B did not propose.
- 2b, 2c rejected (A,B,C): 96x96 favicon (`favicon-assign.ts`) represents no page and is below share minimums; Google image SEO advises against generic logos in og:image (B).
- Evidence: ogp.me (read 2026-10-29): og:title, og:type, og:image, og:url required; og:site_name optional (A,B,C). Meta: A read the images page (min 200x200, recommended 1200x630); C read best practices (>=600px wide, set width/height); B got HTTP 429.
- Pitfalls: another page's hero or an inline photo chosen (B): select within this page's placed photos and the two hero kinds; test with a hero, a competing inline photo, another page's hero and no hero (B). Preview and save-check renders run photo-free, so share tags are asserted on dist only (C). Hero under 600px: emit anyway with true size; no size gate (C). Absolute URL via siteUrl (A,B,C).
- Not asked: twitter:card (C U4): none today; consumers fall back to OG. Hero-less pages lose an image card (B,C): accepted limit.

## Where slots differ
1. Breadcrumb "Home": home display_title (B) vs leave (C); A had not raised it.
2. og:image width/height/alt: add (C) vs not raised (A,B).
3. Licence collision fix: in this leaf or not (C raised, no pick).
4. chrome freshness slot restore (B): A and C did not raise; open whether restoring it marks every existing package build stale on upgrade-free networks.
