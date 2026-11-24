# Brief: review-capture-by-unit

## What

Change `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`, `.claude/skills/test-verify/scripts/run-site-capture.ts` and `.claude/skills/_shared/libraries/page-measure.mjs` (a new exported light measurement, and the animation hold on the site-capture screenshot path) so the finished-site review's capture: measures every route lightly at 360; picks by script the pages the model looks at (per page file with 2 or more routes in `.page-map.json`, and per page file and composition template pair from the composition maps, the smallest member set showing every section name in `structure_signature`; every custom and status page; every member whose `first_screen.actions` bounds leave the 360 px viewport width); fully captures only those pages at 360 and 1440 with full-page scrolled tiles; records same-origin URLs origin-relative and holds looping animations at one stated time; and carries a looked-at page whose render key is unchanged. `site-capture`'s use of `route-verdicts` goes. In `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` change Step 1, to describe this manifest, and the one Step 2 sentence naming which routes are judged, to "the looked-at routes", so the review works when this leaf lands alone.

## Why

The review captured and judged all 134 Buffalo routes from the first screen only, and reused 0 routes in every repair round because one shared CSS change voids every route's build-input key (#827, `openRouteVerdicts` `sharedOutputsHash`). Lock #804 makes a browser look per template part of the process, and signpost 2a makes the template family plus each custom page the unit. Re-judging unchanged pages raised new nits every round, which kept the walk looping (#829).

## Done-criteria

1. On a committed fixture cut from Buffalo (its `website/.page-map.json`, its composition maps `templates/*.json`, and the light 360 fields of its 134 routes from capture `site-review-e340a1b9`), capture selects every custom and status page, at least one member of every page file with 2 or more routes, every section name each such page file's members show, and `/commercial-pest-control/schools-public-facilities` (call action at x -5 to 350 in a 360 viewport); `capture-manifest.json` records each selected route with the rule that selected it.
2. On a kit fixture where one page file serves two composition templates and one template's section names are a subset of the other's, capture selects a member of each template.
3. Given a previous review whose looked-at members have an unchanged light measurement, capture selects the same members again.
4. Unselected routes get no screenshot, focus walk, JS-off reload or card probe; each selected route has full-page tiles at 360 and 1440 and its measured JSON.
5. A kit fixture page with a looping animation, captured twice from one build, gives equal tile hashes and an equal hash of the evidence fields; no recorded URL carries the static server's host or port.
6. After a rebuild in which a shared CSS change alters the render of one looked-at page only, capture carries every other looked-at page with `reused: true`, its prior route entry and every prior finding naming that route, and fully captures the changed page with `reused: false`; after a change to a judging input (the review doc, design inputs, capture code or capture settings) no page is carried.
7. `site-capture.ts` no longer opens a route-verdicts store and no `site-capture.json` store file is written; `verify-first-paint.js`, `verify-lighthouse-floor.js` and `measure-text-contrast.ts` behave as before under their existing tests, and the finished-site review's kit fixtures capture under `bun run hooks:verify`.
