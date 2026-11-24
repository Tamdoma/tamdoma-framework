# Final-shape check: hook-guards (Slot C)

Four concrete defects in the binding decisions as written:

1. **Lock deadlock if `deliverableRefusal` runs inside `withProgression` (`approval-record.md` 2a)**
   - Path/symbols: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` `resolveGateTransition` -> `withProgression` -> `mutateHookStateStrict` (`hook-state-core.ts:1101` `acquireLock`); `.claude/hooks/infrastructure/deliverable-verification.ts` `recordDeliverableOutcome` -> `saveTriageProblems` (`residue-triage.ts:230`) and `mutateHookStateStrict` (`deliverable-verification.ts:547`).
   - Consequence: `acquireLock()` is non-reentrant; placing the deliverable check inside `withProgression` throws `Strict mutation lock acquisition failed` on every approve/skip. Fix: run `deliverableRefusal` inside `resolveGateTransition` *before* `withProgression`, or mutate `state.triage_problems` directly inside the callback without nested `mutateHookStateStrict`.

2. **Satellite callers break on required `phase` / `approval_skill` unless both call sites are updated (`approval-record.md` 2a)**
   - Path/symbols: `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts:213` (`approveSatelliteGate`) and `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:38` (`rejectSatelliteGate`, 0.3.0 approve branch) both call `resolveCheckpointGate({ action: 'approve' })` with neither `phase` nor owning skill name; `userprompt-controls.ts:275` (`handleCheckpointOverride` `skip`) carries no user-supplied phase.
   - Consequence: Requiring `phase` and `approvalSkill` in `resolveGateTransition` breaks both satellite scripts (Pitfalls mentions only `admin-satellite-reject`'s `approval_skill`, not `phase` on both) and breaks `SKIP` unless `phase` is optional on `skip` and both satellite call sites pass `phase: 'network-human-gate'` + `approvalSkill: 'admin-satellite-approve'`.

3. **Prompt stamp consumption split from `resolveGateTransition` is racy / loses stamps on refusal (`approval-record.md` 1a/2a)**
   - Path/symbols: `approve-checkpoint.ts` vs `hook-state-checkpoint.ts` `resolveGateTransition` (`mutateHookStateStrict`).
   - Consequence: If `approve-checkpoint.ts` checks and marks the prompt stamp consumed outside `resolveGateTransition`, consuming before refusal burns the operator's prompt when deliverables fail, while consuming after allows two approvals from one prompt on crash/concurrency. Fix: pass the prompt id into `resolveCheckpointGate` and mark it consumed inside `resolveGateTransition`'s single mutation only on `status: 'resolved'`.

4. **Reconciling an open `effort_failures` entry leaves the dispatch blocked and fails on non-handback forks (`effort-evidence.md` 3a)**
   - Path/symbols: `.claude/hooks/posttool/skill-completion.ts:400,403,424` (`putDeferredProgression` runs only on `status === 'unverified'`, not `'mismatch'`, so `finalizeDispatchRecord` stamps `completion_outcome: 'blocked'`); `.claude/hooks/scripts/effort-evidence-reconcile.ts:136,377` (`applyDeferredProgression` is a no-op with no `deferred_progressions` entry; `rebuildInput` passes `lastAssistantMessage: null`); `.claude/workflow/scripts/advance-phase.ts:338` (`attemptEvidenceClear` rejects `completion_outcome: 'blocked'`); `.claude/hooks/infrastructure/effort-evidence.ts:428-444` (`lastEntryClosesRun` returns `false` without `lastAssistantMessage` on any fork that did not end in `SubagentHandback`).
   - Consequence: (a) Reconcile clears `effort_failures`/`effort-veto`, yet the phase still cannot close until `recheck-completion.ts` re-evaluates the dispatch (or `skill-completion.ts` also defers/reconcile re-runs completion); (b) a false mismatch on any non-handback fork (e.g., future reader bug on `final-reply` worker) rebuilds as `unverified` and can never clear via reconcile unless `buildForkEvidence` / reconcile accepts `inspectWorkerTranscript` `'final-reply'` terminal.

No other defects found: `approval-record.md` 3a and `effort-evidence.md` 1a/2a break no other consumers and satisfy all locks.
