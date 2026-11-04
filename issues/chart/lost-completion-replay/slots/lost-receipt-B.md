# Seat B: lost receipt recovery

Blind notes. Inspected 2026-11-02 in `/home/ivan/Work/infra/tamdoma/framework`. No other seat's work read. The consumer workspace is unavailable, so the report's particular receipt and stop cannot be verified here. Recommendations below are proposed behavior, not delivered changes.

## Q1. Recover the exact attempt through the existing completer

### Pick, reason and cost

**D1. Remove the unconditional no-claim refusal for an admitted fork whose identity and terminal evidence can be proved. Recover its receipt, then use the existing fork replay and shared stop re-judge.** A missing claim means completion did not start. It does not establish that the worker is running or that it never ran.

The proposed flow is:

1. **A1. Select the attempt.** Keep the existing `(session, window_key, opened_at)` selector and replaced/archived refusals. For `--step` discovery, include unclaimed admitted attempts and exclude records already marked `completion_outcome: passed`. Several remaining attempts must print selectors and mutate none. Do not choose the newest, or a conveniently terminal sibling. Discovery can list an unresolved attempt without proving it eligible to complete.
2. **A2. Recover the identity from that call's receipt.** Use an already recorded agent identity when present. When binding never persisted, resolve the saved caller transcript using `recordTranscriptPath`/`callingTranscriptPath`, find the entry in the dispatch's session containing its exact `tool_result.tool_use_id`, and read the structured `toolUseResult` fork receipt. The recorded fixture uses `toolUseResult.status: forked` and `toolUseResult.agentId`, not an agent id inside the result's prose. Preserve a real task id when present. Refuse a denial, missing/malformed receipt or conflicting identity. No directory scan or same-session worker guess.
3. **A3. Reuse the terminal judge.** Match the recovered `(session, agent)` to `pending_skill_stops` and `agent_lifecycle`. Supply the held stop's transcript path, task snapshot and effort fields to the existing replay context when needed. Call `rejudgeLatestWorkerStop` rather than implementing another terminal rule. The latest ledger stop is chosen by array position. A terminal stop with no later start stands. A suspended stop needs its actual retained task snapshot and the existing child-proof logic. Never substitute an empty task list for a missing suspended-stop snapshot. If no ledger survives, only the existing, narrower `legacyTerminalEvidence` rule may establish terminality. Identity recovery does not justify widening that rule.
4. **A4. Bind and claim only the proved attempt.** Under the existing lease ordering, use a strict state mutation that rechecks the exact attempt identity, current claim, conflicting agent and relevant lifecycle evidence before recording recovered identity and the claim. A start or replacement between evidence collection and mutation must refuse. `claimDispatch(window_key)` alone does not validate the selector. Retain a suspended snapshot needed after a failed completion before removing a held stop. Do not drain the only replay inputs first. Preserve the fresh-claim refusal for another completion already in flight.
5. **A5. Finish through `replayForkCompletion` and `completeDispatchResult`.** Rebuild fork effort, retain recovered-child proofs and pass the original terminal report so HALT/failed evidence still vetoes. Establish the claim required by `recheck: true`, as `replaySuspended` already does. Keep gate execution outside the state/lease locks and consumption in the completer. Preserve the current replay-kind precedence.
6. **A6. Close through the existing phase path.** The completer must run `evaluateAttempt(handoffPath, resolvedLogPath)` and persist the missing unit-outcomes row, then perform its normal effort, context-delivery, log, gate, verification and finalization work. For this parallel phase, run the existing `advance-phase --from network-rendered-review --manifest <review-manifest>` afterward. It still requires current manifest coverage and no remaining pending, dispatch or triage blocker. A passed dispatch or DONE log alone does not prove phase closure.

Reason: the receipt supplies the missing correlation, and the existing stop judge and completer already own safety and side effects. This removes an admission-to-replay dead end without inventing a second completion system.

Cost: a caller-transcript receipt reader and recovery inputs for the existing replay, an exact-attempt bind/claim mutation, candidate filtering, and focused regression coverage. Old attempts lacking their receipt or sufficient terminal evidence remain unresolved. No worker rerun or manual hook-state edit is required for a proved attempt.

### Rejected options

- **O1. Remove the refusal and replay as an ordinary agent-less completion.** The completer then lacks fork effort/context evidence and the terminal check. Its own `recheck: true` claim requirement also returns no result unless a claim is established.
- **O2. Match the sole/latest pending stop or lifecycle entry in the session.** Neither store carries the dispatch's `tool_use_id`, handoff path or admission identity. Parallel b1 children make this unsafe even when their times are close.
- **O3. Complete directly from DONE plus output existence, or patch `completed_at`/unit-outcomes.** DONE does not establish stopped shells/children, current output revisions, effort or gate success. It bypasses side effects already implemented by the completer.
- **O4. Re-run the lost PostToolUse or worker wholesale.** Replaying the whole hook repeats slot release, lease handling, receipt drain and its separate completion branch. Re-running the worker collides with its surviving DONE log and can change output bytes under an idempotent outcome identity.
- **O5. Keep the current `--step` discovery and require selectors forever.** The selector is necessary for ambiguity, but it currently still hits the no-claim refusal. Keeping passed siblings as candidates obscures the unfinished work.
- **O6. Add a receipt journal, synthetic lifecycle events or a new completion command.** The transcript already preserves the receipt. The ledger and shared completer already define terminality and completion.

### Evidence, tier, source and date

All code observations and the read-only probe below were checked **2026-11-02**. Paths are relative to the repository above.

- **E1 — operator.** `issues/chart/lost-completion-replay/INTAKE.md`, source report #522: b2 has no claim/completion/outcome row, explicit replay refuses, bare replay refuses on an already-passed completion, and manifest close reports `network-variety` missing. This is reported evidence, not a local reproduction. The named related forks' **Taken** sections lock the shared re-judge, current ledger authority, admission-time record creation and no timeout increase.
- **E2 — better-than-training.** `.claude/hooks/posttool/subagentstop-skill.ts:61`, `handleSubagentStop`: records the stop through `recordAgentStop` before resolving a bound dispatch. With no binding, it holds the stop. Thus identity survives independently in the ledger and, if the hold write succeeds, in pending state. These writes can themselves fail, so survival is conditional.
- **E3 — better-than-training.** `.claude/hooks/infrastructure/hook-state-tracking.ts:1607`, `recordAgentStop`, and `:1644`, `holdPendingStop`: ledger keys and pending keys use session plus agent id. Pending state includes transcript path, effort, background tasks, rule outcome and stop-event index. `AgentLifecycleEntry` in `hook-state-core.ts:596` contains identity, launches, handback and event order, but no dispatch tool id or worker transcript path. These are terminal evidence stores, not sufficient receipt-to-attempt correlation.
- **E4 — better-than-training.** `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl:21` and `:32`: recorded host entries carry the correlated `message.content[].tool_use_id` alongside `sessionId` and structured `toolUseResult.agentId/status`. An in-memory parse found both fork receipts. These October recordings demonstrate the surviving representation, not the contents of #522's missing consumer transcript.
- **E5 — better-than-training.** `hook-state-tracking.ts:991`, `callingTranscriptPath`, `:1004`, `recordTranscriptPath`, and `pretool/declared-output-window.ts`, `openDeclaredOutputAuthority`: admission retains caller identity/path and, for current records, resolved transcript path and position. Reuse this resolution. Use a held worker path when available, otherwise derive from the saved main/caller root with `deriveAgentTranscriptPath`; do not apply the main-root derivation to an already resolved nested-worker path.
- **E6 — better-than-training.** `.claude/hooks/scripts/recheck-completion.ts:152`, `candidatesForStep`, admits claimed or suspended records, including passed siblings, and excludes a plain unclaimed b2. `resolveAttempt` selects the sole candidate. `eligibility` then rejects passed completions. An in-memory execution of those actual two functions with passed/claimed b1 and unclaimed b2 returned `candidates: [b1]` and `completion already passed`. The explicit selector bypasses discovery but reaches `main`'s no-claim refusal.
- **E7 — better-than-training.** `recheck-completion.ts:228`, `workerTranscript`, cannot currently find pending-stop or caller-receipt evidence. `:341`, `rejudgeLatestWorkerStop`, already owns terminal/suspended re-judgment. `:510`, `replaySuspended`, claims an unclaimed terminally proved attempt before completion. `:549`, `replayForkCompletion`, rebuilds fork evidence and invokes the shared completer. `hook-state-tracking.ts:852`, `claimDispatch`, checks a window and claim, not the full selector.
- **E8 — better-than-training.** `.claude/hooks/posttool/skill-completion.ts:196`, `completeDispatchResult`: claim barrier, fork evidence/context delivery, `evaluateAttempt`, log/HALT/gate checks, progression and finalization. `.claude/skills/_shared/scripts/unit-outcomes.ts:595`, `evaluateAttempt`, writes evaluator outcomes under its store lock. `recordOutcomes` deduplicates by request, attempt, unit and log fingerprint. `unitStatus` checks recorded revisions. `.claude/workflow/scripts/advance-phase.ts:461`, `checkManifestRule`, checks admitted manifest identity, evaluator coverage and unfinished/failed records. Its close decision also checks pending and triage obligations.
- **E9 — better-than-training.** Existing test sources: `subagent-stop-completion.test.ts`, “2c: reversed order holds stop then drains on receipt”; `fork-terminal-stop.test.ts`, “drain: a resumed worker stays open when its start shares the stop timestamp or precedes the hold write”; `phase-advance-replays.test.ts`, selector replacement/archival, ambiguity, suspended shells, later starts and equal-at terminal supersession tests; `promotion-recheck.test.ts`, fresh-claim refusal. These establish regression obligations. They were inspected, not executed in this read-only task.

### Pitfalls and what removes each

- **R1. False identity correlation.** Require the exact session/tool-result receipt. Pending or ledger identity alone never chooses a dispatch. Conflicting ids refuse.
- **R2. Evidence expiration.** Pending stops expire after the one-hour `DECLARED_OUTPUT_WINDOW_TTL_MS` in `prunePendingSkillStops`. `pruneAgentLifecycle` retains referenced workers, but an entirely unbound worker is not rooted by this dispatch. Resolve identity before pruning and use surviving receipt/transcript evidence. Missing proof remains unresolved. Do not promise indefinite recovery or add a retention scheme here.
- **R3. A suspended worker appears terminal because replay lost its task snapshot.** Carry the real pending/suspended fields into the shared judge. If those fields needed to prove terminality are gone, refuse. A latest stored terminal stop remains authoritative without re-evaluating stale tasks.
- **R4. A stale selector or concurrent start becomes a write to another execution.** Revalidate the attempt and relevant ledger state inside the mutation that binds/claims it. The lease lock is separate from the hook-state lock.
- **R5. Freshly recovered claim gets rejected as “still running.”** Test eligibility on the original state, prove terminality, then claim and invoke the completer. Do not send the recovery's own fresh claim back through the five-minute guard.
- **R6. Successful dispatch is mistaken for closed phase.** Verify both the missing outcome row at current revisions and the subsequent manifest close/phase transition. Preserve the unit-outcomes idempotency rule rather than assuming repeated evaluation refreshes changed artifacts.

### Questions the fork does not ask

- **Q3. What if #522's exact caller receipt survives but its ledger and held stop have expired?** My pick permits only the existing limited no-ledger proof. If that proof fails, the chart must record the unresolved evidence explicitly, rather than promise recovery from DONE alone.
- **Q4. What is the implementation's decisive acceptance case?** Seed admitted b2 with no agent, claim, completion or outcome row, plus a correlated recorded-format receipt and terminal stop. Keep passed b1 beside it. Verify bare-step selection, exact-selector recovery, one evaluator outcome, unchanged attempt identity and successful manifest closure. Add negative cases for wrong receipt/session, later start, running shell/child, missing suspended snapshot, fresh competing claim and replacement. These tests belong to implementation, not this note-writing turn.

## Q2. Reduce one duplicate live write, keep replay as recovery

### Pick, reason and cost

**D2. Fold the successful fork stamp into `bindDispatchAgent`'s existing strict mutation and remove the separate successful `stampDispatchForked(windowKey, true)` call in `posttool-skill.main`. Add no completion retry.** All production calls to `bindDispatchAgent` are receipt branches in this hook, so successful binding already has the evidence that the worker forked. Persist `agent_id`, real task id and `forked: true` together, including the created/replacement record branches.

Keep the rejected/unowned binding stamp that preserves real unbound ids. Keep slot release before binding, the held-stop handling and lease semantics. Do not combine the whole completion into one long state-lock transaction.

Reason: this removes one lock acquisition and full-state persistence per successful receipt without adding another lifecycle path. It also removes the partial state where binding succeeded but its separate successful fork stamp timed out. D1 remains necessary when the initial bind itself fails, as in the brief's central scenario.

Cost: a small change to the existing binder and removal of one hook call, with receipt/rejected-bind/slot tests. This is a deterministic reduction in writes, not a measured claim that contention or timeout frequency is fixed.

### Rejected options

- **O7. Add a bounded retry after the strict-mutation timeout.** `acquireLock` already retries every 50 ms for up to five seconds. Another full acquisition can take total wait beyond either hook's eight-second host timeout. It adds time pressure without supplying recovery after host termination.
- **O8. Raise `LOCK_TIMEOUT` or hook timeouts.** Conflicts with the carried timeout decision and does not remove duplicated work.
- **O9. Batch slot release, binding, stamp, stop drain and all completion into one transaction.** This expands lock hold time and risks moving transcript waits, evaluator I/O or progression into the state lock. It changes several established contracts without a contention trace.
- **O10. Leave the live receipt path entirely unchanged.** Replay alone fixes recoverability and is a defensible smaller scope, but the successful stamp is demonstrably redundant persistence of information already available in the binder. Prefer removing that write now.
- **O11. Add an asynchronous repair loop, receipt journal, state split or retention rewrite.** New ownership/state machinery is unnecessary for this recovery. State-size/lock-hold work remains outside this chart without measured evidence.

### Evidence, tier, source and date

Checked **2026-11-02**.

- **E10 — better-than-training.** `.claude/hooks/posttool/posttool-skill.ts`, `main`: successful `bindDispatchAgent` is followed by separate `stampDispatchForked` and `drainPendingStop` calls. `.claude/hooks/infrastructure/hook-state-tracking.ts:746`, `bindDispatchAgent`, and `:1240`, `stampDispatchForked`, each call `mutateHookStateStrict`. Production-call search found binder calls only in this hook's receipt branches. The successful stamp can therefore move into existing binding writes without a new receipt store.
- **E11 — better-than-training.** `.claude/hooks/infrastructure/hook-state-core.ts`, `acquireLock` and `mutateHookStateStrict`: five-second acquisition timeout, 50 ms retries, then propagated failure with no mutation callback run. `.claude/settings.json:151` and `:223`: PostToolUse Skill and SubagentStop commands each have an eight-second timeout. `refreshLease` in `session-lease.ts:328` uses a separate lease lock and throttles refresh. It is not the hook-state write this change removes.
- **E12 — operator.** `issues/chart/satellite-walk-unblock/forks/dispatch-close.md`, **Taken**, rejects raising the timeout and unmeasured state-size/hold-time work. The operator's supplied instruction favors removing redundant code. Neither establishes a measured contention improvement from D2.

### Pitfalls and what removes each

- **R7. Rejected binding loses its only receipt ids.** Retain the existing rejected/unowned stamp behavior. Only delete the successful-path duplicate call.
- **R8. Early failure retains a slot claim.** Keep `releaseSlotDispatch` before binding, including the failure and deferral paths. Do not fold it into a transaction that can be skipped or fail after the call ended.
- **R9. The live optimization is sold as guaranteed healing.** Verify one fewer successful-receipt mutation, and separately verify D1 with the bind absent. Any mutation can still lose its lock or be cut off by the host.

### Questions the fork does not ask

- **Q5. What observation would justify broader contention work?** A measured lock-hold/wait trace showing which mutation consumes the budget. Do not add instrumentation or a stress framework to this chart solely to justify that adjacent project.

Only this return file was written. The candidate/receipt probe ran entirely in memory. No consumer hook state was changed and no file-writing test suite was run.
