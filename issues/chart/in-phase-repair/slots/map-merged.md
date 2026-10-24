# Merged map: in-phase-repair

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md, both audits. Tags name the seats whose own map holds the point.

## Root causes

- RC1 Shared stop default: `common-boilerplate.md:232-235` "Blocking error", `:249` "When in doubt, HALT", `:273` "If ANY criterion fails: HALT: INCOMPLETE". No split between the agent's own defective output and a blocker it cannot supply. (A,B,C)
- RC2 `halt.md` knows only missing inputs, and its road ends at the user (`:5`, `:12-16`, Steps 3-5). The supersede-by-later-dispatch machinery already exists (`:20`). (A,B,C)
- RC3 Repair lane drops non-batch producers to the operator (`parallel.md:197`), while the direct-owner pattern already exists one paragraph later (`:199`). (A,B,C)
- RC4 Detectors that emit repairs then print HALT, which batch-lane correctly refuses (`composition-slot-audit.md:134`/`:142`, `batch-lane.ts:444`). The satellite review routes by finding kind, not fixability. (A,B,C)
- RC5 Local text forbids retry: cadence "exactly once" (`admin-satellite-publish-cadence/SKILL.md:34`, `:39`, `:55`), disavow "do not retry by editing run files", dilutor-fit "surface verbatim and stop", forms-provision "operator fixes the briefs", status pages to operator. (A,B,C)
- RC6 No shared bound. Only local ones exist: `REVIEW_PROFILE_BOUND` (`verify-rendered-review.ts:697-718`) and `MAX_VERIFICATION_REPAIR_ROUNDS = 3` (`run-satellite-update-replay.ts:630`). (C)

## Options per question

- Q1 Where the rule lives.
  - Shared rule in the boilerplate HALT Protocol, with Acceptance and `halt.md` pointing to it, and local contradicting stop text deleted. (A,B,C)
  - A new generic repair dispatcher or script. Rejected (B,C) because most producers are model dispatches and it adds routing state.
  - Per-site loops. Rejected (A,B,C) because they drift and the next detector reopens the hole.
- Q2 Bound.
  - 2 repair rounds, counted per check per unit. (A,B,C; C low-medium confidence)
  - 1 round. (C option, matches the profile precedent)
  - 3 rounds. (C option, matches the replay constant)
  - Counter home:
    - B: an existing execution record, with no new store and no reset on a new error token.
    - C: a persisted counter, rounds recorded in the log, and a repeated finding counts as exhaustion even with rounds left (R8).
- Q3 Exhaustion.
  - C: HALT to the operator carrying every round's findings.
  - B: an honest failed return with evidence and no acceptance, asking the operator only for a specific fact, permission or decision.
  - Both forbid treating exhaustion as acceptance. C rejects a non-blocking operator disposition (`finished-site-review.md:134` lets operator findings close as pass).
- Q4 Can-supply test.
  - An ownership test stated once (B,C): the artifact was produced by this run, every repair input is on disk and approved, and no new fact or decision is needed. Code allowlists rejected (B,C).
  - B adds: no repeat of an uncertain external effect, and repair only before the mutation point (R6). C agrees (R7).
- Q5 Recheck. The same detector reruns on the repaired artifact, plus every freshness or binding check the repair invalidates (B D5, C R6). Producer assurance or an old receipt is not a recheck (B R3, C R3). (A,B,C)
- Q6 HALT vs FAIL. A repairable finding is a FAIL with repairs, HALT is kept for causes the agent cannot supply, and the `batch-lane.ts:444` refusal stays. (B,C; A agrees)
- Q7 Repair scope. Script producers rerun whole, and model producers get targeted repair of only the flagged parts (`parallel.md:196`). (C; B agrees via "smallest producer-owned artifact")
- Q8 Log identity. In-dispatch rounds stay in one dispatch and one log, with rounds recorded in the body. Cross-dispatch repair uses a fresh handoff and log_path (`halt.md:110` precedent). (C; B Q5 prefers continuation when the session is alive)
- Q9 Chart scope.
  - B: in-phase only. Gate-emitted variants (H9 gate form, H10-H12, H17 gate form, H20, F1, F11, F12) are deferred as phase-gate work, and prior-phase regeneration, redeploys and remote pulls (F8, F10, F17, F19, U-items) stay conditional.
  - C: include gate sites that halt instead of emitting repairs as "own route" work, because the operator's switch-on says errors found during phases go to the agent.
  - The two differ on this point.
- Q10 Proof.
  - B: no paid run. Fixtures for every script route, a static trace for the text rule, and any model-compliance claim narrowed.
  - C: fixtures for all machinery, plus one small paid run to show a model follows the new text.
  - The two differ on this point.

## Evidence A added

- Cadence rerun safety (B R6, C Q2). `run-drip-cadence.ts` asserts proposal agreement at `:495-513` before the only writes, `updateNetworkLedger` at `:603` and `appendFileSync` at `:614`. A refused proposal therefore writes nothing, and `UPDATE_CYCLE_OPEN` already prevents a second cycle. A producer re-dispatch plus one more engine run is safe.
- `BLOCKING_ERROR` appears once in the repo, in the boilerplate code list. No script matches on it (C's low-confidence deletion question).

## Open questions carried

- In-phase rounds and gate-lane rounds on the same unit: shared bound or separate? (C Q3)
- Is a repaired-defects trace at phase close wanted? (C Q4)
- What is authoritative when an operator edit and agent drift both exist? (B Q1)
- Should repeated defects across runs become a framework defect report? (C Q5)
