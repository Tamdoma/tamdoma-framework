# geo-areas-halt — test census reason

Areas touched: `.claude/hooks`.

The leaf adds one stage-2 step to the kept `.claude/hooks/tests/ia-spine.test.ts` (22 lines, planner commit 3be2287): a missing `locations/<office>/geo-areas.md` halts `plan-keywords.ts` on the local route with `GEO_AREAS_MISSING` before any write, and an empty file plans with no geo areas. Later change that could pass green: a revert to returning no towns for a missing file passes every present-file test in the stage, so `plan-keywords` would exit 0 and silently write `geo_areas: []`; the failure then surfaces only at wireframe finalize as `SOURCE_UNRESOLVED`, after paid reads, as in the Ansonia walk (#936). Nearest kept test `[kig-c4]` covers files that are present only, and no other searched kept test reaches the missing-file boundary.

The implement commit adds 2 lines to the same file: the `[opl-c7]` case (d) `buffalo-second` office gains an empty `locations/buffalo-second/geo-areas.md` in its setup so its `OFFICE_PAGES_REFUSED` assertion still runs instead of the new halt preempting it. No existing expectation changed.
