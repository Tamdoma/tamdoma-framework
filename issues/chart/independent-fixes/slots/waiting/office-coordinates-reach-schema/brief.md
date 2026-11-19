# Brief: office-coordinates-reach-schema

## What

A new script prints `facts/office-coordinates.yaml` from the profiles build of the saved business-info listings, with the builder's inputs and confirmations, printing nothing when the build stops (leaf review 2026-11-19) (A,D): one row per office of `facts/gbp-profiles.yaml`, `coordinates: {latitude, longitude}` for a storefront listing that carries them, null for a service-area office or a storefront without them. The blueprint records step Writes it after the profiles build. `check-business-facts.ts --scope local` requires it and refuses mismatched offices, non-null SAB and out-of-range or non-finite numbers. The schema planner stamps `[LAT]`/`[LONG]` per office route from it and binds a no-geo template variant where an office has none.

## Why

The schema plan leaves `[LAT]`/`[LONG]` open for every office because `build-gbp-profiles.ts` drops the listing coordinates it already reads (Tamdoma/tamdoma-framework#716).

## Done-criteria

1. Lock #716, "Coordinates are filled automatically, with no operator step": run on the three committed Buffalo business-info responses, the new script gives both storefront offices their listing coordinates and the service-area office null, with no operator input; `build-gbp-profiles.ts` stdout is byte-identical to before. Proof: the leaf's own cases in `bun test ./.claude/hooks/tests/ia-spine.test.ts` (records stage), red first.
2. The new script prints nothing and exits 1 when the profiles build stops on any office {T} (A,D). `check-business-facts.ts --scope local` refuses a missing file, a name or order mismatch, non-null coordinates on a SAB office, and out-of-range or NaN values. Proof: the leaf's own cases in `bun test ./.claude/hooks/tests/business-facts-check.test.ts`.
3. On hand plan fixtures run through `inject-schema-facts.ts` and `verify-schema-conformance.js`, a storefront office with null coordinates binds a no-geo variant and leaves no residual `[LAT]`/`[LONG]`, injected `geo` on each storefront route equals its office's coordinates, and SAB routes carry no `geo`. Proof: the leaf's own cases in `bun test ./.claude/hooks/tests/schema-spine.test.ts`, red first (leaf review 2026-11-19) (A,C,D).
4. The schema planner's reading is proven by re-recording `ia-spine/seo-planning/buffalo` and `schema-spine/recordings/producer-local` (and worker if its inputs change) from one real run each under the leaf grant, never hand-patched: the Buffalo plan stamps each storefront route's coordinates and gives the SAB route no `geo`, and the producer-local plan (one SAB office) has no `geo`. The ia-spine stage 9 joined-run cases pass on the re-recorded `seo-planning/buffalo`. Proof: the re-recorded fixtures replayed by `ia-spine.test.ts` and `schema-spine.test.ts` (leaf review 2026-11-19) (A,B,C,D).
