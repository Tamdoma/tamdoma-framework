# Renderer output signatures

## Question

### Q1 · Which renderer-owned output does the next renderer version change, and how?

Every package-rendered site on renderer 1.13.2 ships the same renderer-owned items (#503). Current source in `.claude/skills/dev-render-satellite/`: the four banner comments in `templates/styles.ts` `packageStylesheetLines` (one says "satellite design tokens"); the 404 page with hardcoded English title, description and body in `scripts/site-package-render.ts` `renderSitePackage` (dist and preview paths) while each site's `04-content/chrome.json` already carries `not_found.{heading,body,return_link}` (parsed by `_shared/libraries/chrome-copy.ts` `parseChromeJson`, variety-checked by `test-audit-satellite-network/scripts/chrome-repeat.ts`, loaded as optional `loaded.chrome` in `scripts/site-dist.ts`); photo assets named from the source basename `photo` (`site-dist.ts` `copyPhotosToAssets` via `copyHashedAsset`), so every page photo on every site is `photo.<hash>.<ext>` / `photo-<w>w.<hash>.webp`; and the standard-shaped items (head order in `packageHead`, `robots.txt`, loc-only `sitemap.xml`, skip link, breadcrumbs, `text-role-*` carriers, token variable names, 16-hex asset hashes, the package font licence, the package-declared font faces). Candidates:

- 1a: remove renderer-only text and reuse per-site data: drop the banner comments; build the 404 from `chrome.json` `not_found`; name photo assets from the page slug; leave the standard-shaped items unchanged.
- 1b: 1a plus a per-site seed that varies head order, carrier class and token names, and the asset name/hash format.
- 1c: a post-render step that rewrites dist per site (the legacy `per-site-dom-anonymize` idea).

### Q2 · What do the share tags (`og:*`) say on each page?

`packageHead` sets `og:image` to `<siteUrl>/favicon.png` on every page (the favicon is linked at 96x96) and emits no `og:type` or `og:site_name`. Candidates:

- 2a: `og:image` is the page's first placed hero photo as an absolute URL when the page has one, otherwise no `og:image`; add `og:type` `website` and `og:site_name` = business name.
- 2b: hero photo when present, else the favicon as today; no new tags.
- 2c: leave the share tags as they are.

### Carries

- Intake: issues/chart/renderer-output-signatures/INTAKE.md (#503, operator words).
- Opening map (issues/chart/design-prep-reruns/slots/map-merged.md and rebuttals): #503 confirmed at source (A,B,C); remove over vary, keep robots/sitemap/head standard, no post-render anonymize step, carrier classes stay (B,C); per-site 404 copy exists in chrome.json and the package renderer ignores it (C); `audit-core.ts` `structuralHash` hashes tags, so class/comment changes do not move it (B); font licence is a required notice (B); pinned sites keep their output, so the outcome is stated per renderer version (C). Rejected at the split: a global sameness census (B rebuttal B1); each chart adds a narrow measure only where no check exists (C rebuttal R6).
- Frozen renderers: `freeze-renderer.ts` freezes the source into `renderers/<RENDERER_VERSION>/` and re-records `test/fixtures/renderer-expectations/<version>.json`; `RENDERER_VERSION` is 1.13.2 and `PACKAGE_MIN_RENDERER` 1.12.0 in `scripts/render-sites.ts`.
- Cross-chart sequencing: satellite-answer-attribution (leaf local-qa-answer-attribution) and satellite-nav-contract (leaf package-desktop-nav) each also cut a renderer version after 1.13.2; whichever merges later re-freezes at the next number (sequencing, not blocked-by). Off route there already: desktop nav form (#500).
- Autopilot values for A's pick: simplicity, function over form, removing over adding, systems thinking, speed and price.

### Q3 · Does a chrome.json edit make a package build stale? (added after rebuttals)

`_shared/libraries/build-record.ts` `currentBuildInputHashes` pins the `chrome` slot to EMPTY_SHA256 for package sites. 3a: restore hashing, and `staleBuildInputs` treats a recorded EMPTY `chrome` on a package site as not recorded. 3b: restore with no migration rule. 3c: leave.

### Q4 · Is the font licence collision fixed in this version? (added after rebuttals)

`fetch-font.ts` writes `fonts/<family>/LICENSE`; `copyPackageFonts` copies each to `<assets>/fonts/<basename>`, so the second family's licence overwrites the first. 4a: family-scoped licence names in this version. 4b: separate work.

## Findings

Notes: slots/output-signatures-{A,B,C}.md, merged slots/output-signatures-merged.md, rebuttals slots/output-signatures-rebuttal-{B,C}.md.

- Q1: 1a (A,B,C). chrome.json required in the new version, halt in `site-dist.ts` `loadSiteInputs` (B,C); normal flow already has it (`verify-network.ts` `checkChrome` halts on missing file, C; `homepage-design-render.ts` reads it unconditionally, A). 404 mapping from frozen `renderers/1.11.0` `render404`: title = heading, meta = body, body = body + `[return_link](/)` (C). One shared 404 source for `renderSitePackage` and `checkPackagePagesRender`; preview loops emit no 404 (B,C). Photo slug carried through `loadPhotos`, one basename for source and derivatives in `copyPhotosToAssets` (B,C). `site-dist-photos.test.ts` asserts source basenames and must follow (B). Audit `chrome-repeat.ts` skips package sites; write-time `verify-network.ts` checks package chrome repeats (B,C).
- Research: Google image SEO (updated 2026-03-02): descriptive filenames, light signal (A,B,C). Google sitemap docs: lastmod only when accurate (B,C). SIL OFL 1.1: copies carry the licence (B,C).
- Q2: 2a (A,B,C); `og:image:width/height/alt` from `PlacedPhoto` (C rebuttal D4; Meta best practices, ogp.me). Hero filter as `heroFigures` (`hero-image`, `hero-background`) within this page (B).
- Q3: bare restore makes every existing package record with chrome.json stale, and approval (`resolve-gate.ts` SATELLITE_APPROVAL_BUILD_INPUTS_STALE), deploy preflight (STALE_BUILD_DETECTED) and snapshot rebuild (SNAPSHOT_SOURCE_CHANGED) halt; recorded-EMPTY as not recorded mirrors `parseBuildRecord` for absent keys (C rebuttal D1). B rebuttal B1: accept a one-time rebuild instead.
- Q4: collision confirmed (B,C); in this freeze (C D2) vs separate (B B4).
- Breadcrumb root "Home": home display_title (B B3) vs leave (C D3: 'Home' from generate-sitemap.ts, business_name from network-plan.ts; home titling is archetype-templates #504).

## Taken

A's pick under autopilot (2026-10-29), not operator words: **1a 2a 3a 4a**.

- Q1 · 1a. In the next frozen renderer version: drop the four banner comments in `packageStylesheetLines` (package CSS stays verbatim); `chrome.json` is required for package renders and `loadSiteInputs` halts naming the missing file (no English, derived-nav or "Menu" fallback in the new version); the 404 is built from `not_found` (title = heading, meta description = body, body = body + `[return_link](/)`) by one shared source used by `renderSitePackage` and `checkPackagePagesRender`; photo source and WebP derivative basenames come from the sitemap page slug. Unchanged: head order, robots.txt, loc-only sitemap, skip link, breadcrumbs including the "Home" root, carriers, token names, 16-hex hashes, declared faces. Reason: each change removes a fixed string or reads per-site data that already exists, with no seed and no check rewrite. Rejected: 1b (breaks package CSS and checks, still a recognizable format), 1c (dist written after checks).
- Q2 · 2a. `og:image` = absolute URL of this page's first `hero-image`/`hero-background` photo in photos.json order, with `og:image:width`, `og:image:height`, and `og:image:alt` when the photo is non-decorative; no `og:image` without a hero; `og:type` `website` and `og:site_name` = business name on every page. Reason: the favicon represents no page and is below share minimums. Rejected: 2b (favicon kept on hero-less pages), 2c.
- Q3 · 3a. `currentBuildInputHashes` hashes `04-content/chrome.json` for package sites; `staleBuildInputs` skips `chrome` when the record holds EMPTY_SHA256 for a package site. Reason: the new 404 and the existing nav read chrome.json, so edits must invalidate the build, without making every existing network fail approval and deploy. Rejected: 3b (mass false-stale), 3c (chrome edits ship stale).
- Q4 · 4a. `copyPackageFonts` writes each family's licence under a family-scoped name so every family's notice ships. Reason: a required notice is lost today and the freeze is already paid. Rejected: 4b.
- Standing dissent: B, the breadcrumb root from the home display title (B3); B, the licence fix as separate work (B4); B, a bare restore with a one-time rebuild instead of the migration rule (B1).

### Correction 2026-10-29 (A, after the focused final-shape check: slots/output-signatures-final-shape.md, -final-check-{B,C}.md)

- Q4 licence naming (B F2, C F2): each declared licence is copied to `<out>/` + its package-relative `licence_path` (for example `fonts/OFL.txt` stays `fonts/OFL.txt`, `fonts/Inter/LICENSE` becomes `fonts/Inter/LICENSE`), the same mapping for dist and both preview copies; identical paths share one output, different paths never collide. This replaces the parent-segment example.
- Q3 claim narrowed (B F1): existing package records holding EMPTY_SHA256 for `chrome` stay exempt until their next build; every build from then records the real hash, and a chrome.json edit after that build makes it stale. The renderer leaf does not claim that existing builds invalidate on a 404 copy edit. B keeps the dissent for a bare restore with a one-time rebuild.
- Q1 tests (C F1): current-version tests that render through source or the newly frozen bundle without chrome.json (`package-freeze.test.ts` recordless test, `site-dist-frontmatter.test.ts`, `site-dist-client-link.test.ts`) gain a valid canned `chrome.json` and keep their intent; the recordless test drops only its chrome.json removal. Tests pinned to a frozen older version (`menu-photo-release.test.ts` at 1.13.1) stay unchanged.

### Correction 2026-10-29, second (A, after the leaf review: slots/leaf-review-B.md F1-F3; slots/leaf-review-C.md none)

- 404 text (B F1): the shared 404 source encodes `heading`, `body` and `return_link` as literal text, so Markdown in chrome copy can never add links or markup; the link to `/` always carries exactly `return_link` as its label. This replaces "no escaping machinery".
- Freshness limit (B F2): a package record holding EMPTY_SHA256 for `chrome`, written before the change or by any build without chrome.json, is exempt from chrome staleness until the next build that has chrome.json. The freshness leaf does not rely on the renderer leaf's chrome.json requirement.
- Licence namespace (B F3): the package validator (`site-design.ts` `parseFont`) refuses a `licence_path` outside `fonts/` or one whose output path equals a copied font file's output path; licences are copied to `<out>/` + `licence_path`, so they can never overwrite `preview.css`, `tokens.css`, the stylesheet or a font file. Every known layout (`fonts/<family>/LICENSE` from `fetch-font.ts`, `fonts/OFL.txt` in fixtures) passes.
