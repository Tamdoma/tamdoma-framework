# Leaf review: hash-only-freshness (slot C)

## D1. Criterion 4 cannot be met by adding a fixture alone

Criterion 4 says the `review-failed` case is "proven by a `review-failed` fixture run by `bun test .claude/hooks/tests/check-satellite-live-replay.test.ts`", and design Owned lists only "`checkReview` and the new `review-failed` fixture". No existing fixture kind can produce the state the criterion needs (a `review_results` entry with `result: fail` and matching hashes):

- Evidence: `.claude/hooks/tests/check-satellite-live-replay.test.ts` `applyFixture`, inspected 2026-10-21 at main ff9c9a8ea. Fixtures are `{expect, note, mutate}` diffs whose `mutate.kind` must match a fixed switch (unknown kinds throw). The only envelope kind, `review-envelope`, duplicates an entry and refreshes `gates[2].repairs_sha256`. The generic `json-set` kind can set `review_results.0.result` in the envelope file but does not refresh `repairs_sha256`.
- Evidence: `.claude/workflow/scripts/check-satellite-live-replay.ts` `checkGates` and `checkSatelliteLiveReplay`, same date and revision. `checkGates` runs in the sync check list before `checkReview` and returns `shape-invalid` when the envelope bytes no longer match `gate.repairs_sha256`. So a `json-set` fixture on the envelope fails `shape-invalid`, never reaching the new verdict check. A `json-set` on `site-review.json` (as `review-hash-mismatch.json` does) also fails the criterion as written, because brief What and fork Q3a bind the check to the `review_results` entry, not the parsed site review.

Exact fix: add the test driver to the leaf. In brief What, add: "`.claude/hooks/tests/check-satellite-live-replay.test.ts` `applyFixture`: add a mutate kind that sets the named `review_results` entry's `result` to `fail` in the `gates[2]` envelope and refreshes `gates[2].repairs_sha256`, mirroring the `review-envelope` kind." Add the same file and function to design Owned. Criterion 4 and its command stay unchanged.
