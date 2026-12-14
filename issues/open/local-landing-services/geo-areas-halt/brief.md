# Brief: geo-areas-halt

## What

`officeTowns` in `arch-research-keywords/scripts/keyword-research.ts` stops with `GEO_AREAS_MISSING` naming `locations/<office>/geo-areas.md` instead of returning no towns, so `plan-keywords.ts` on the local route stops before it writes anything or any paid call. An empty file means no towns. The message says to create the file with one town per line and that an empty file means no towns.

## Why

The Ansonia walk failed only at wireframe finalize (`SOURCE_UNRESOLVED`) because the missing file read as no towns (#936 item 4 bullet 2).

## Done-criteria

1. On the local route `plan-keywords.ts` with an office lacking `locations/<office>/geo-areas.md` exits 1 printing `plan-keywords: GEO_AREAS_MISSING:` with the path and writes no file; with an empty file it plans as before with no geo areas. Proof: a step in the kept test covering plan-keywords (`ia-spine.test.ts` keyword stage), red before; local-route fixtures and temp businesses in the kept keyword tests that lack the file gain it.
2. The script header and `SKILL.md` list the code and what an empty file means. Proof: the reviewing seat reads them.
