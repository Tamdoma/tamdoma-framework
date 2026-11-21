# Re-record cases for the finished-site-review family

## Question

Q5 Which paid sessions does the re-record of `.claude/hooks/tests/fixtures/finished-site-review/recordings/` run?

### Carries

issues/chart/repair-loop-closure/forks/rerecord-placement.md Taken and its three corrections (door record, not operator words); signpost 5a; needs row N1 (pending); lock #793.

## Findings

- A cold recording never exercises Step 2's carry branch (A,B,D).
- `capture.ts` hard-codes two cases with separate project paths; the store is project-local and `dependsOnHash` hashes absolute paths, so the carry round needs the same project, capture dir and store with unchanged design inputs (B rebuttal M6, D X11).
- Recordings are pinned `claude-sonnet-5-5`; `TEST_VERIFY_PIN` is `claude-opus-5-5` medium; the expectation flips at re-record (D F33).
- The recorded `session.json` files give no usage basis for a token cap (B rebuttal).
- `runSession` holds one denied-dispatch retry (B).

## Taken

A's pick under full autopilot, 2026-11-20, not operator words: 5a. Three paid sessions at the test-verify pin: `unacceptable` cold (carries the rerecord-placement cases: two failing routes with different member ids sharing one template source and one assembly unit, one `failing_checks` entry naming both, exact unit id and `path`, upstream compose and writer findings to operator); `acceptable` cold; `acceptable` second round on the same project, capture dir and store after an HTML-only edit to one route. The second round must observe at least one `reused: true` route with `prior_review`, the edited route `reused: false`, no capture read for a reused route, `site-review.json` `capture_id` equal to the manifest's, every manifest route listed with each carried entry equal to its `prior_review`, and `coverage_basis` `reused=<n>` equal to the manifest count. Bound for N1: at most 3 capture sessions, counting every `capture.ts` case run that reaches a paid session whatever its outcome, and at most 6 model launches including the driver's retries; no token cap without evidence or the operator's figure. Rejected 5b (two cold sessions): the carry branch stays unproven.

Correction 2026-11-20 (slots/final-check-B.md F6, slots/final-check-D.md DF5): `capture.ts` wipes the lane and the case's recording dir at start and has one acceptable destination, so the acceptable cold and second rounds run in one uninterrupted invocation that keeps project, capture dir and store between rounds, snapshots each round to its own recording dir with its own transcript and outputs, and uses a fixture dist whose published build identity matches after the HTML edit; both snapshots replay. Bound for N1 raised to at most 5 capture sessions (the three plus one redo of the acceptable pair), counting every session that reaches a paid model whatever its outcome, and at most 10 model launches including the driver's retries; a miss beyond that returns to the operator.
