# Design: package-chrome-freshness

## Binding decisions, verbatim

Source: `issues/chart/renderer-output-signatures/forks/output-signatures.md`, section Taken and its two Corrections (A, autopilot, 2026-10-29, round in door pane wA:pMT), quoted verbatim below. Only Q3, the Q3 line of the first Correction and the freshness line of the second bind this leaf; Q1, Q2, Q4 and the other Correction lines belong to `package-output-signatures` and are excluded here.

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

Interpretation here: a bug fix in host code. Criterion 1's test fails on the current code first (chrome-only edit on a package site reports nothing today, B probe 2026-10-29). Proof is unit tests at the library boundary in `_shared/libraries/build-record.test.ts` with temporary site roots, run under the destination's `checks`. The existing non-package chrome tests (`build-record.test.ts` chrome-only freshness cases) stay as they are and prove criterion 3.

## Leaf architecture

Owned surface: `.claude/skills/_shared/libraries/build-record.ts` `currentBuildInputHashes` (the `chrome` slot) and `staleBuildInputs` (the package EMPTY skip). `variant_assignment` and `chrome_plan` stay pinned for package sites.

Consumers of changed state: `render-sites.ts` writes records through `currentBuildInputHashes`, so new package records carry the real hash; `resolve-gate.ts` approval, `dev-cf-pages-deploy` preflight and `run-network.ts` snapshot checks read `staleBuildInputs`. Open for the plan: list every other caller of `currentBuildInputHashes` or direct comparison of `input_hashes.chrome` (for example snapshot or deploy-log record hashes) and confirm each sees the skip or is unaffected. A record's file hash changes on rebuild anyway (`built_at`), so no new redeploy requirement is introduced.

Limit (A,B): a package record holding EMPTY_SHA256 for `chrome`, written before this change or by any build without chrome.json (older frozen bundles still render chromeless), stays exempt from chrome staleness until its next build that has chrome.json. This leaf does not rely on `package-output-signatures` requiring chrome.json.

Exclusions: renderer output and the chrome.json requirement belong to `package-output-signatures`; no renderer freeze in this leaf.
