# Phase history: final-shape check B, round 1

## Correction 1: admission-created hard breaks

Agreed.

## Correction 2: shared open-phase boundary

**FC-B1: distinguish direct-mode residue from a closed blueprint phase.** As written, “blocks only while its phase is in the current slot” also removes direct-mode vetoes whenever a blueprint context is available. That changes a consumer outside the closed-phase case. `skill-completion.ts`, `recordEffortEvidence` at `:871`, records a handoff without a phase as `direct-mode`; `completeDispatchResult:333` uses the same sentinel for gate findings. `verification-gate-failure.ts:99-110` currently keeps those mismatches blocking until their matching rerun. A resolved blueprint slot will never contain `direct-mode`, but that is not evidence that this work passed a blueprint close.

**Write instead:** “Apply current-slot membership to blueprint-phase residue, with all cohort members included. Direct-mode residue retains its existing blocking and rerun policy even when the workspace currently has a resolved blueprint. A checked completed walk has no open blueprint phases. Unknown attribution is not proof of a closed phase.”

## Correction 3: retention and timing

**FC-B2: moving the timing call before close also requires changing its reader.** `record-design-step.ts:96-106` reads only `attempt_records`, not the live completed dispatch. A first successful site-design attempt is still in `skill_dispatches` before close, so moving the call alone produces null elapsed time. After a same-handoff retry, its `.find` can instead select an older archived attempt. `run-satellite-live-replay.ts`, `runDesignPhase:1078-1093`, currently logs after `runBatchPhase`, whose `:880` advances the phase.

**Write instead:** “Before closing the site-design phase, record each returned dispatch's timing from its current live attempt in the existing design-step log. Update `record-design-step.ts` to read that attempt, and move the logging before `advanceChecked`. Delete the phase's state only after those log writes succeed.”

**FC-B3: an unconditional one-hour attempt prune can delete proof used by an active direct retry.** `step-commit.ts`, `resolveRetryTransfers:99-108`, reads every predecessor of the live record's window key. Its `:150-187` needs the predecessor's baseline, terminal snapshot and identity to transfer ownership. `hook-state-tracking.ts`, `openDeclaredOutputWindow:262-305`, prunes and preserves the previous same-key attempt when admitting a retry, and `finalizeDispatch:801` can invoke pruning for an unrelated completion while that retry runs.

Concrete case: a blocked direct attempt completes at minute 0, its retry starts at minute 59, and another completion triggers pruning at minute 61 while the retry is still active. Deleting the predecessor at its one-hour horizon removes evidence the retry's later freeze still needs. The retry's own live record has not expired. Today the preserved predecessor remains available.

**Write instead:** “Apply the one-hour horizon to no-blueprint attempt history that is no longer needed by a live same-window retry. Retain the predecessors consumed by `resolveRetryTransfers` until that retry freezes its ownership result or ceases to be live. Do not classify a legacy record as direct history merely because its blueprint attribution cannot be recovered.”

## Correction 4: incompatible phase flags

Agreed.
