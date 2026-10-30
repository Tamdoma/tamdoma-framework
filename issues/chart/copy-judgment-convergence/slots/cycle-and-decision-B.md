# Cycle and decision: blind notes B

Independent notes, 2026-10-30, HEAD `be6bb957cf`. The judgment-bound “Taken” contract is binding. No peer notes were read, model calls made or tests run.

## Q1. Cycle identity and storage

### Pick, reason and cost

D3. Use the existing content-verify phase entry as the cycle boundary. Identify it by the network, authoritative workspace state path, blueprint and `phase_entered_at`. Resolve that identity from `readEffectivePhaseSnapshot`, checking the active phase/slot and network binding. A missing or mismatched authoritative entry is an explicit error, never a new timestamp or a handoff-derived substitute.

Store script-owned state at `00-network/copy-judgment-state.json`: cycle identity, latest committed verdict and its evidence baseline, repair-round count, and any explicitly authorized additional attempt. The session-written `copy-verdict.json` remains a proposed verdict. Validate it against the stored predecessor before committing it as the latest verdict. Positional finding references must resolve against that predecessor, not a file the session has just overwritten.

Re-dispatch, new handoff, collect/rerun, process restart and compaction reuse this state. A different authoritative phase entry starts a new cycle with a full first judgment and zero rounds. An old bound pass verdict cannot supply that new cycle's first judgment merely because the bodies are unchanged. Retain state after a clean pass through the rest of the same phase entry. Clearing it immediately would reopen a full judgment and refill the budget on another gate invocation.

An operator's “repair again” starts another bounded attempt inside the same cycle: reset its repair budget once while retaining the latest verdict, unresolved findings and baseline. This preserves the locked recheck scope. It does not silently reopen previously accepted copy for a full judgment. A later checked phase re-entry starts the next full cycle.

Cost: one domain state file and use of the existing phase identity, without a new cycle registry or ledger schema change. State updates and operator-attempt consumption must be atomic and idempotent. Charge each authorized network repair wave once, rather than each collect, receipt emission, handoff or site batch.

### Rejected options

O7. Ledger update-cycle ID alone. It does not exist for an initial network build, and an update cycle can span more work than one content-verify phase entry. Adding an initial-build surrogate produces two identity rules.

O8. Evidence hash, handoff ID, or disappearance of `copy-verdict.json`. Repairs change evidence, re-dispatch changes handoffs, and the session owns the verdict file. None is an authoritative boundary for replenishing the budget.

O9. A per-page ledger lifetime counter, or an automatic reset on clean judgment. The former can block later work. The latter lets another invocation in the same phase start over. Ledger storage itself is not forbidden, but there is no benefit to expanding it when the state belongs to one gate and already needs a saved evidence baseline.

### Evidence

F14. `better-than-training`, inspected 2026-10-30: `phase-actor.ts`, `WorkspaceStateSnapshot`, `readEffectivePhaseSnapshot` and `parseEffectivePhases`; `advance-phase.ts`, `decide`. Workspace state already supplies the blueprint, phase entry and bindings, and close treats the saved progression tuple as authoritative. This is an existing identity rather than another lifecycle to create.

F15. `better-than-training`, inspected 2026-10-30: satellite `lib/update-cycle.ts`, `UpdateCycle`, `affectedSites` and `openCycleSite`; `scripts/satellite-ledger.ts`, `NetworkLedger` and `CopyRepairRecord`. Initial builds have no update cycle. The retired copy records are retained only for compatibility and are not read or written. These facts reject a single update-cycle identity and revival of the old lifetime cap.

F16. `better-than-training`, inspected 2026-10-30: `verify-network.ts`, `collectCopyEvidence` and `main`; verify.md, “Collect” and “Verdict”. Evidence and verdict files are overwritten as the gate runs. A baseline needed for the next positional recheck must be preserved separately from those mutable inputs.

### Pitfalls and what removes them

R9. Ordinary retries refill or double-charge the budget. Persist the authorized wave and consumed operator-answer identity with the attempt. Re-emission reuses that authorization. A new handoff is not permission for another wave. An unsuccessful repair with unchanged bodies still receives the locked recorded-finding recheck and early-stop behavior.

R10. Old verdicts or answers leak into the next cycle. Include the authoritative cycle and stored verdict revision in their bindings. Initialize a new cycle explicitly when the phase entry changes, rather than treating a matching body hash as sufficient.

R11. Scripts are invoked without blueprint state. The published verify route is ordered-only. Require its real context and seed that context in existing isolated tests. Do not add a direct-mode identity fallback to keep tests green.

### Question missing from the fork

Q5. Does “repair again” retain the latest scope or reopen a full judgment? Pick retention within the same phase entry. A full restart is a checked phase re-entry, not an automatic side effect of another repair attempt.

## Q2. Legal operator decisions

### Pick, reason and cost

D4. Reuse existing operator-residue acceptance records and `residueDisposition` as the decision authority. Extend the content gate to emit residual copy findings as operator dispositions, separate from executable repairs. Add the corresponding content-verify check in `checkGateRule`: an empty repair list is insufficient while a named disposition remains unanswered, refused or stale. Verify and phase close must consult the same acceptance rule.

Represent each residual finding separately, bound to the network cycle, stored verdict revision/finding position and current evidence. Use existing artifact bindings to cover the actual source inputs, not only the generated `copy-evidence.json`: that file can remain on disk unchanged after a source page is edited. A fresh verify run recollects evidence and reruns the floor before producing a usable close receipt. Close must also reject an acceptance whose source bindings have since changed.

Offer three choices:

- A1. Accept this named residual with a reason. Record the real operator's answer, identity and date through the existing acceptance API. Keep the model finding visible as operator-accepted. It is not a model pass.
- A2. Repair again. Record the operator's authorization and consume it once to open the next two-round attempt from D3. Preserve the existing judgment baseline. A residual with no writable target still needs a legal remedy or stays at the decision point.
- A3. Stop. Leave the gate open and its residuals recorded. No acceptance or new repair budget is created.

The current answer CLI accepts only `good enough` or `fix`, with no trailing reason. Use a thin content-copy decision command calling the existing `recordAnswer` API to retain the reason and to bind/consume additional-attempt authorization. It writes no second acceptance database. Do not pretend the existing CLI already supports this contract, or expand the generic answer vocabulary just to represent stopping.

Floor findings and other checks remain executable, blocking repairs. Copy residuals must be separated at item level even when they share a page with another finding. Accepting one residual never suppresses another item on that page. Before an answer, completed verification reports a content decision pending, not an execution hard break. At the bound it emits no copy-repair work, as locked.

Cost: a narrow decision command, content-disposition mapping, and acceptance integration in verify and close. This is more work than printing a disposition, but it reuses existing persistence, answer recording and freshness rules rather than building a competing approval system.

### Rejected options

O10. Print `OPERATOR_DISPOSITION` and emit `repairs: []`. Today the close rule sees that as an empty repair list. Without a new acceptance check this can close before the operator answers.

O11. Keep residual copy entries in `repairs[]`, or mark exhaustion as an execution failure. The first violates the locked no-copy-repairs-at-bound rule and keeps phase close blocked even after an answer. The second creates a hard break that existing acceptance refuses.

O12. Hand-edit repairs away, forge a pass verdict, or introduce an independent acceptance JSON store. These lose the actual judgment or duplicate existing decision authority. Fresh deterministic checks plus a named, current operator acceptance provide the legal close path.

### Evidence

F17. `better-than-training`, inspected 2026-10-30: `_shared/scripts/gate-repairs.ts`, `mapFindings`; `repairs-envelope.ts`, `parseRepairsEnvelope`; `batch-lane.ts`, `repair`; `advance-phase.ts`, `checkGateRule`. Operator dispositions already have a carrier and are printed without batch work, but mapping is restricted to rendered review and close currently checks repair-list emptiness. Both producer mapping and the close predicate need integration.

F18. `better-than-training`, inspected 2026-10-30: `hook-state-core.ts`, `TriageBindings` and `ResidueAcceptance`; `residue-triage.ts`, `recordAnswer`, `applyAnswerToState`, `residueDisposition`, `artifactCurrent` and `bindingsCurrent`. Existing records retain operator words, identity, date, entry and evidence bindings. They distinguish accepted-current residue from stale answers and refuse hard-break acceptance.

F19. `better-than-training`, inspected 2026-10-30: `record-residue-acceptance.ts`, `parseAnswers`; orchestrator residue-triage.md, “The operator decides per problem”, “Hard breaks are reported, never offered” and “Recording answers”. The generic CLI accepts only two exact answer values. Its existing API is the reusable boundary for a reason-bearing domain decision.

F20. `operator`, read 2026-10-30: INTAKE.md, “Source: Tamdoma/tamdoma-framework#505” and “Agent findings”; `better-than-training`, inspected the same date: lesson history “A blocking verdict whose only recovery is illegal in the state where it holds”. The reported gate has no accept path. The repair must prove legal recovery in the actual held state, including after the walk advances, rather than merely record an answer.

### Pitfalls and what removes them

R12. Acceptance expires immediately on receipt regeneration, or stays valid after source edits. Bind it to the judged source state and finding, not the new gate handoff or transient log. Use existing artifact bindings for live sources. Preserve historical acceptance after phase advance under the existing disposition rule, so later build work does not resurrect a closed gate.

R13. One accepted copy finding hides floor failures, or an old “fix” answer repeatedly resets rounds. Separate residual copy items from all other repairs. Consume each new-attempt authorization once and keep it bound to the expected attempt/evidence. A repeated verifier invocation cannot grant itself work.

R14. Proof stops at the adapter. Extend the existing `verify-network.test.ts`, `phase-close.test.ts` and acceptance tests with the smallest real invocations needed: close refuses before an answer and after a partial answer, closes after all current copy residuals are accepted, still refuses an accompanying floor defect, rejects stale acceptance, and gives one additional bounded attempt per authorization. Also prove same-entry retries retain state and checked re-entry gets a fresh cycle. Show the current blocking path red before the fix. Use existing fixtures and runners, not new proof machinery. The locked model-stage known-acceptable/known-unacceptable proof remains required under standing design's recorded-output rule.

### Question missing from the fork

Q6. Can an accepted residual be read consistently by verification, phase close and later admission? Make this one shared disposition judgment, with an actual advance-and-later-admission proof for the existing veto-recovery lesson. Storing a decision alone does not establish that property.
