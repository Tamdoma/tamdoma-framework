# Design: records-tests

## Binding decisions, verbatim

From issues/chart/review-records/forks/map-locks.md, Taken:

A's picks, 2026-11-12, under full autopilot; consensus of A, B, C and D at the map. Not operator words.

- Q1: rewrite the tests. Drop `p2` from the base fixture so the freshness and round-trip tests run against the current record, and delete the tests of the removed `assignment` / `profile` path. Reason: dcf95e7bf8 removed the kind on purpose and no producer emits it (signpost 3a: a test that encodes a removed contract changes with the fix). Rejected: restoring `assignment` (revives a dead repair path, and the `p2` failures would stay).
- Q2: the stamp's `repairs` is `envelope.repairs.length`, the array the envelope holds; `result: DONE` stays. Reason: one counted thing (signpost 7a). Rejected: dropping the count (the operator reads the log); changing `result` (alters what the completion hook sees and breaks the repair loop, B,D; would be an N4 item).
- Q3: one owner. The writer no longer follows handoff output fallbacks for this gate, and every reader imports the one path function. How the phase close finds it is fork review-facts Q1. Rejected: requiring `report_dir` in the handoff (agreement by configuration, the cause of #589).
- Q4: reuse the approval's derivation, never a copy. Which entry point is fork review-facts Q3. Rejected: a STATUS-local allocation (the simulation is order-dependent, so a copy drifts).

From issues/chart/review-records/slots/review-facts-final-shape.md (fork forks/review-facts.md, Taken), Q4 Test wiring (pick 4a):

- records-tests rewrites the tests (map-locks Q1) and runs the file as its own leaf proof; no `package.json` change.
- Needs row N4 gains a late item, pending: add `satellite-review-records.test.ts` and the other library tests under `skills/_shared/libraries/` that run in no script to `test:audit-satellite-network` (a change to what blocks at merge). It holds no chart; an approval becomes new intake.
- Standing dissent: B, C, D wanted the wiring inside the leaf.

Excluded here, owned elsewhere: map-locks Q2 and Q3 and review-facts Q1 belong to `envelope-one-path`; map-locks Q4 and review-facts Q2 and Q3 belong to `status-facts`. Adding the file to any `package.json` script is the operator's (needs row N4, late item, pending) and is not in this leaf.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: the leaf is a test repair, so "delete a false or outdated expectation with its reason" governs it: the reason for each deletion is dcf95e7bf8, which removed the `assignment` kind and the `p2` field on purpose. "Delete a duplicate only after naming the test that still catches the same bug" applies to any rewritten case that overlaps another. The suite's red state at HEAD (proof R1) is the before state; the after state is the same command exiting 0. No machinery is built; the existing bun test runner is the proof.

## Leaf architecture

Owned surface: `.claude/skills/_shared/libraries/satellite-review-records.test.ts` only.

Contract under test, unchanged by this leaf: `satellite-review-records.ts` (record parser, `parseReviewEnvelope`, freshness checks) and the record schema it validates against. The schema rejects unknown properties, which is why a base fixture carrying `p2` fails every case built on it.

- Production `reviewFreshness` / `reviewFreshnessSync` compare only the reviewed site's own build, dist and capture hashes and site package and read no peer data, so the P2 peer-freshness cases test a removed behavior and go. (B,C)
- Open for the plan: which of the 8 `unknown kind "assignment"` cases collapse into one kept rejection case; it may use `assignment` or any other unknown kind, since criterion 1 only forbids expecting acceptance. (A,B,C,D)
- Open for the plan: whether any case reads a `profile` field that the current record still carries under another name.

Exclusions: no change to `satellite-review-records.ts`, the schema, the writer, or `package.json`. `envelope-one-path` may change `satellite-review-records.ts` to import `reviewEnvelopePath` from `network-paths.ts`; if it lands first, rebase onto it and rerun the suite.

Held disagreement: C and D asked that each leaf carry only its own reports in `sources`. Kept as drafted: shapes.md gives a report one completion owner (here the issue `review-records`) and puts its identity on every leaf beneath that owner, so each report closes when the issue completes. (A)
