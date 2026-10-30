# Cycle and decision: B disagreement-only rebuttal

## F21. Deleting state on pass reopens the budget within the same phase entry

I retain D3 over C's state-file lifetime. A clean gate invocation need not immediately close the phase. If it deletes the state, another invocation before close starts a full judgment with zero rounds. That reopens already-judged copy and replenishes the budget without a new content-verify entry. Using file absence as the boundary recreates the reset problem the cycle must prevent.

Keep the terminal state for the rest of the authoritative phase entry. Brief regeneration is also insufficient by itself: the named phase boundary should determine whether it belongs to new work or the current repair attempt.

Evidence: `better-than-training`, inspected 2026-10-30: `advance-phase.ts`, `checkGateRule` and `decide`, separate gate execution from checked phase close; `phase-actor.ts`, `WorkspaceStateSnapshot`, already exposes that entry. `_shared/common-boilerplate.md`, “HALT Protocol”, shares one budget across skill rounds and re-dispatches.

## F22. Routing a HALT to triage does not create acceptable copy problems

A's option needs an explicit bridge from residual copy findings to individually acceptable triage records. The existing `HALT: INCOMPLETE` transport alone does not provide it. `verify-network.ts` currently turns its halt path into a `FAILED` execution log, emits no gate receipt and returns nonzero. Existing triage refuses acceptance of execution hard breaks.

I retain the completed-content-check outcome from D4. If A instead keeps the halt outcome, its proof must show separately recorded acceptable copy problems and a successful rerun that supersedes the failed dispatch. Merely citing halt.md STEP 4 or recording an answer cannot establish legal recovery.

Evidence: `better-than-training`, inspected 2026-10-30: `verify-network.ts`, `main`'s halt, execution-log and receipt-emission paths; orchestrator halt.md, “Producer-Defect HALT”; residue-triage.md, “Hard breaks are reported, never offered”; `residue-triage.ts`, `applyAnswerToState`. These distinguish reporting a failure from creating an acceptable content finding.

## F23. The merge narrows B's acceptance binding

The merged pitfall attributes acceptance scoped only to the finding's pages' judged entries to `(A,B,C)`. My D4 requires the named residual **and current evidence**, with live source bindings. That is stronger than binding only those pages' projected judgment fields.

The collected evidence includes read-only peers and full body hashes. A peer edit or a body edit outside the projected judgment fields can stale that evidence. The locked changed-page rule determines which new findings a recheck may raise. It does not authorize retaining an operator answer against different evidence. Nor is binding only the generated evidence file sufficient if sources change before it is regenerated.

Evidence: `better-than-training`, inspected 2026-10-30: `verify-network.ts`, `collectCopyEvidence`; `hook-state-core.ts`, `TriageBindings`; `residue-triage.ts`, `artifactCurrent` and `bindingsCurrent`. The first hashes every collected page body, while the latter can validate live source artifacts. Preserve B's requirement to prove stale-answer refusal through actual close, not only through the next verifier invocation.

## F24. Ledger identity and ledger storage were conflated

The merge says ledger update cycle “as identity or storage” was rejected by all. B rejected the update-cycle identity as incomplete for initial builds and chose a sidecar as cheaper storage. I did not reject ledger storage categorically or claim storage there inherently creates a lifetime counter. The defect is the wrong lifetime, wherever the counter lives.

Evidence: `better-than-training`, inspected 2026-10-30: `update-cycle.ts`, `affectedSites` and `openCycleSite`; `satellite-ledger.ts`, `NetworkLedger` and `CopyRepairRecord`. These establish absent initial-build update identity and retired per-page history, not a ban on cycle-scoped ledger data.
