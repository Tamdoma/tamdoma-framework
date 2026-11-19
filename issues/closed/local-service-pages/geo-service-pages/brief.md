# Brief: geo-service-pages

## What

The IA can plan service-in-town pages when a business record asks for them. They use role `geo_service`, TYPE SERVICE-AREA-COMBO, `office`, `area`, one service, `parent` = the office landing, and a stamped `borrows` route. Every borrowing role gets `borrows` from the page-identity stamp, and check-page-plan recomputes it. The page borrows the read of its office's city-service route. Wireframing takes both the borrowed read and the stem from `borrows`.

## Why

Today a service-in-town entry fails check-page-plan with SERVICES_MISMATCH and READS_MISMATCH, because services and reads come only from page keys (Tamdoma/tamdoma-framework#703, open part).

## Done-criteria

1. On hand plans, check-page-plan:
   - passes a geo_service entry whose `borrows` is its office's city-service route, whose `reads` equal that route's, and whose service is among that route's services, including a merged lender;
   - fails a borrowed read from another office;
   - fails a geo_service entry whose office and area match no planned geo_area entry;
   - fails a `borrows` that differs from the recomputed route;
   - fails a route that collides with an existing one.
   One deliberate break turns a case red.
2. `plan-units.ts` gives a geo_service page its lender's read as borrowed evidence and no unit of its own. `resolveStem` gives it the lender's stem. On every recorded ia-spine case, plan-units output is byte-equal to the output before the leaf.
3. The stamp, now taking the phrases path, writes `borrows` on geo_area entries, equal to the route holding the office landing key. The regenerated recorded plans pass check-page-plan. Each of the five plan copies is the cut of a stamped plan that passes check-page-plan and carries that plan's stamped `borrows` (the copies are partial by design, page-identity leaf-review point 4; correction 2026-11-19, A's). The full ia-spine suite passes.
4. The model planning rule says a geo_service row exists only when a business record asks for it, and is named under Handoff Notes with that record's path (`local-pages.md`, `contracts.md`). The ROLE_TYPES and Template Type Registry rows exist. Read by the reviewing seat.
