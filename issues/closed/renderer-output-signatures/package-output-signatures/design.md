# Design: package-output-signatures

## Binding decisions, verbatim

Source: `issues/chart/renderer-output-signatures/forks/output-signatures.md`, section Taken and its two Corrections (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. Q3 and the freshness lines of the Corrections belong to leaf `package-chrome-freshness`; this leaf excludes them and does not claim that an existing build turns stale on a 404 copy edit.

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

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation here: no model, browser or outside stage. Every criterion is proven by deterministic render and save-check runs in the existing suites (`dev-render-satellite/test/`, `_shared/scripts/check-site-design.test.ts`) under the destination's `checks` (`bun run framework:verify:cheap`). The licence collision is a bug fix, so its test fails on the current `copyPackageFonts` first; the other items are new behaviour and each shows one deliberate break turning its test red. Tests assert the property (no banner text, every emitted asset referenced and present, both licences present), never a hand-copied list of another file's entries. Current-version tests that render without chrome.json gain a valid canned `chrome.json` and keep their intent (`package-freeze.test.ts` recordless test drops only its chrome.json removal; `site-dist-frontmatter.test.ts` `makeSite`; `site-dist-client-link.test.ts` `makeSiteRoot`); `site-dist-photos.test.ts` basename assertions follow the slug naming; tests pinned to an older frozen version (`menu-photo-release.test.ts` at 1.13.1) stay unchanged.

## Leaf architecture

Owned surfaces (under `.claude/skills/`):

- `dev-render-satellite/templates/styles.ts` `packageStylesheetLines`: banner lines removed.
- `dev-render-satellite/scripts/site-dist.ts` `loadSiteInputs`: chrome.json required; `SiteInputs.chrome` becomes non-optional for its callers (`site-package-render.ts` `renderSitePackage`, `checkPackagePagesRender`, `packageNav`, the two `menu_label` reads). `loadPhotos` carries the page slug; `copyPhotosToAssets` uses one basename from it for the source and every derivative.
- `dev-render-satellite/scripts/site-package-render.ts`: one not-found page-source builder used by `renderSitePackage` and `checkPackagePagesRender`; `packageHead` receives this page's placed photos and emits the share tags; `copyPackageFonts` licence destination from the package-relative `licence_path`.
- `_shared/libraries/site-design.ts` `parseFont`: the licence path rule (A,B).
- `dev-render-satellite/scripts/render-sites.ts` `RENDERER_VERSION`, the new `renderers/<version>/` freeze and `test/fixtures/renderer-expectations/<version>.json` via `freeze-renderer.ts`.
- `dev-render-satellite/SKILL.md`: the chrome.json fallback sentence and the licence location sentence describe the new version.

Consumers of changed state:

- chrome.json required: the design save check (`_shared/scripts/check-site-design.ts` → `checkPackagePagesRender`) runs after content, since `homepage-design-render.ts` already reads `04-content/chrome.json` unconditionally and `write-satellite-content` `verify-network.ts` `checkChrome` halts on a missing file; `design-satellite-homepage/test/design-prep.test.ts` calls `loadSiteInputs` with a chrome.json present. Open for the plan: any other current-version caller or test fixture reaching `loadSiteInputs` without chrome.json.
- Photo names: every consumer reads `PlacedPhoto.href`/`srcset` set in `copyPhotosToAssets` (`photoImg`, section backgrounds, audit existence reads); no consumer rebuilds a name from the source basename (C, inspected 2026-10-29). Open for the plan: two photos of one page share the slug basename and differ only by hash; confirm nothing keys on basename uniqueness.
- Share tags: no source code reads `og:*` outside `packageHead` (A grep 2026-10-29). Preview and save-check renders run with no photos, so they emit no `og:image`; share-tag assertions run on dist renders.
- Licence paths: `_shared/libraries/site-design.ts` `parseFont` refuses a `licence_path` outside `fonts/` or one whose output path equals a copied font file's output path, so a licence copied to `<out>/` + `licence_path` never overwrites `preview.css`, `tokens.css`, the stylesheet or a font file (A,B). This applies at every save and render of current code; known layouts (`fonts/<family>/LICENSE` from `design-satellite-homepage/scripts/fetch-font.ts`, `fonts/OFL.txt` in fixture packages) pass.
- 404 text: `not_found` strings are encoded as literal text in the shared 404 source, so Markdown characters in chrome copy render as text and the link to `/` carries exactly `return_link` (A,B). The pooled `renderers/1.11.0` `render404` mapping (title, meta, body, return link) is kept.

Exclusions and owners: `_shared/libraries/build-record.ts` chrome hashing belongs to `package-chrome-freshness`; desktop nav form and measures to `package-desktop-nav` (satellite-nav-contract); local_qa schema identity to `local-qa-answer-attribution` (satellite-answer-attribution); home titling and the breadcrumb root text to archetype-templates (#504); unused declared faces to the package manifest; pinned sites change only through an explicit renderer upgrade.

Version sequencing: `package-desktop-nav` and `local-qa-answer-attribution` also cut a renderer version after 1.13.2. Whichever merges later re-freezes at the next free number (sequencing, not blocked-by); a rebase that finds the version taken re-freezes with the other leaf's changes included.
