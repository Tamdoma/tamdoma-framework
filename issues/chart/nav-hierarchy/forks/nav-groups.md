# Nav groups: where the hierarchy comes from, what the renderer emits, how review sees it

## Question

### Q1 · Where should the header menu's sections and children come from?

- 1a (recommended) Group the routes the writer already selected in `chrome.nav_routes` by their sitemap `parent_url_path`: a selected route nests under its nearest selected ancestor other than home, two levels at most, order kept from `nav_routes`. No new field, no new writer output.
- 1b Add every sitemap child of each selected route automatically.
- 1c A new chrome.json groups field written by the content writer.

### Q2 · What markup should the renderer emit for a group?

- 2a (recommended) Renderer-owned disclosure per group in `{{{nav_links}}}`: `<li><details class="site-nav-group"><summary>parent label</summary><ul>parent link, then child links</ul></details></li>`, closed by Escape (focus back to the summary) and by focus leaving, one group open at a time, all from the renderer's sanctioned script. `{{{nav}}}` (the phone menu) shows the same tree as plain nested lists. The design lane picks the look: dropdown, full-width mega panel, rail flyout, or leaving every route top-level by not selecting children.
- 2b Plain nested `<ul>` everywhere, the design lane shows children with CSS `:hover`/`:focus-within` (C's rebuttal R4 in the opening map).
- 2c A renderer `<button aria-expanded>` per group toggled by script.

### Q3 · How do review and design instructions learn the new shape?

- 3a (recommended) Same leaf: the desktop header measure counts each top-level item once (link or group summary) and ignores nested lists; the capture opens each group at desktop width and fails a panel past the viewport or a hidden link inside it; the site-design rule blocks, nav treatment lines (site-design, network-plan, variety unit) and the writer's chrome instruction name groups. One new frozen renderer version.
- 3b Renderer only; review judges the closed header as today.

### Carries

- Merged opening map chart 6 pick: one renderer-owned grouped nav from sitemap hierarchy, native `<details>` groups, no designer-authored routes, no form quota (A,B,C,D); C rebuttal R4: renderer emits the nested list, the design lane chooses the widget (`issues/chart/fixture-clock/slots/map-merged.md`, `rebuttal-C.md`).
- Cross-cutting R1 (state new vs frozen output), R3 (remove the mandate, no new similarity detectors).
- `issues/chart/satellite-nav-contract/forks/nav-contract.md` Taken: `{{{nav_links}}}` beside required `{{{nav}}}`, header measure forms inline/collapsed/none/both, nav treatment varies in direction prose, no enum.
- Consultants B, C, D dropped at entry (failed restart); this fork is single slot.

## Findings

All A, 2026-11-03, single slot.

- F1 better-than-training · `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` `packageNav` gives every selected route `depth: 0`; `packageNavItemsHtml` is the one item builder both `{{{nav}}}` and `{{{nav_links}}}` use. Changed: the fix lives in one function pair.
- F2 better-than-training · homepage-chain seed site-1 (`.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1`): 9 selected routes, two of them (`/water-heater-services/iron-horse`, `/plumbing-installation-services/poets-square`) are children of two other selected routes, yet they render flat beside their parents. Site-2: 5 of 6 selected routes have sitemap children. Changed: hierarchy data already exists in the selection plus `03-ia/sitemap.json` `parent_url_path`; 1b and 1c add inputs the problem does not need.
- F3 better-than-training · `chrome-copy-instruction.md` selection contract: `nav_routes` is the ordered menu selection, home and section pages selectable, no count rule; `chrome-copy.ts` `parseChromeJson` enforces membership, noindex and labels only. Changed: home is selected on site-1 and is every depth-1 page's parent, so 1a must never let home hold a group.
- F4 practitioner · W3C WAI APG, Disclosure Navigation Menu examples (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/, read 2026-11-03): site menus are disclosures, not ARIA menus; Escape closing an open dropdown is needed to meet WCAG 2.1 SC 1.4.13 (content on hover or focus); focus leaving the nav closes it. Changed: 2b's hover/focus panels need a dismiss key, and packages may not ship `<script>` (`site-design.md` "No `<script>` anywhere"), so 2b cannot meet 1.4.13; a renderer-owned script can, as `packageMenuHtml` already does for `details.site-menu`.
- F5 practitioner · Nielsen Norman Group, "Mega Menus Work Well" (https://www.nngroup.com/articles/mega-menus-work-well/, read 2026-11-03): mega menus test well; hover triggers need a ~0.5 s intent delay and touch needs click. Secondary: Scott O'Hara and Adrian Roselli urged caution with `<details>` for menus over uneven screen-reader output (cited by govtnz web-a11y guidance, https://govtnz.github.io/web-a11y-guidance/wct/disclosures-and-accordions; hellogreg "The state of details in 2024", https://hellogreg.netlify.app/posts/the-state-of-details). Changed: click-opened disclosure avoids the hover-intent and touch traps; the `<details>` caution is the cost of 2a, kept small because the repo already ships `details.site-menu` with the same script and measures for it.
- F6 better-than-training · `.claude/skills/_shared/libraries/page-measure.mjs` desktop header measure collects `nav.site-nav ul` and `details.site-menu ul` at document scope and counts visible `a`; the site-menu focus walk checks the last menu link is visible. Nested `<ul>` would enter both as extra lists, and closed groups inside the phone menu would hide its last link. Changed: 2a keeps the phone menu as plain nested lists, and 3a scopes the header measure to top-level items.
- F7 better-than-training · renderer versions are frozen (`freeze-renderer.ts` halts `RENDERER_VERSION_FROZEN`); a site keeps its `07-build/build-record.json` `renderer_version` unless `00-network/renderer-upgrade.json` names it (`render-sites.ts` `resolveRendererVersion`). Changed (R1): new builds and upgraded sites get groups; 1.13.5 sites stay flat until upgraded, no forced migration.
- F8 better-than-training · open leaf `issues/open/sameness-contracts/footer-link-block` edits `site-design.ts` `SITE_PACKAGE_CLIENT_LINK` and the verbatim rule blocks; same files, independent outcome, no `blocked-by`.
- Pitfalls and what removes each: home swallowing every route (1a rule: home never groups, criterion); nested lists double-counted or wrap-failed by the header measure (3a measure scope, criterion); panels clipped past the viewport unseen by a closed-state capture (3a open-group check, criterion); 1.4.13 dismissal (2a renderer script, criterion); frozen 1.13.5 sites changing silently (new version only, F7); measures learning the form after packages can use it (one leaf, as in nav-contract's second correction).

## Taken

A's pick under autopilot (2026-11-03), not operator words: **1a 2a 3a**.

- Q1 · 1a. Reason: the writer already selects children (F2); grouping by `parent_url_path` adds no input, keeps `nav_routes` the one selection authority and the sitemap the one hierarchy authority. Home never holds a group; a route nests under its nearest selected non-home ancestor; two levels at most; top-level and child order follow `nav_routes`. Rejected: 1b (adds unselected routes, menus can balloon, selection authority split), 1c (a second hierarchy that can drift from the sitemap).
- Q2 · 2a. Reason: meets WCAG 1.4.13 with the renderer's existing sanctioned script pattern and no package script; click-opened works on touch; different visual forms (dropdown, mega panel, flyout) from one markup, so sameness is not forced at the visible level. The group's summary text is the parent's `nav_labels` entry and the parent link is the panel's first link, so no new copy is introduced. Phone `{{{nav}}}` shows plain nested lists, keeping its focus walk valid. Rejected: 2b (no dismiss key without package script, fails 1.4.13; hover breaks on touch), 2c (needs script to open at all; `<details>` opens without it and matches `details.site-menu`).
- Q3 · 3a. Reason: a closed-header capture cannot see a clipped panel; the measure, the design-lane activation and the renderer must land together so no merged state lets packages use a form review cannot measure (nav-contract second correction). Rejected: 3b (empty pass on open panels).
- Standing dissent: C (opening map rebuttal R4) wanted the design lane to choose the widget over a plain nested list; answered by F4: without package script that widget cannot be dismissed, so the renderer owns the disclosure and the design lane owns its look.
