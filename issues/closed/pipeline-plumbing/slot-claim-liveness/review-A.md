# Review A: slot-claim-liveness

Base `a61f027e07314309da5a2f4254ea571cad140dcc`; reviewed head `5a42f39ee`.
Evidence: `check slot-liveness-tests: 0 implementation/check-slot-liveness-tests-1793227855980-1712338.log` (36 pass); `akrogon verify` green on `5a42f39ee`.

## Fixes

F1 — A reclaimed claim still counts toward the session cap, so an ended slot is refused at exactly the #467 boundary.
`claimSlotDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`, the strict mutation) counts `live` over `state.slot_dispatches` *before* the replace writes the new record, so the ended claim being replaced is included: a session at `session_max_claims` whose claim on `meta-batch-slot-1` ended (tool_result in transcript) re-dispatches on that slot and gets `reached the slot claim cap of 5` instead of the reclaim. Realistic source: the reported stall — five finished `meta-batch-slot-*` batches hold their claims, the orchestrator re-dispatches on one of those same slots and is refused by the cap; reclaim only helps a session *below* the cap, and the pool still drains to zero. Consequence today: the leaf's symptom persists at the cap boundary; criterion 1 fails in the exact configuration that caused the incident. No test covers at-cap reclaim (plan D4 said "a reclaimed claim never counts toward the session cap"; the diff counts it). Fix: exclude the held claim being replaced from the `live` count, and add a cap-boundary case (session at cap, one ended claim, re-dispatch on that slot admits).

## Nits

N1 — A session at cap with an ended claim on slot-1 re-dispatching on a *different* free slot (slot-6) is still refused by the cap: reclaim scans only the colliding key, never sibling claims. Deferred: the design scopes the scan to the current claim key (one streamed transcript read per collision); a session at cap self-heals sequentially as each held slot is re-dispatched, and #467's operator flow already picks the lowest free slot first. Evidence to promote: an observed stall where every held slot is re-tried before a free-slot dispatch.

## Verification judgment

Planned proofs ran through `bun test ./.claude/hooks/tests/slot-dispatch.test.ts` as `plan.md` names; the three corrected denied-dispatch cases cite criterion 1, the changed behavior the leaf itself introduces — legitimate expectation correction, kept as own commit with trailer.

## Docs

No `AREA.md` in the diff; `.claude/hooks/AREA.md` names no slot-claim paths and `parallel.md`'s occupied/cap wording still describes the changed surface accurately. No documented behavior changed beyond what the brief requires.

## Verdict

fix
