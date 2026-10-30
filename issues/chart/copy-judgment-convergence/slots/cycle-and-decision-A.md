# cycle-and-decision, slot A notes (written before reading B or C)

Grounding: A's Explore reader (Haiku, 2026-10-30) plus A's own spot-checks of `advance-phase.ts` checkGateRule and pendingRefusals and `orchestrator/residue-triage.md`.

## Q1 · What marks a cycle, where the state lives

Pick: the cycle is one entry of the walk into the content-verify phase slot, the same boundary residue triage already uses ("re-entering that slot voids earlier acceptances", `residue-triage.md` "The operator decides per problem"). The copy state (latest verdict with its evidence baseline, round count, kept-finding references) lives in one file under `00-network/` written only by `verify-network.ts`, stamped with that entry. A run whose stamp differs from the current phase entry starts a fresh cycle (full judgment, count 0). Inside a cycle nothing else resets it: not a new gate handoff id, a re-dispatch, a restart or an evidence change.

Reason: it reuses an existing boundary with a legal meaning instead of inventing one. A content-review rework (the consumer's case: "after a content-review rework") re-enters content-verify, which is exactly when a fresh full judgment is due. State that dies with its phase entry cannot block later unrelated work (#465).

Cost: `verify-network.ts` must learn the current phase entry. Today no skill script reads phase entry (grep of write-satellite-content and _shared scripts for entered_at finds nothing); only hooks infrastructure reads hook state. Plan question: carry the entry in the gate handoff the orchestrator writes, or have the script read it from hook state through an existing helper.

Rejected:
- Ledger `update_cycles` (`satellite-network/lib/update-cycle.ts` UpdateCycle, opened by dilutor-opener, closed at deploy): it marks a site update, not a content-verify pass; a first build has no update cycle, and it lives across phases, the #465 shape.
- Gate handoff id or evidence hash: change every run (B, carried).
- The verdict file alone, cleared on a clean pass (C, carried): clean pass never comes on an exhausted cycle, and a rework that re-enters the phase would inherit an old count.

Evidence: `verify-network.ts` readHandoff reads `id`, `phase`, `outputs` only, no round; `batch-lane.ts` repair takes `<round>` positionally and no code maps it from state (Explore Q1, low confidence on the handoff writer, not found); no script deletes `copy-verdict.json` or `copy-evidence.json` (Explore Q2); `satellite-ledger.ts` still declares the unwritten `copy_repairs` (Explore F1).

Pitfalls:
- Stamp source missing on a run: refuse loudly (halt naming the missing entry) rather than default to a fresh cycle, since a silent fresh cycle refills the bound.
- Two writers of the state: only `verify-network.ts` writes it; the session writes `copy-verdict.json` as today and the script copies what it routes into the state.

## Q2 · How the operator's decision closes the gate

Pick: reuse residue triage, the existing per-problem operator decision. At the bound, `verify-network.ts` ends `HALT: INCOMPLETE` naming each residual copy finding (HALT Protocol exhaustion), the orchestrator's halt.md STEP 4 already routes an exhausted failure to residue triage, and the operator answers per finding `good enough` (accept) or `fix` (a new bounded attempt). Accepted findings are scoped to the finding, the evidence and the phase entry, and the next verify run does not route them, so it can emit `repairs: []` and checkGateRule (`advance-phase.ts`, "did not accept ... lists N repair unit(s)") passes. `fix` resets the round count for that finding only.

Reason: residue triage already has the semantics this needs: "Only the operator's per-problem answer creates acceptance", acceptance "never impersonates Coverage: complete and never skips unrelated gates", re-entry voids it, and `record-residue-acceptance.ts` is the real recording script. Extending `operator_dispositions` would add a second accept mechanism, and dispositions today are printed, never accepted, and ignored by checkGateRule.

Cost: the next verify run must read the acceptance. Acceptances live in hook state (`residue-triage.ts`, `hook-state-core.ts`) that no skill script reads today, so either `verify-network.ts` reads them through the hooks helper or the acceptance script also writes an accepted list into the copy state file. Plan or next-round question; I lean to one reader of hook state, no second copy.

Rejected:
- Extend `gate-repairs.ts` operator_dispositions to content-verify: printed only; checkGateRule ignores them; emitting them with `repairs: []` would close the gate before any answer (exhaustion as acceptance).
- A content-verify-only accept file the operator edits by hand: a second accept mechanism with no audit.

Pitfalls:
- Acceptance hides floor or other findings: scoped to the named copy findings; floor and other checks still route (B R3, carried).
- Acceptance survives a body change of an accepted page: accepted finding scoped to its pages' judged evidence; a changed page re-opens it as a new finding under judgment-bound's changed-page rule.
- Residue triage refuses hard breaks: a copy exhaustion halt must be a checker complaint, not a hard break, or acceptance is refused (`residue-triage.md` "Hard breaks are reported, never offered"; B R1 carried).
- Proof: red-first through the real gate: before an answer, close refused; after `good enough` via record-residue-acceptance.ts, the next verify run emits no copy repair for the accepted finding and checkGateRule passes; `fix` gives exactly one more bounded attempt.

Question: does residue triage's per-problem id work for a copy finding (finding reference plus pages), or does it need a problem-id shape from the checker? Plan question unless a peer shows it cannot.
