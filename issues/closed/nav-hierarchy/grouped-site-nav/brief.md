# Brief: grouped-site-nav

## What

On a new frozen renderer version, a satellite site's header menu groups the routes the writer selected in `chrome.nav_routes` under their selected sitemap parent. `{{{nav_links}}}` emits each group as a renderer-owned `<details class="site-nav-group">` disclosure whose summary is the parent's label and whose panel lists the parent link then its child links; Escape closes an open group and returns focus to its summary, focus leaving the nav closes it, and opening one group closes any other. `{{{nav}}}` (the phone menu) shows the same tree as plain nested lists. The desktop header measure counts top-level items only and the capture opens each group to check its panel. The site-design rules, nav treatment lines and the writer's chrome instruction name groups, so a designer can style groups as dropdowns, mega panels or rail flyouts.

## Why

#531: every site in network `dr-v-wellness-2026-q4` rendered one flat list, because `packageNav` gives every selected route `depth: 0`, even when the writer selected a child beside its parent (homepage-chain seed site-1 selects `/water-heater-services/iron-horse` beside `/water-heater-services`). No package binding carries hierarchy and packages may not ship script, so no designer could build a grouped menu. The operator rejected the network at the human gate partly for identical menus.

## Done-criteria

1. Rendering homepage-chain seed site-1 at the new version, `{{{nav_links}}}` holds `/water-heater-services` as a group whose panel lists it then `/water-heater-services/iron-horse`, and `/plumbing-installation-services` as a group whose panel lists it then `/plumbing-installation-services/poets-square`; every other selected route, home included, is a top-level link; top-level and panel order follow `nav_routes`; `{{{nav}}}` shows the same tree as nested lists with no `details` inside `details.site-menu`.
2. Home never holds a group, even when it is selected and is the sitemap parent of other selected routes.
3. A selected route whose sitemap parent is not selected nests under its nearest selected non-home ancestor, or is top-level when there is none; no route nests deeper than one level.
4. A site whose selection holds no parent-child pair renders the same flat `{{{nav_links}}}` and `{{{nav}}}` lists as renderer 1.13.5.
5. In a headless browser at desktop width, clicking a group's summary opens it; Escape closes it and focus lands on that summary; moving focus outside the nav closes it; opening a second group closes the first; all with no script in the package.
6. The desktop header measure counts each top-level item (link or group summary) once and ignores nested lists: a nine-route selection grouped into five top-level items measures `inline` without wrap at 1024 px, and a closed group's links count neither as rows nor as a second list (`both` is not reported).
7. The desktop capture opens each group: a package whose open panel extends past the viewport fails with its overflow reported, a panel with a link hidden by package CSS fails, and a panel that fits passes.
8. The site-package save check accepts a chrome that styles `details.site-nav-group`; `_shared/libraries/site-design.ts` rule text names the group hooks, and `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md` carry it verbatim (their instruction check passes).
9. A site pinned to renderer 1.13.5 still renders the flat list, and the new version is frozen under `dev-render-satellite/renderers/`.
