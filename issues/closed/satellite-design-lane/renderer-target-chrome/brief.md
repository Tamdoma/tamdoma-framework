# Brief: renderer-target-chrome

## What

design-prep's renderer upgrade intent lists only sites that actually need raising (a package or an admitted design, and a build record pinned below the package floor), at the current renderer, and the plan-only branch stops writing it. Every site design-prep admits to a package design whose renderer uses nav_routes but whose chrome.json is still roots-shape gets its chrome.json migrated in the same step: nav_routes = its section roots in sitemap order, labels unchanged. `check-chrome-set.ts` prints why it refuses a chrome field, including the resolved renderer version and where it came from.

## Why

The renderer target was raised at network-homepage-design after content-verify had checked chrome against the old target, so redesigned sites reached design and build without nav_routes and nothing after design could fix them short of re-reviewing every site (#427). After a re-plan of a built network the pinned sites correctly need roots chrome, but the gate line showed only `field=nav_routes`, so the operator hand-wrote an upgrade file (#431). The intent writer also re-targeted every package site to the floor on each run and the plan branch wiped the file.

## Done-criteria

1. After design-prep admits a built roots-shape site (build record below 1.12.0) for redesign, `renderer-upgrade.json` lists it at `RENDERER_VERSION`, its chrome.json carries `nav_routes` equal to its section roots in sitemap order with its existing labels, and both the content chrome gate and `check-site-design`'s chrome validation accept it, with no content phase rerun.
2. A never-built site with roots-shape chrome that design-prep admits to its first package design gets the same migration and is not listed in `renderer-upgrade.json`.
3. A built package site at or above the floor that is not admitted is not listed in `renderer-upgrade.json`, and its chrome.json bytes and resolved renderer are unchanged.
4. A design-prep run that emits only the network-plan unit leaves an existing `renderer-upgrade.json` byte-identical.
5. A roots-shape chrome.json that the routes rule refuses after migration halts design-prep naming the site and the refused field.
6. Each `CHROME_SET_INVALID` line for a nav contract refusal names the resolved renderer version and its source (upgrade intent, build record, or current).
