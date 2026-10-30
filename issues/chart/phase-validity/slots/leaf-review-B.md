# Phase validity: leaf review B

## refusal-no-break

**LR-B1 — The ledger claim and proof boundary are wrong.** The design says `pushBlock` appends the block-ledger line and proposes proving that through the rule's `run`. In `hook-logger.ts`, `pushBlock` only emits and pushes a diagnostic. `exitBlock` calls `appendLedgerLine`; `pretool-skill.ts` invokes that exit after enforcement. A rule-only invocation cannot prove brief criterion 1's ledger result. The design also calls the context-delivery recorder the only remaining dispatch-boundary hard-break writer, although `hook-state-tracking.ts`, `recordDispatchFailure` and `setEffortFailure`, still write execution and effort facts.

**Write instead:** “`pushBlock` preserves the structured rule refusal. The pretool hook's `exitBlock` appends its ledger record. Prove the ledger criterion through an actual scratch `pretool-skill` invocation; a direct rule invocation proves only its diagnostic and state effects. Preserve the context-delivery, execution and effort writers.”

## closed-phase-history

**LR-B2 — The new completion discriminator does not match phase advancement.** The binding Correction and design identify a completed walk through `snapshot.workflowState === 'completed'`. `hook-state-checkpoint.ts`, `advanceFromChecked`, instead writes `phase: completed` and `current_phase_index: phases.length`, without changing `workflow_state`. `advance-phase.ts`, `main`, performs no later workflow-state update. `walk-receipt.ts`, `buildWalkReceipt`, likewise derives `finished` from `snapshot.phase`. A normally completed walk can therefore retain `workflow_state: ready` and miss the proposed empty-open-set branch. This affects brief criterion 6 and the second check of the Correction itself.

**Write instead:** “After effective-phase resolution succeeds, recognize completion from the checked phase tuple: `snapshot.phase === 'completed'` and `snapshot.currentPhaseIndex === resolution.phases.length`. Do this before treating an out-of-range phase index as unknown context. Do not require `workflowState === 'completed'` or change the progression writer. Prove the existing completed-walk criterion using the tuple produced by a real final advance.”

**LR-B3 — Re-entry criterion 5 needs to distinguish retained legacy state from history the retention leaf deletes.** As written, it requires the earlier problem to block again after returning to A. The sibling retention contract deletes A's problem and acceptance on leave, so an ordinary leave/re-enter flow cannot have that earlier problem. `residue-triage.ts`, `residueDisposition`, can void a retained acceptance through its entry timestamp, but it cannot resurrect a deleted occurrence. Both leaves currently have no dependency and should remain independently fulfillable.

**Write instead:** “When legacy state still contains A's earlier problem and acceptance, entering A at a new entry voids that acceptance and the retained problem blocks. Re-entry does not recreate history deleted by phase-leave-retention. New findings in A require decisions for their own occurrence.”

## phase-leave-retention

**LR-B4 — The new missing-handoff ruling misses a hard-break replacement consumer.** The Correction says every relevant replacement reader skips an unreadable handoff, so only a live same-window retry can need an unattributed attempt. `residue-triage.ts`, `hardBreakReplaced`, disproves that claim: its `collect` function requires readable matching handoffs only when `key !== fact.dispatch`. The same-window archived-attempt loop passes `attempt.dispatch_id` as that key, and a clean completed attempt can replace the break even when its handoff is gone. No live `skill_dispatches` entry is required. After the new TTL arm deletes that attempt, an active phase's already-replaced execution/context break can become blocking again. This contradicts criterion 4's unchanged replacement results.

**Write instead:** “An unreadable handoff removes cross-window attribution, but same-window archived completion can still prove hard-break replacement. TTL cleanup retains that proof while the associated hard-break belongs to open work, in addition to retaining predecessors needed by live retries. The active replacement result must remain unchanged across pruning. Remove the Correction's claim that only same-window retry can consume these records.”

**LR-B5 — Criterion 3 promises recovery after expiry that the guard does not provide.** `hook-state-tracking.ts`, `openDeclaredOutputWindow`, calls `pruneSkillDispatches` before creating the incoming retry's live record. An expired archived predecessor with no live entry therefore fails the proposed guard at exactly that admission. If another prune has already deleted it, ownership proof is gone altogether. `step-commit.ts`, `resolveRetryTransfers`, has no other source for its baseline and terminal snapshot. The promised “retry admitted after that hour still receives predecessor page ownership” cannot hold under unconditional expiry whenever no live record protects the predecessor.

**Write instead:** “A retry admitted while its predecessor history remains within the retention horizon keeps that evidence while the retry is live, including after the horizon passes. Expired history with no active retry or replacement-proof consumer may be deleted. Prove ownership transfer for a retry that crosses the horizon while running, and expiry for an unreferenced record.” If preserving ownership for a retry first admitted after expiry is intended instead, the retention decision needs a different lifetime rule before handoff.

## single-close-contract

No disagreements.
