# Brief: multi-office-home

## What

`check-page-plan.ts` accepts `home` plus exactly one `city/*` page on route `/` with role `gbp_landing_page` at any office count. Every other merge rule is unchanged. `contracts.md` states when `/` may hold one office's landing, the Handoff Notes Decisions line that records it, and that the route's keyword is that office's landing cell.

## Why

On Buffalo, `/` is the Buffalo office landing, with no separate `/locations/buffalo-ny`. check-page-plan refuses that merge on a multi-office site (Tamdoma/tamdoma-framework#704).

## Done-criteria

1. Seed decision #704, on hand plans:
   - A three-office plan with `home` + `city/buffalo` on `/` passes.
   - `home` + two cities on `/` fails with MERGE_REFUSED.
   - `home` + one city on a route other than `/` fails with MERGE_REFUSED.
   - One deliberate break turns a case red.
2. The recorded ia-spine plans pass unchanged.
3. `contracts.md` says `/` holds one office's landing only when that office's live landing URL is `/` or an operator record says so. The IA names the office and source under Handoff Notes Decisions, and the route's keyword cell is homepage term + city. Read by the reviewing seat.
