## Binding decisions, verbatim

### Seed decision #804 (issues/chart/review-by-template/forks/seed-804.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- Checking in a browser how the built pages look, at least one page per template, is part of the process. The defects in this walk shipped because that step did not exist.

seed decision from Tamdoma/tamdoma-framework#804, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #827 (issues/chart/review-by-template/forks/seed-827.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#827, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #828 (issues/chart/review-by-template/forks/seed-828.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#828, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #829 (issues/chart/review-by-template/forks/seed-829.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#829, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Review unit (issues/chart/review-by-template/forks/review-unit.md)

A's picks under full autopilot, 2026-11-22: Q1 b, Q2 a, Q3 b, with these binding parts.

Q1 b. Every route gets a light structural measurement at 360 (`structure_signature`, `first_screen.actions` bounds, viewport width), no screenshots, focus walk, JS-off reload or cards (C rebuttal 1). Per page file with 2 or more routes in `.page-map.json`, a script picks the smallest member set showing every section shape in `structure_signature`, ties broken by members already judged whose render is unchanged, then path order (B D6). Every custom page and every status page is looked at. A member whose `first_screen.actions` bounds leave the viewport width (left below 0 or right above the viewport) is added (B D3: the viewport is the one right answer; "below the first screen" stays the model's call). A script choosing what gets looked at is coverage, not a verdict. Accepted misses, written into `unproven`: a defect inside one section on an unlooked member with the same structure (the Kenmore double grid, B D1), and `rhythm` seams only on looked-at members (B D5). Reason: signpost 2a and the operator's cost goal; b looks at the majority layout of each family where a looks at the first member's (B D2, `[...service_location].astro` 18 of 29 share an order `/ants` lacks). Rejected: a (misses layouts), c (61 looks, about half the saving).

Q2 a. The look stays in `finished-site-review.md`. Looked-at pages get full capture at 360 and 1440 with full-page scrolled tiles. `product-first-screen` becomes a first-screen judgment on every looked-at page with a main action; the model names the main action (reporter text, not operator words, so no script bound). Runtime judgment names are closed to the Step 2 table; framework leaves still extend the table (C rebuttal 5). Reason: no new step or gate (locks #827-#829), removes the site-local tile and census scripts a walk rebuilt. Rejected: b (needs a render contract that does not exist, adds a gate), c (no per-unit build). C's positional `images[i]` check goes to Off route (B D15, C rebuttal 4).

Q3 b. A looked-at page is judged again only when its render key changed: the tile hashes plus the measured JSON fields Step 2's table names as evidence, one field list that the doc and the script both read (B D8), plus the judging inputs (design inputs, checklist doc, capture code, settings). Same-origin URLs are recorded origin-relative at the source, so the server port never enters a capture (B D8, C rebuttal 2). Looping animations are held at one fixed time stated by the leaf, at which the element is visible, in the site-capture screenshot path only (B D9). `site-capture`'s `route-verdicts` use, its store file and the `capture_ids` pair go. A carried page's record carries its findings forward by cause id (B D17). Reason: carry by render removes re-judging unchanged pages, which raised new nits every round. Rejected: a (#827 stays), c (one shared CSS chunk renames every route's link), d (breaks the stop rule, B D7, C rebuttal 2).

Standing dissent: none on the picks; C's first-member objection to a is satisfied by b.

Correction 2026-11-22 (A, after final checks ../slots/forks-final-check-B.md C1, C7 and forks-final-check-C.md 2): the tie-break uses what exists before full capture: prefer members the previous review looked at whose light 360 measurement is unchanged, then path order; carry is confirmed by the render key after full capture. The sample holds at least one look per page file and composition template pair (`checkCompositionParity` in `composition-checks.js` allows one route file serving several families). Every Buffalo `layout_shape` is `block`, so "every section shape" means every section name there (B, not a conflict).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: every criterion is mechanical (selection, determinism, carry, removal) and is proven at the real boundary, the capture library and `run-site-capture.ts`, over committed fixtures and the real headless browser the existing capture tests already launch; no model stage and no paid call. Selection by script is a coverage rule with one right answer per input (section names present, viewport width, page file membership), not a quality call: the model still judges every looked-at page. Criterion 5 is the capture-instability bug shown failing before (Buffalo 1440 PNGs differed on 134 of 134 routes between captures) and passing after. The site-capture assertions that "a shared asset reruns every route" in `site-capture-reuse.test.ts` are false expectations under the new decision and are deleted with that reason; `route-verdicts.test.ts` tests the generic store for the three retained checkers and is unchanged (B V6, C 3).

## Leaf architecture

Owned: `site-capture.ts` (`captureFinishedSite`, `priorPass`, the manifest schema, `capture_id`, and the capture-code and settings list now at its `openRouteVerdicts` call); `run-site-capture.ts` (`designInputs`, and passing the composition maps path to `captureFinishedSite`, which today reaches it only inside the depends-on list, C 2); a new exported light measurement in `page-measure.mjs` (`EXPR_STRUCTURE` and the first-screen action bounds without the focus walk, reduced-motion pass or JS-off reload that `measureOnce` always runs, B V4) and the animation hold on the site-capture screenshot path; `finished-site-review.md` Step 1 and the one Step 2 sentence naming judged routes (B V7); committed fixtures cut from Buffalo (read only: `website/.page-map.json`, `templates/*.json`, and the light 360 fields from capture `site-review-e340a1b9`, the only capture holding the schools break, B V3); a `.page-map.json` for the finished-site-review kit projects under `test-verify/kit/fixtures/finished-site-review/`; the capture cases in `.claude/hooks/tests/finished-site-review.test.ts` (the stub capture's route and PNG counts, C 1) and the tests under `test-verify/test/`.

Interfaces: the manifest keeps `capture_id` and `routes[]` with `url_path`, `reused`, `prior_review` and `captures`, and adds per route the selection rule and, for carried pages, the prior findings naming the route (`route` or `routes[]`, so it works before and after review-findings-by-cause). The render key is the tile hashes plus a hash of the evidence fields, read from one exported field list that `finished-site-review.md` Step 2 cites, plus the judging inputs (the capture-code list, design inputs, settings).

Changed state and consumers: `priorPass` no longer refuses a page because a finding names it; carry is by render key only, and findings travel with the carried page (consumers: `finished-site-review.md` Step 2 copies `prior_review`; review-findings-by-cause reads carried findings). `capture_ids` pairs and the site-capture `route-verdicts` store go; `route-verdicts/index.cjs` stays for its other callers. `page-measure.mjs` is shared with `satellite-site-capture.ts` and `test-audit-design-impeccable` `review-variants.mjs`, so the animation hold applies on the site-capture path only.

Open for the plan: where the previous manifest and review are found once the store record goes, from product state (earlier gate runs beside this run's `gateRunDir`, B V5); the light measurement's exact fields beyond `structure_signature` and `first_screen.actions`; the fixed animation time at which a looping element is visible; tile height and count per width; how page files and composition template pairs are read (`composition-page-map-resolver.js` as used by `verify-lighthouse-floor.js` `selectPages`, and `checkCompositionParity` in `composition-checks.js`), with one grouping helper rather than a third copy.

Exclusions: judging, findings shape, sanctions and the rest of the Step 2 to Step 4 text (review-findings-by-cause); repair rounds (repair-round-bound); the route-verdicts key of first-paint, lighthouse-floor and contrast (lock #793, recorded only); re-recording the model recordings (site-review-rerecord-by-unit). Stated limit: a defect inside one section on an unlooked member with the same structure is not seen; the review's `unproven` names it.
