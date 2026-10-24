# Assignment pre-pass (#321, #326)

## Question

Q1. Who writes a site's first variant assignment: a shared network pre-pass run by the photo gate before `prepareSite` and by network-build, or the bundle prepare (stop persisting there)?

Q2. What happens to lone per-site seeds already written in consumer networks?

Q3. How does a photo-gate rerun get past a renderer version change: the pre-pass migrates the pick, or a separate hash-refresh mode that skips prepare?

### Carries

- No locks. Destination framework main 905eb1491. Lessons: LESSONS.md 2026-09-29 occupancy scan before version migration; 2026-09-29 integration deferred to the last leaf.
- Related forks: [variant-pool](variant-pool.md) (pool capacity), [placement-mix](placement-mix.md).

## Findings

Map exchange: [../slots/map-merged.md](../slots/map-merged.md) (M2, M3, M4, M7, M10, M11, D1-D3, R1-R5), rebuttals [../slots/map-rebuttal-B.md](../slots/map-rebuttal-B.md), [../slots/map-rebuttal-C.md](../slots/map-rebuttal-C.md).

- better-than-training · `S/scripts/photo-gate.ts` `prepareSite`, `runPhotoGate`; `S/scripts/site-dist.ts` `runPipeline`; `S/scripts/variant-assignment.ts` `resolveVariantAssignment`, `ensureNetworkAssignments`; `S/scripts/render-sites.ts` `resolveRendererVersion`, `migrateVariantAssignment`, `renderSites` · read 2026-10-21 · prepare persists `seededAssignment` before the spread; the spread writes only missing files; an unbuilt site resolves the current `RENDERER_VERSION` while its file keeps the old version, so prepare halts `VARIANT_ASSIGNMENT_INVALID` (#326's message direction, file 1.7.0 vs renderer 1.8.4) · moved the fix into source-side callers (A,B,C).
- M3 (C): gate and build run from source and import source variant-assignment.ts; bundle changes reach only future versions.
- M4 (C): `source` enum `seed|fixture|review` is parsed in every shipped bundle; the spread also writes `seed`.
- B rebuttal: equality with the recomputed seed is not provenance; a failed upgrade build leaves a target-version file beside an old build record, which the gate cannot resolve without the upgrade intent; missing target modules must halt protected `review`/`fixture` picks.
- C rebuttal: hash-refresh mode withdrawn; a `done` rerun omitting a site with placements erases them (`runPhotoGate` defaults entries to `[]`), which sits on #326's recovery path.

## Taken

A's pick under autopilot, 2026-10-21 (not operator words): 1a, 2a, 3a.

- Q1 1a: one shared network pre-pass in source, called by `runPhotoGate` before any `prepareSite` and by `renderSites` (replacing its current pre-pass call), so prepare finds a file and writes nothing; preview and build use the same assignment for every pinned version. Rejected 1b (bundle-only, preview differs from build) and build-time re-spread (layout changes after the preview). Reason: one writer, reaches every version.
- Q2 2a: on a site with no `07-build/build-record.json`, a `source: seed` file whose (hero, columns) or (header_nav, footer) pair equals another recorded site's pair is released and re-spread; built sites and `review`/`fixture` files keep their pairs and win; among unprotected holders of one pair the lowest site id keeps it; two protected sites sharing a pair halt naming both sites. Unique picks stay, so a second run writes nothing. Rejected recompute-equality detection (C's first view; B: not provenance) and re-spreading every unbuilt seed each run (reshuffles previewed layouts after a partial build). Reason: acts on the harm, needs no provenance.
- Q3 3a: the pre-pass first moves every affected site's file to its resolved version (unbuilt sites always; upgrade-listed sites when an upgrade is given), then scans occupancy. A module missing from the target table re-spreads a `seed` file on an unbuilt site and halts `VARIANT_ASSIGNMENT_INVALID` for `review`/`fixture` or built sites. The gate accepts the same `--upgrade` file as network-build and resolves versions through it. A `--reply done` run whose placements omit an affected site that already holds non-empty `photos.json` entries halts naming the site instead of writing empty entries. Rejected a hash-refresh mode (C's first view, withdrawn: adds a mode, build still halts) and skipping the version check (bundle-only, silent migration). Reason: removes the second pin at its source.
- Binding avoidance: migrate before any occupancy scan in both callers (lesson); keep `source: seed` and the five slots; proof through the real `runPhotoGate` and `renderSites` entry points.
- Standing dissent: none (C withdrew; B's points are folded in).
