# Brief: geo-reads-leave-ia-plan

## What

Remove `reads` on `geo_area` and `geo_service` entries from `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md` and from `arch-create-ia/scripts/ia-plan.ts` (`geoPages` row `read`, `GEO_READ_MISSING`, the geo part of `READS_MISMATCH`), so `check-page-plan.ts` refuses a geo entry that carries `reads`; re-record the Buffalo IA chain this prose change reaches (`fixtures/ia-spine/README.md` restart boundaries, stages 4 to 7 and the audit cases) under this leaf's grant, in one grant and order with the other waiting drafts that re-record that chain.

## Why

After geo-pages-own-stem, geo pages build facts-only by role and no stage consumes their `reads`, yet the mapping prose still asks the model to write them and the check requires them (#797 names the borrowed read as a contributing cause). This leaf carries no source; #797's completion owner is geo-pages-own-stem.

## Done-criteria

1. A page plan whose `geo_area` entry carries `reads` fails `check-page-plan.ts` naming the entry; the same plan without it passes.
2. `local-pages.md` asks for no `reads` on geo entries, stating the rule the check enforces.
3. The ia-spine Buffalo chain replays the re-recorded stages with no geo `reads` in the plan.
