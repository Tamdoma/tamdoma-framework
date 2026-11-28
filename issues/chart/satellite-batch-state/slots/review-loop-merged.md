# Merged notes: review-loop Q1-Q3

Sources: review-loop-A.md (written before reading), review-loop-B.md, review-loop-C.md.

## Q1. Where a repaired page gets its due review

- In-phase, under `content-verify` (A,B,C). The walk stays in one phase entry, so `copy-judgment-state.json` (keyed to `phase_entered_at`) keeps its rounds and accepts. The review's record sits under the phase whose close consumes its seal, which meets review-binding R2's open requirement. Effort failures go through `pendingRefusals`, failed results through `checkGateRule`'s `failure_evidence` scan (superseded only by a later clean record of the same skill), and a review that never sealed leaves pages due (B,C).
- Admission: a new optional phase key `reviews_with: write-review-copy` on `content-verify`, admitted by `phaseAdmitsSkill` (B,C). A proposed making `repairs_with` a list. B rejects that: three readers treat "defined" as "gate phase", and a non-string value is dropped silently by `optionalString`.
- Route and inputs: `phaseRouteForSkill` gives the second skill no route, so the handoff carries `route: satellite` (schema-checked) plus `writer_brief_path` and `writer_brief_section`, which today sit on `content-review` only (B,C). `posttool-core.ts` returns `repairs` under a `repairs_with` phase, so the review's pass does not advance (B,C). `resolveWalkRepairsPhaseMatch` never treats the review as a gate trigger (C).
- Close fix: `advance-phase.ts` `repairAcceptedByGateRerun` requires every non-repair record after a failed repair to match the gate's skill. The filter must skip `reviews_with` records (B,C). The gate handoff must be the latest record, so a review opened after the gate blocks the close (B K3). C would also refuse an unfinished earlier review record. A's reading: `checkGateRule` already scans unfinished and failed records of the phase (`advance-phase.ts`, the loop over `completed_at === undefined || failure_evidence`).
- Timing:
  - Review after every repair round, before the gate reruns. The gate halts on due pages before it collects copy evidence, so no judge reads text the review may still change (A,B).
  - Review only once the gate has no repairs left (`buckets.size === 0`), then halt `VERIFY_COPY_REVIEW_DUE` (C). Cheaper: #868 took 5 repair rounds before a clean gate, and C pays one review there instead of five. Cost: the judge reads pre-review text and must judge again after the review edits.
- In both timings the halt writes no `repairs.json` and leaves `copy-judgment-state.json` unchanged (B,C).
- Repair direction: `verify-network.ts` writes each page's finding items into the repair brief, which today carries only generic `remediesFor` strings. The items carry the judge's `direction` and the colliding passages. This needs a new field in `page-brief.schema.json` (`additionalProperties: false`). The review reads it through review-binding R7, and the lane gets one rule: do not restore what an item removed (B,C).
- Rejected (A,B,C): a return dispatch under `content-review` (its record sits under another phase, so a blocked re-review cannot stop the verify close) and a rewind to `content-review` (resets the bound and accepts, and deletes the dispatch records). Also rejected: a new post-verify review phase (C) and only-the-build refusing (B). 6b and 6c are not picked (signposts).

## Q2. What bounds the loop

- No limit is raised (A,B,C). `COPY_CYCLE_ROUNDS_BOUND = 2` and the gate-repairs staging bound stay as they are, and both survive because the phase entry is unchanged.
- No new bound (A,B). Inside `content-verify` a page becomes due only through a repair, because the review seals its own edits. So reviews never outnumber repair rounds. A finding a review edit causes routes a repair and counts under the existing bounds. B P6: findings that alternate between kinds are unbounded today, and the review adds an editor, not a new path.
- New bound (C): `review_rounds` capped at 2 in `copy-judgment-state.json`, which halts `VERIFY_COPY_REVIEW_BOUND`. Repeat gate runs before a seal do not count. Reason: alternating kinds slip past both existing bounds.
- Splitting a large scope (B P8): send `unit_ids` across sequential dispatches. Never raise a window. Parallel reviews would give the record two writers.

## Q3. Build, approve and reject

- The build refuses due pages: `render-sites.ts` calls the reader beside `assertBodyBindings`, before any ledger write, with its own halt code `SATELLITE_COPY_REVIEW_DUE` naming `site`, `page` and `rebind=content-review` (A,B,C). Reason: walks entering at `network-build` or `network-photo-gate`, and hand edits after verify (signpost 4a).
- Approve and reject also call it inside `assertReviewedBuilds` (B,C). B asks whether this is redundant if page files are build inputs. A's check: `build-record.ts` `currentBuildInputHashes` hashes `04-content/pages`, and approve refuses `SATELLITE_APPROVAL_BUILD_INPUTS_STALE` on any page change after the build. A due page cannot pass the build, and a later page change already stops approve. A's reading under 4a: no approve or reject call.
- Replays and fixtures (B,C): fixtures without prep read "no record" and are untouched. The update replay and cadence capture are covered by review-binding R3's seal. `record-fixture-weave.ts` and `record-satellite-write-stage.ts` also skip `content-review` with `advanceOrdinary`, so they need the same seal if they run prep (C). Twelve test files run `prepare-briefs.ts`, and the leaf must check each one (B P9).

## Proofs

- Deterministic (A,B,C): an admission rule test (admitted with `route: satellite`, refused without a route, not admitted in other phases). A gate test: a reassembled page halts the gate, no `repairs.json` is written, the state file stays byte-equal, and it proceeds after a seal. Close tests: a clean cycle closes; an effort-failed or failed review refuses; a failed repair followed by a clean review and a clean gate is accepted, red first. The repair brief carries its items and passes the schema. A build test.
- `inject-context --render` of the review handoff under `content-verify` resolves the satellite lane (B).
- Paid run:
  - B: the next `run-satellite-live-replay.ts` recording through `akrogon run-check`. Its gate rerun halts after this change unless a real one-page re-review runs, so the harness must change anyway. Only a real session proves the lane does not restore the planted sentence.
  - C: an optional narrow run of one scoped review on two synthetic pages.
