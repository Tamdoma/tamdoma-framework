# Slot B draft-leaf review

2026-10-27. Disagreements only. Draft paths below are relative to the supplied scratchpad `satellite-review-render/` directory. F1/F2 from the earlier final-shape check were adopted. These are new findings.

## F3. responsive-photos: the normal design-prep target overrides the version bump

**Criterion/surface:** `responsive-photos/brief.md`, done-criterion 3, “New sites render with 1.12.1”; `design.md`, Leaf architecture, keeps `PACKAGE_MIN_RENDERER` at 1.12.0 and does not own the producer of renderer-upgrade intent.

**Why it blocks:** A new package site normally passes through design prep. That script writes the site into `renderer-upgrade.json` with `to_version: PACKAGE_MIN_RENDERER`. The renderer resolves that explicit target before considering either a prior pin or `RENDERER_VERSION`. Bumping only the default and freezing 1.12.1 therefore leaves the normal new-site workflow on 1.12.0, without the photo fix. The criterion can appear green if its proof bypasses prep.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `design-satellite-homepage/scripts/design-prep.ts`, final `renderer-upgrade.json` write, sets `to_version: PACKAGE_MIN_RENDERER` and includes existing packages plus emitted design units in `site_ids`. `dev-render-satellite/scripts/render-sites.ts::resolveRendererVersion` returns the explicit upgrade target first. `PACKAGE_MIN_RENDERER` is 1.12.0.

**Correction:** Name the target-producing code and its owner. Either include the necessary target-selection change in this leaf, or identify a prerequisite contract and dependency that supplies it. Keep the minimum compatibility floor separate from the selected renderer. Prove criterion 3 through design prep and version resolution together, including preservation of unselected existing pins. Simply raising the floor or targeting every existing package at the new version would contradict the carried locks.

## F4. package-chrome-measure: supported pooled checks are incorrectly declared outdated

**Criterion/surface:** `package-chrome-measure/design.md`, Standing design: “The existing pooled-only expectations in `page-measure.test.ts` (the nested menu `nav`) are false for package markup and are replaced, not kept beside the new ones.” This conflicts with brief done-criterion 4.

**Why it misleads:** The existing fixture deliberately exercises pooled markup that remains supported. Its expectations are not false for that markup. Deleting them because packages use a different structure can remove the regression evidence for the retained pooled branch, including clipping, menu-mode rows and desktop overflow.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `page-measure.test.ts`, `FIXTURE_HTML` and the “nav-chrome ops measure a synthetic fixture page” case, exercise `.site-header`, nested menu `nav`, brand clipping, zero desktop rows in menu mode and overflow from long labels. The draft's done-criterion 4 explicitly retains pooled measurement behavior. **Standing design lines** requires keeping tests of past regressions and naming the remaining coverage before deleting duplicates.

**Correction:** Remove the blanket replacement instruction. Preserve the pooled scenarios while adding package coverage, or identify the replacement proof that still exercises each retained behavior on pooled DOM. Judge deletions by continued functional coverage, not by whether a fixture resembles the new package markup.

## F5. package-chrome-measure: the named browser proof does not meet its standing proof contract

**Criterion/surface:** `package-chrome-measure/design.md`, Standing design, assigns criteria 1–4 to existing real-Chromium measurement tests in `page-measure-runtime.test.ts` style, with no further proof requirements.

**Why it blocks:** Those tests launch a Playwright-managed executable through the product's Chromium/blepsis path. They do not provide the Playwright browser-flow trace required by the standing rules. The current nav-chrome case also removes its screenshot directory in cleanup. An implementer following the stated interpretation can deliver green browser assertions without the required retained artifact.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `page-measure-runtime.test.ts` launches through `launchIsolatedBrowser` and uses the product API; `page-measure.mjs::bc` and its session operations drive blepsis. `page-measure.test.ts` removes its fixture root after its nav-chrome assertions. `package.json` already declares `@playwright/test` and trace-enabled satellite E2E commands. **Standing design lines**, browser/runtime evidence rule, requires browser flows to use Playwright with headless Chromium, trace on and no video, with an artifact recorded in the implementation report.

**Correction:** State a proof route using the existing Playwright runner and retained tracing while exercising the real measurement API, or name an applicable authorized exception. Keep the product measurement API intact. Existing runner/dependency support is present, so this does not require a new machinery leaf.

## F6. package-chrome-measure: “every text node outside the menu” includes renderer JavaScript

**Criterion/surface:** `package-chrome-measure/brief.md`, What, and `design.md`, copied Q1 decision: brand geometry includes “every text node in the header root outside the menu” and `brand_text` is that text. Done-criterion 1 requires the header's brand text.

**Why it misleads:** The package renderer emits its menu script immediately after the closing `details`, inside the package header when `{{{nav}}}` is there. That script's text is outside the menu. An implementation collecting every such text node puts JavaScript into `brand_text`, even on the ordinary package path, and can treat nonrendered text as evidence that a brand target exists.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `site-package-render.ts::packageMenuHtml` returns `</ul></details><script>(function () { ... })();</script>`. `expandPackageBindings` inserts that whole result at the authored `{{{nav}}}` position. The existing package fixture places this binding inside its header. This is renderer-produced input, not an invented malformed package.

**Correction:** Qualify the decision as rendered header text outside the menu. Exclude script/style/template content and other nonrendered text from both identity and geometry. Make criterion 1's ordinary package-page proof include the real menu emitter so the result contains rendered header text without the renderer script.
