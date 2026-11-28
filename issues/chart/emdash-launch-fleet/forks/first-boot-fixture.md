# First-boot check 5 fixture (#908)

## Question

Check 5 writes fields and `body_prose` blocks only the kit site has and posts to a hard-coded `pages` collection. What fixture fits every converted site?

Research: better-than-training · `dev-build-emdash/scripts/verify-first-boot.ts` check 5 and `findEditable`; `run-acceptance.ts` field pick; seed field types `text`/`string`/... with no markdown flag (`lib/block-mapping.ts`, `build-seed.ts` `toSeedField`, B and C final checks); seed lookup `[".emdash/seed.json", "seed/seed.json"]`; collections carry `urlPattern`.

- 5a (recommended) Check 5 clones home's live entry into `home.collection` and writes all six test values (unicode, two lines, table `Col1`, nested list `Nested 1a`, link `/about`) into the first `type: "text"` field of a block home already holds, read from the seed at the existing lookup paths; no such field fails check 5 naming why. The served read uses the collection's `urlPattern`. No hard-coded fields, `body_prose` or `pages`. A non-201 logs the redacted body.
- 5b Gate markdown values on a markdown field type: the seed has none, so they would never be written.
- 5c First non-empty string field: can be a URL or enum (C).

Pitfalls avoided: a 404 served read on another URL pattern (B); writing prose into `href`.

Reply `5a`.

Challenge check: the six needles carry no escapable characters and survive plain and markdown rendering (B, C final checks).

## Findings

map-merged.md #908; map-rebuttal-C.md #908; final-check-B.md 2, final-check-C.md 2.

## Taken

A's pick under full autopilot, not operator words: 5a, corrected from the final shape with B's and C's item 2 findings (B,C). Reason: signpost 1a, fixture built from the site's own schema. Standing dissent: none.
