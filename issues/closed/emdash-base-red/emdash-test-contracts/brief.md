# Brief: emdash-test-contracts

## What

Six emdash conversion tests fell behind three deliberate product changes. Update them to check the current contracts, with no product code change:

- Content fixture setup and import setup pass the fixture's composition maps to write-profile, which requires them since 65c9ec983.
- The seed build happy path expects the shared fixture's two gallery images, added in 7a10e4153.
- The route-cli launch stub answers the post-import liveness probe on `/`, added in 0af9d2af5.

## Why

On main, `bun run test:emdash-conversion` ends with 588 pass and 6 fail. The fails are stale tests, not product bugs. The four setup failures also hide every later test in their files. Nothing before merge runs this directory, so they went unseen.

## Done-criteria

1. Content and import fixture preparation supplies the existing `inputs/composition-maps` directory to write-profile, and profile generation succeeds with its required-argument and conversion-fit checks unchanged. (A,B)
2. Seed-build verification accepts the shared fixture's two gallery images by source with their metadata, using expectations independent of the production media-plan helper. (A,B)
3. CLI launch verification completes through gate closure after the real post-import liveness probe receives HTTP 200 and `text/html` from GET `/`. Unexpected stub paths continue to return 404. (A,B)
