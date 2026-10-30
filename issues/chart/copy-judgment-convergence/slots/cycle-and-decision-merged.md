# cycle-and-decision, merged notes (A, B, C)

Sources beside this file: cycle-and-decision-A.md, -B.md, -C.md. HEAD be6bb957cf, 2026-10-30.

## Q1 · What marks a cycle, where its state lives

Options:
- Phase entry (A,B). One entry of the walk into content-verify is one cycle. State in one script-owned file `00-network/copy-judgment-state.json` (B names it; A,B,C agree on one script-owned file beside the evidence) holding cycle identity, the snapshot of the latest routed verdict, its judged-entry baseline, the round count and any operator-authorized extra attempt. A different authoritative entry starts a fresh full judgment with count 0; re-dispatch, new handoff, rerun, restart, compaction and evidence change reuse the state. Missing or mismatched entry halts loudly, never a fresh timestamp (A,B). State is retained after a clean pass within the same entry (B). Read via `readEffectivePhaseSnapshot` in `hooks/infrastructure/phase-actor.ts` (B); A checked that skill scripts already import phase-actor (`admin-satellite-approve/scripts/resolve-gate.ts`, `admin-satellite-discard/scripts/discard-update.ts`, `_shared/scripts/context-build.ts`).
- State-file life with three endings (C). The cycle starts when the script routes a judged verdict and no state exists; it ends on an overall pass (script deletes the file), on `prepare-briefs.ts` writing briefs for a new generation (deletes it, only where briefs are actually written, not on NO_UNITS), or on an operator decision. No external identity. C rejected phase entry because the script cannot see it; A's import check and B F14 answer that. Cost: deletes in two scripts; a walk entering at content-review resumes an unfinished state with spent rounds (C accepts, logged).
- Ledger update cycle as identity or storage: rejected (A,B,C): no update cycle on the first build; it spans more than one verify pass; lifetime registry is the #465 home.
- Handoff id, evidence hash, verdict file presence: rejected (A,B,C).

Evidence:
- `verify-network.ts` readHandoff reads id, phase, outputs only; `copy-evidence.json` overwritten every run; nothing deletes `copy-verdict.json` (A Explore, B F16, C).
- `phase-actor.ts` WorkspaceStateSnapshot / readEffectivePhaseSnapshot / parseEffectivePhases carry blueprint, phase entry and bindings; advance-phase decide treats them as authoritative (B F14).
- `satellite-network/lib/update-cycle.ts` affectedSites / openCycleSite / closeCycleSite; `satellite-ledger.ts` CopyRepairRecord kept inert (B F15, C).
- `residue-triage.md` "The operator decides per problem": re-entering a slot voids earlier acceptances (A): the same boundary.

Pitfalls:
- Retries refill or double-charge the budget: charge each authorized repair wave once, consume an operator authorization once (B R9).
- Old verdicts or answers leak into a new cycle: bindings include the cycle identity and stored verdict revision (B R10).
- Script run without blueprint state: the verify route is ordered-only; tests seed real context, no direct-mode fallback (B R11).
- Corrupt or partly written state read as absent: atomic write; parse failure halts as invalid state, never a fresh start (C).
- Judge overwrites `copy-verdict.json` before validation: positions resolve against the script's stored snapshot (B,C).

Open: does "repair again" keep the latest scope or reopen a full judgment (B Q5: keep, within the same entry)? Named recovery for an invalid state file (C)? Is a declared operator hand edit a cycle end (C: no, ordinary changed pages)?

## Q2 · How the operator's decision closes the gate

Options:
- Residue triage as the one decision channel (A). At the bound, verify-network ends `HALT: INCOMPLETE` naming each residual; orchestrator halt.md STEP 4 already sends an exhausted failure to residue triage; the operator answers per finding `good enough` or `fix`, recorded by `record-residue-acceptance.ts`; the next verify run reads accepted-current dispositions and routes no repair for them, so it emits `repairs: []` and checkGateRule passes unchanged; `fix` opens one more bounded attempt for that finding. Cost: verify-network reads hook-state acceptances (precedent: skill scripts import hooks infrastructure); triage problem identity for a copy finding must work (`triageProblemId(kind, location, obligation, evidence_revision)` in `hook-state-core.ts`, used by residue-triage.ts buildTriageProblems).
- Residue acceptance records as authority plus a thin content-copy decision command and a close rule (B). Residuals emitted as operator dispositions separate from repairs; checkGateRule gains a content-verify check refusing while a disposition is unanswered, refused or stale; a thin command over the existing `recordAnswer` API records accept with reason, repair again (consumed once) or stop; bindings cover real source inputs. Cost: command, mapping, checkGateRule integration.
- Gate-local decision (C). The bound run halts and records an awaiting set in the state file; the operator's answers (accept with reason, repair again, stop) go to the closing rerun of verify-network as decision arguments, honoured only for awaiting references; accepted residuals are emitted as `operator_dispositions` with the reason and `repairs: []`, so checkGateRule closes unchanged; acceptance void if a named page's judged entry changed. Cost: gate-repairs mapping for content-verify, decision args and awaiting state. No advance-phase or triage change.
- Rejected by all: print dispositions with `repairs: []` and no answer check (closes before an answer); keep residuals in `repairs[]` (violates the lock, and blocks after an answer); mark exhaustion as a hard break (acceptance refused); hand-edit or forge a pass verdict (A,B,C).

Evidence:
- `advance-phase.ts` checkGateRule: refuses when the latest bound `repairs.json` lists repairs; never reads `operator_dispositions` (A,B,C). `v2-close-order.test.ts` exercises refusal and close for content-verify (C).
- verify-network halt path writes no `repairs.json` in the gate dir (C), so close is refused before any answer.
- `gate-repairs.ts` mapFindings: dispositions only for development-render-verify rendered_review operator; `repairs-envelope.ts` / `batch-lane.ts` carry and print them, exclude them from batches (A,B,C).
- `residue-triage.md` "The operator decides per problem", "Hard breaks are reported, never offered", "Recording answers"; `record-residue-acceptance.ts` parseAnswers accepts only `good enough` or `fix` (B F19); `residue-triage.ts` recordAnswer / residueDisposition / bindingsCurrent keep operator words, identity, entry and evidence bindings (B F18).
- `orchestrator/halt.md` STEP 4 routes exhausted failures through residue triage (A,C).

Pitfalls:
- Two decision channels: the halt goes to residue triage by halt.md, so a gate-local channel leaves the operator a triage answer that closes nothing (A, from C's own halt.md citation).
- Acceptance survives a page change: scope each acceptance to the finding and its pages' judged entries; a changed page re-opens it (A,B,C).
- Acceptance hides floor or other items on the same page: item-level separation (B R13, A,C).
- A `fix` or repair-again answer refills rounds repeatedly: consumed once, bound to attempt and evidence (B R13).
- A residual that routes nowhere: repair again changes nothing; only accept or stop end it (C).
- Proof: verify-network.test.ts cases plus one phase-close case in the style of v2-close-order.test.ts: refused before answer, closes after acceptance, floor defect still refuses, stale acceptance void, one extra attempt per authorization (B R14, C).

Open: is a reason required with acceptance (B,C yes; triage CLI has none)? Should an accepted residual carry into the next cycle (C: no; re-asked)? Is a hand fix by the operator a named recovery (C)?

## Where slots differ

1. Q1: phase entry (A,B) vs state-file life with three endings (C).
2. Q2: residue triage as the channel with verify reading acceptances (A) vs residue records plus a decision command and a close-rule change (B) vs gate-local decision args (C).
