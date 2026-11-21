# Brief: recorded-photo-identity

## What

#743. The media publisher resolves a page image named by its managed photo-record path, so a composition's mockup-enriched, direct or repaired image publishes.

- `dev-build-astro/scripts/site-media-publisher.ts` reviewed branch: after the bundle and brand lookups, an identity equal, after stripping leading slashes as the brand lane does, to a `photo-map.json` entry's `output_path` (assignment hash equals `output_hash`) or `source_path` (assignment hash equals `source_hash`) publishes that entry's derivative under the verbatim identity, as the brand alias does. For both kinds the bytes at `output_path` must hash to `output_hash`. Anything else still throws `SITE_MEDIA_DERIVATIVE_MISSING` by name. The bundle-closure step that filters reviewed assignments through `containedIdentity` is read and kept consistent with the new case.
- `dev-build-astro/subroutines/phases/site-media-map.md` `entries` output contract names the photo-record case beside bundle and brand.
- No change to `_shared/scripts/image-slot-assignment.ts` or composer instructions.

Observable outcome: Buffalo's shape (a custom fill naming the managed `output_path`) maps instead of halting.

## Why

#743: assign labels every custom fill `reviewed`, and the publisher honored `reviewed` only inside the bundle or brand lane, so a valid managed path halted `development-data-extraction-prep` two phases after the composer wrote it. Three writers produce such paths (Step 6b, the declared direct-mode `media_path` input, `targeted/missing-slots.md`).

## Done-criteria

1. #743 Expected behavior (the assigner and publisher agree on one identity): a custom composition fill naming a photo-map `output_path` in repo-rooted spelling, run through `image-slot-assignment.ts assign`, then `site-media-publisher.ts map` and `publish` with the same inputs and the bundle root bound, maps it and publishes bytes at the mapped public URL equal to `output_hash`; a fill naming the entry's `source_path` does the same (A,B; leaf-review-B LR4). Proof: cases in `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`, the `output_path` case failing on main.
2. An assignment hash that differs from the entry's hash for its path kind fails `SITE_MEDIA_DERIVATIVE_MISSING` naming the identity; derivative bytes that drifted from `output_hash` fail the same way; a path no record names fails as today, and the existing bundle-provenance and out-of-bundle cases keep their verdicts. Proof: the same test file.
3. With one slot naming the bundle copy and another naming the re-encoded managed path, so both reach one `.webp` destination with different bytes, the build stops `SITE_MEDIA_NAME_COLLISION` (A,D; leaf-review-D P5). Proof: a case in the same test file with the bundle bound.
4. A missing-slots repair fill and an ordinary pool pick that share one no-slash `source_path` identity publish one canonical entry for that key, each assignment validated against its own path-kind hash, and both assignment orders give the same map (A,B; leaf-review-B LR5). Proof: a case in the same test file.
