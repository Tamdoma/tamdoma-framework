# Slot B leaf review

Disagreements only. Draft root: scratchpad/hook-budget/ in this door session. E2 evidence: drafts, binding Taken/corrections and HEAD `4561e7959c`, checked 2026-10-29.

## transcript-positions

**LR-B1 — The inline position has consumers outside the named ownership.** Criterion 7 requires the pending entry's admission position to drive interval parsing. `buildInlineEvidence` calls findInlineInterval; its callers include skill-completion.ts recordEffortEvidence and effort-evidence-reconcile.ts reconcilePendingEntry, not just pretool reconciliation. The design changes the reader and producer but does not assign all input propagation. The recovery CLI can otherwise keep constructing an observation without the stored position. Existing pending-inline entries also predate that field.

**Add this exact architecture line:** “transcript-positions owns propagation of the stored inline position through InlineObservationInput/buildInlineEvidence and their pretool, skill-completion and effort-evidence-reconcile consumers; its outside-hook bootstrap reconstructs positions for legacy pending-inline entries where an admission position exists, preserving the explicit no-position case for positional skills.”

## admission-reads

**LR-B2 — The warning criterion leaves its observable trigger undecided.** Criterion 3 refers to a stated fraction, while architecture leaves that fraction open for the plan. It also does not distinguish a returning admission from a process the host kills before it can log. The leaf can implement a useful sensor without promising output from a killed process.

**Replace criterion 3 with:** “An admission returning before host cancellation emits exactly one structured warning when its elapsed duration reaches 75% of the unchanged 8s admission timeout, including duration_ms and stage_durations_ms; a returning admission below that threshold emits none. This criterion makes no logging guarantee after host cancellation.”

**Replace the architecture's final Open line with:** “The warning fraction is 0.75; stage_durations_ms records the measured admission stages without adding overlapping inclusive times.”

## gate-runs-outside-hooks

**LR-B3 — ‘Each declared gate’ includes gates that must not run on this dispatch.** Criteria 2 and 4 omit enabled/blocking and route/phase applicability. Existing gateBindingMatches selects routes/phases, and design-create-design-system declares different token-contrast bindings for default, satellite and targeted routes. Requiring every declaration would reject a correct route or execute checks against unrelated paths.

**Replace criterion 2 with:** “The gate-runner command, given a handoff path, resolves the live dispatch record and the enabled blocking gates applicable to its resolved route/phase, executes applicable gates lacking a current attempt-bound result, records each finished result with session/window_key/opened_at, and refuses a missing or already-claimed record.”

**Replace criterion 4 with:** “Completion judges a complete current result set for the dispatch's applicable enabled blocking gates as today; each required result that is missing or stale becomes unrun, and phase close refuses until the required evidence exists.”

**LR-B4 — No result payload is defined for the consumer to judge.** Existing GateRun stores coverage/freshness, not pass/fail. runVerificationGates records a GateRun on both success and failure; failures currently travel separately through failGate's checker problems. The new decision that the runner writes only run records therefore needs a failure payload. Adding only the three identity fields cannot preserve criterion 4's verdicts or criterion 6's deferred side effects.

**Add this exact state-contract line:** “GateRun retains the existing scope/freshness fields and adds outcome: { kind: 'passed' } | { kind: 'failed', output: string }; the runner stores the same failure evidence currently supplied to failGate without mutating triage, and completion derives the existing checker findings and acceptance verdict from that stored outcome before applying retirement.”

**LR-B5 — Naming the worker runner is not recovery after completion claims the attempt.** completeDispatchResult claims at entry, before checking gates. A completion missing results will therefore leave a claimed/blocked attempt, while criterion 2's runner refuses claimed records. Criterion 7 covers inline recovery, but the same contradiction affects an ordinary fork completion whose worker omitted the command.

**Add this exact notice-contract line:** “A missing-result notice names a command executable for the attempt's current state: the worker runner before completion claims it, and the validated recheck-completion or effort-evidence recovery command after claim/record loss; no notice prescribes a command that its eligibility rule necessarily refuses.”

**LR-B6 — The retained identity's producer is not owned by this leaf.** Criterion 7 depends on original identity/replay inputs being saved before the dispatch can disappear. Those inputs are created in posttool-skill.ts at openPendingInlineCompletion, not in pretool-skill.ts. transcript-positions owns adding the byte position there, but its contract does not promise the gate leaf's retained attempt/replay identity. Capturing it only later in pretool cannot satisfy the recordless case.

**Add this exact ownership line:** “gate-runs-outside-hooks also owns posttool-skill.ts pending-inline construction and the PendingInlineCompletion contract in hook-state-core.ts: capture the original gate attempt identity and replay inputs when the pending entry is created, and propagate them through pretool and CLI recovery.”

**LR-B7 — The final Open line reopens binding execution and direct-mode behavior.** The decision chooses a repeated resumable foreground command and rejects detached/async execution. The draft instead permits ‘background mode’ and leaves direct-mode behavior open. These change lifetime ownership and completion behavior, rather than routine implementation details. Current completion uses direct-mode when no phase exists; recheck's stepOf uses the skill name in that case.

**Replace the final Open line with:** “Workers use repeated foreground resumable invocations, each budgeted to finish at least one pending gate under its declared timeout; no background execution owner is added. Direct-mode completion uses the same applicable-gate, attempt and freshness rules, reports missing/failed results as blocked without phase advancement, and uses the skill name as the recheck step when no phase is declared.”
