# Brief: single-visit

## What

The finished-site capture (`.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`) reads `action_inventory` (`EXPR_ACTION_INVENTORY`) and `section_surfaces` (`EXPR_SECTION_SURFACES`) inside the route's scroll-0 `afterScreenshot` evidence, before any consent click, and `measureRouteExtras` with its second tab per route and width is removed. The written capture output keeps its shape and values.

## Why

After `capturePage` measures a route at a width, `measureRouteExtras` opens a new tab, navigates to the same URL, sets the same viewport, runs two evals and closes it. On a 34-route real site (Stopsol build, 2026-10-19) that second visit is 68 extra open, navigate, viewport, eval and close sequences, about 67 s of a 437 s capture. Operator 2026-10-19 (chart capture-session, fork production-gain 3a): remove the second visit as its own first step, kept only if every screenshot and measured value stays identical.

## Done-criteria

1. A finished-site capture opens exactly one page per route and width, with no second navigation to the same URL, counted on the storefront fixture capture.
2. On the storefront fixture (both card modes), every PNG is byte-identical and every measured JSON is equal field by field to the capture at the leaf's base, except `timings` and the per-run loopback origin.
3. The same equality holds for a capture of a scratch copy of `/home/ivan/Work/personal/Stopsol/website/dist` (copy only, build records written in the copy as the chart measurement did), with base and head outputs and the comparison recorded in the implementation report.

Operator change W1 (2026-10-19, "loosen and make it pass"): on the animated Stopsol copy, criterion 3 does not require byte-identical PNGs. Measured JSON stays equal field by field to base except `timings`, the loopback origin, and these animation-timing fields: `first_screen.actions` bounds within 16 px (raised from 4 px by operator 2026-10-19 after /o-nama/ 1440 actions[15] measured 1508 at base vs 1518 at head, a steady 10 px first-load shift), `images.items` rendered sizes, and `motion_observed` order (the same set of entries). Every route, width, field and item count must still match base. Criteria 1 and 2 stay strict.

Operator change W3 (2026-10-19, "loosen and make it pass"), replacing W1's field list for criterion 3: Stopsol is nondeterministic between identical-code runs, so criterion 3 compares only stable fields. Take two base captures and two head captures. A measured JSON field is stable when it is equal in both base captures, except `timings` and the loopback origin. Criterion 3 passes when every stable field has the same value in both head captures, with `first_screen.actions` bounds allowed within 16 px. Fields that differ between the two base captures are recorded as ambient and not compared. PNG bytes are not compared on Stopsol. Every route, width and file must exist in all four captures.

Operator change W4 (2026-10-19, chart capture-session production-gain D1 O1), replacing W1 and W3 for criterion 3: Stopsol captures are not repeatable on identical code (two base runs differ on 54 of 68 PNGs, report.md), so criterion 3 proves no value equality. Criterion 3 passes when a base capture and a head capture of the scratch copy both exit 0, every route, width and file exists in both, and both wall times are recorded in the implementation report. Value equality is proven by criterion 2 on the fixture only. Criteria 1 and 2 stay strict.
