# Brief: records-tests

## What

Rewrite the stale cases in `.claude/skills/_shared/libraries/satellite-review-records.test.ts` to the current P1-only record contract: drop `p2` from the base record fixture so the freshness and round-trip cases run against the record the writer produces today, and delete the cases of behaviors dcf95e7bf8 removed: the `assignment` kind and `profile` path, and the P2 peer freshness (`reviewComparing` / `failedReviewComparing` helpers, the peer-manifest changed and missing cases, the `p2[0].page_kind` rejection case). (A,B,C) No production file changes and no `package.json` change.

## Why

Tamdoma/tamdoma-framework#611: the file fails 23 of 42 cases at HEAD (charting proof R1). The cause is the reverse of the report's guess: dcf95e7bf8 (2026-10-27) removed the `assignment` kind and the `p2` record field on purpose, and the test file was last changed 68556b1931 (2026-10-22). No script runs the file, so nobody saw it. The production parser, schema and writer are correct.

## Done-criteria

1. Running the review-records library's unit suite by path at the leaf's head exits 0, and no case expects a record with a `p2` field or a finding of kind `assignment` to be accepted. (A,B,C,D)
2. Every behavior `satellite-review-records.ts` still has that a deleted or rewritten case covered (own-site freshness over build, dist and capture hashes and site package, round-trip, unknown-kind and schema rejection) is still exercised by a passing case; only cases of the removed behaviors above are deleted, each named in the implementation report with its reason. (A,B,C)
