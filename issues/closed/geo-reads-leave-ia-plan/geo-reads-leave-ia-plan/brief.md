# Brief: geo-reads-leave-ia-plan

## What

Remove `reads` from `geo_area` and `geo_service` page plan entries. `arch-create-ia/scripts/stamp-page-plan.ts` drops `reads` from geo entries, as it already drops `borrows`. `ia-plan.ts` stops deriving a geo read (`geoPages` row `read`, `homeReads`, `GEO_READ_MISSING`, named also in the `plan-pages.ts` header). `checkPagePlan`, which runs after the stamp, refuses a geo entry carrying a `reads` key instead of computing its expected reads (`READS_MISMATCH`). `arch-create-ia/kit/contracts.md` `## Page Plan` and `subroutines/mapping/local-pages.md` `## Geo Pages` and `## Geo Service Pages` state that geo entries carry no `reads`. Restamp the recorded ia-spine plans and re-cut their scopes, with `fixtures/ia-spine/scripts/cut-scope.ts` keeping Buffalo geo entries by `office` instead of by `reads`.

## Why

After geo-pages-own-stem, geo pages build facts-only by role (`arch-create-wireframe/scripts/plan-units.ts`), yet the contract and mapping prose still ask the model to write `reads` on them, the check requires them, and `GEO_READ_MISSING` halts the IA run when an office has no current home read. Every geo read duplicates a read of another entry, so the parse list scope in `wireframe-evidence.ts` `buildParseList` does not change. #797 names the borrowed read as a contributing cause. This leaf carries no source; #797's completion owner is geo-pages-own-stem.

## Done-criteria

1. Stamping a page plan whose geo entries carry `reads` writes them without the key, and `check-page-plan.ts` refuses an unstamped plan whose `geo_area` or `geo_service` entry carries `reads` (including `reads: []`), naming the route. Non-geo `READS_MISMATCH` is unchanged.
2. `ia-plan.ts` plans geo pages for an office with no current ok home read, with no `GEO_READ_MISSING`.
3. `kit/contracts.md` and `local-pages.md` ask for no `reads` on geo entries and state the rule the stamp and check enforce.
4. The three recorded ia-spine plans carry no geo `reads` after restamping, the re-cut Buffalo scope keeps its 16 geo entries, and the ia-spine chain replays through its real consumers on the leaf's head with no new model session. The implementing seat records in `plan.md`, per recording, that no fresh run is needed and why.
