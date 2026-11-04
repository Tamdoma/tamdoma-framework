# Design: grouped-site-nav

## Binding decisions, verbatim

From `issues/chart/nav-hierarchy/forks/nav-groups.md` (A's pick under autopilot, 2026-11-03, not operator words):

A's pick under autopilot (2026-11-03), not operator words: **1a 2a 3a**.

- Q1 · 1a. Reason: the writer already selects children (F2); grouping by `parent_url_path` adds no input, keeps `nav_routes` the one selection authority and the sitemap the one hierarchy authority. Home never holds a group; a route nests under its nearest selected non-home ancestor; two levels at most; top-level and child order follow `nav_routes`. Rejected: 1b (adds unselected routes, menus can balloon, selection authority split), 1c (a second hierarchy that can drift from the sitemap).
- Q2 · 2a. Reason: meets WCAG 1.4.13 with the renderer's existing sanctioned script pattern and no package script; click-opened works on touch; different visual forms (dropdown, mega panel, flyout) from one markup, so sameness is not forced at the visible level. The group's summary text is the parent's `nav_labels` entry and the parent link is the panel's first link, so no new copy is introduced. Phone `{{{nav}}}` shows plain nested lists, keeping its focus walk valid. Rejected: 2b (no dismiss key without package script, fails 1.4.13; hover breaks on touch), 2c (needs script to open at all; `<details>` opens without it and matches `details.site-menu`).
- Q3 · 3a. Reason: a closed-header capture cannot see a clipped panel; the measure, the design-lane activation and the renderer must land together so no merged state lets packages use a form review cannot measure (nav-contract second correction). Rejected: 3b (empty pass on open panels).
- Standing dissent: C (opening map rebuttal R4) wanted the design lane to choose the widget over a plain nested list; answered by F4: without package script that widget cannot be dismissed, so the renderer owns the disclosure and the design lane owns its look.

Carried locks from `issues/chart/satellite-nav-contract/forks/nav-contract.md` Taken: `{{{nav}}}` stays required exactly once in chrome and `{{{nav_links}}}` at most once; the header measure forms stay `inline`, `collapsed`, `none`, `both`; nav treatment varies in direction prose with no enum and no quota; a change ships in a new frozen renderer version, never an edit to a released one.

Exclusions: no cross-site nav form quota or similarity detector (opening map R3); no migration of sites pinned to 1.13.5 or older, which move only when `00-network/renderer-upgrade.json` names them (fork F7); no new chrome.json field and no change to `parseChromeJson` validation.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: every criterion is proven at the real boundary with existing machinery: render through the frozen bundle as `dev-render-satellite/test/package-desktop-nav.test.ts` does, and drive behavior in headless Chromium through `launchTestBrowser` (`_shared/libraries/browser-owner/index.mjs`), `serveStatic` and `page-measure.mjs`, as `package-menu.test.ts` does. No new runner or fixture factory. Grouping logic (criteria 2-4) may use a unit test on the pure grouping function because the logic is the risk. Each new measure behavior shows one deliberate break turning its test red (criteria 6, 7). Tests read the fixture sitemap and `nav_routes` rather than hand-copying route lists beyond the named routes in criterion 1. No model or outside call.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`: `packageNav` returns a two-level tree built from `loaded.chrome.nav_routes`, `nav_labels` and the site sitemap's `parent_url_path` (home `/` never a parent; nearest selected non-home ancestor; one nesting level; `nav_routes` order). `packageNavItemsHtml` is replaced by two emitters over that one tree: the phone list (nested `<ul>` under the parent `<li>`) used by `packageMenuHtml`, and the desktop list used by `packageNavLinksHtml` (`<li><details class="site-nav-group"><summary>` parent label `</summary><ul>` parent link, child links `</ul></details></li>`, links keep `class="text-role-link"`). The renderer's sanctioned script gains Escape (close, focus the summary), focus-leave and one-open-at-a-time behaviour for `details.site-nav-group`, emitted only when `{{{nav_links}}}` holds a group.
- `.claude/skills/dev-render-satellite/templates/context.ts` `NavEntry`: carries children (or a sibling tree type); its other users keep compiling.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` `RENDERER_VERSION` and a new frozen bundle under `dev-render-satellite/renderers/<next version>/` via `freeze-renderer.ts`, with expectations recorded for it.
- `.claude/skills/_shared/libraries/page-measure.mjs` (and `page-measure.d.mts`): the desktop header measure takes top-level items only (`:scope > li` of each candidate list, a group counted by its summary) and drops nested lists from the candidate set; a new open-group capture op opens each `details.site-nav-group` at desktop width and reports panel overflow past the viewport and hidden links. `satellite-site-capture.ts` runs it and `STUB_STATE_MEASURE` emits a passing instance; the verifier and rubric judge it with the header rule.
- `.claude/skills/_shared/libraries/site-design.ts` rule text and its verbatim copies in `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md`: name `details.site-nav-group` and its `summary` as renderer-owned hooks a package may style.
- Instruction lines: `site-design.md` desktop nav treatment paragraph, `network-plan.md` item 5, and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` `desktop-chrome` sentence name grouped menus (dropdown, mega panel, rail flyout) as treatments; `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` selection contract says a selected route whose sitemap parent is also selected shows inside that parent's group.

State this change alters and its consumers:

- Nested lists inside `nav.site-nav` and `details.site-menu`: consumers are `page-measure.mjs` header-fit (candidate lists, `both` count), the site-menu focus walk and last-link check (phone menu stays plain nested lists, so every link stays reachable when the menu is open; confirm), and `satellite-site-capture.ts` nav-chrome ops. Open for the plan: any other selector over `nav.site-nav ul` or `details.site-menu a` in `satellite-review-records.ts` or the rubric that assumes one flat list.
- `SITE_PACKAGE_HEADER` and the `{{{nav_links}}}` count in `checkPackageRender` stay as they are; `JS_CHROME_ROOT` unchanged.
- Open for the plan: whether the sanctioned script for groups joins the existing `packageMenuHtml` script or sits after `{{{nav_links}}}`; either way the package carries no script.

Exclusions and owners: `site-design.ts` `SITE_PACKAGE_CLIENT_LINK` and its rule lines belong to open leaf `issues/open/sameness-contracts/footer-link-block` (same files, independent outcome; rebase over it, no blocked-by). Pooled renderer and versions at or below 1.13.5 are untouched.
