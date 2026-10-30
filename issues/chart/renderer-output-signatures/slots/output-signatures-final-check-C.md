# Final-shape check, slot C: output-signatures round 1 (defects only)

Code cited at HEAD `bdea35f0c6`, 2026-10-29.

## F1 · [added] chrome-required: the shape's test-preservation line is false for version-tracking and source tests

The shape says frozen older versions "keep their chromeless behaviour and tests", implying test work is confined to frozen legs. Three current-version consumers render chromeless through code this leaf changes and will halt at `loadSiteInputs` (`site-dist.ts`) before reaching what they test:

- `dev-render-satellite/test/package-freeze.test.ts:38,93`: `VERSION_DIR` tracks `RENDERER_VERSION`, and the recordless-site test deletes `04-content/chrome.json` then expects the (new) frozen `render.js` to exit 0. After the freeze this is the new bundle halting, not an older version's test.
- `dev-render-satellite/test/site-dist-frontmatter.test.ts` `makeSite` / `render`: builds a root with persona, sitemap, schema, package and pages but no `chrome.json` (the comment at line 78 says chrome.json is "gone"), then calls source `renderSiteDist` with `rendererVersion: RENDERER_VERSION`. The whole file's frontmatter assertions sit behind the new halt, including the direct `loadSiteInputs` call at line 326.
- `dev-render-satellite/test/site-dist-client-link.test.ts` `makeSiteRoot` / `render`: same shape, no `chrome.json` written, source `renderSiteDist`.

Only `menu-photo-release.test.ts:60` is genuinely pinned (`RELEASE_VERSION = "1.13.1"`) and stays untouched. The leaf criteria must say which way the three above go: gain a valid canned `chrome.json` (parser rule `parseChromeJson`, `_shared/libraries/chrome-copy.ts`: `nav_routes` may be empty with `nav_labels: {}`, plus `menu_label`, `not_found`, `footer_line`), with the `package-freeze` recordless test keeping `chrome.json` and dropping only its `rmSync` line, or be re-pinned to a frozen bundle. As written, the implementer discovers this as a red suite at freeze time and has to guess which choice preserves each test's intent (recordless resolution, frontmatter halts, client-link placement are all orthogonal to chrome, so canned chrome is the preserving choice).

## F2 · [added Q4] The example licence naming scheme does not guarantee every family's notice ships

The shape's example, `<family>-LICENSE` "from the `licence_path` parent segment", fails on manifest layouts the validator allows. `parseFont` (`_shared/libraries/site-design.ts:277`) takes `licence_path` as any non-empty string with no layout or uniqueness rule, and layouts in the repo vary: `fonts/<family>/LICENSE` (`design-satellite-homepage/scripts/fetch-font.ts:89`, where the parent segment is the family), but also `fonts/OFL.txt` in the committed fixture packages (`homepage-chain/site-packages/site-1/manifest.json`), where the parent segment is the literal `fonts`. Two families declaring `fonts/OFL.txt` and `fonts/Apache.txt` would both map to `fonts-LICENSE` under the example scheme and the second `copyFileSync` in `copyPackageFonts` (`site-package-render.ts:481-488`) overwrites the first, recreating the defect the item exists to remove. The example also discards the original basename and extension.

The shape needs to state a scheme that is unique whenever the `licence_path` values differ, for example preserving the licence path relative to the package `fonts/` root under `dist/assets/fonts/` (`fonts/<family>/LICENSE` stays `<family>/LICENSE`; `fonts/OFL.txt` stays `OFL.txt`), rather than an example the implementer may follow literally. The criterion "every family's notice ships" is only testable once the dest-name rule is fixed.
