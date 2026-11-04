# Merged notes: fork lost-receipt (A merge of A, B, C, D, 2026-11-02)

Tags name the seats holding a line. Peer tags cite lines in lost-receipt-B.md, lost-receipt-C.md, lost-receipt-D.md.

## Q1. How recheck closes an attempt whose receipt write was lost

### Options

- O1a Recover the receipt from the caller transcript (A,B,D). The admitted record keeps `session_id`, `tool_use_id`, `transcript_path`, `admission_position`. The caller transcript's user entry with `tool_result.tool_use_id === record.tool_use_id` carries `toolUseResult {status: "forked", agentId}` (recorded fixture `.claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl` lines 21 and 32, parsed by A 2026-11-02). Exact 1-to-1 identity. No tool_result means the call has not returned: refuse. Cost: one receipt reader in the CLI (outside any hook budget).
  - A variant (A): recheck applies the recovered receipt through the same receipt routine the hook runs (one function shared by posttool-skill and recheck: bind, fork stamp, held-stop drain and the hook's existing held-stop decision), then the record continues on the normal fork replay. No second bind path. B variant: bind and claim in one exact-attempt mutation inside recheck (B A4). D variant: call bindDispatchAgent, stampDispatchForked, releaseSlotDispatch, drainPendingStop from recheck (D 1).
- O1b Scan in-state stores (C). Take identity from `pending_skill_stops` / `agent_lifecycle` in the record's session, refuse on ambiguity. Rejected by A,B,D: neither store holds `tool_use_id` or window; worker children also hold pending stops; parallel siblings share the session (B O2, D Rejected A). C rejected O1a as an unverified, whole-file transcript read; A's fixture parse verifies the receipt field, and recheck is a CLI, not a hook.
- O1c Complete from DONE log and outputs without identity (none pick). DONE lands before the final turn and before children end (D Rejected B; B O3).

### Agreed parts (A,B,C,D)

- Terminal proof stays the shared `rejudgeLatestWorkerStop` (ledger order, no later start). No widened rule.
- The claim is taken inside the replay after terminal proof, as `replaySuspended` already does; the unconditional `has no claim and no blocking verdict` refusal in `main` goes.
- The completer (`completeDispatchResult`) does the rest: `evaluateAttempt` writes the unit-outcomes row, window close, freeze, finalize; then the existing `advance-phase --from ... --manifest ...` closes the phase (B A6, C evidence, D reason).
- `candidatesForStep` stops returning an already passed sibling ahead of an unfinished one (B A1, C rejected-4, D 3). D adds: when every match passed, keep returning them so the existing `completion already passed` refusal and `promotion-recheck.test.ts` stay (D pitfall 1). Several unfinished candidates still print selectors and act on none (B,C).

### Differences

- Merge `replaySuspended` and `replayForkCompletion` into one fork route (D 2, A). B: preserve replay-kind precedence (deferred first); merging does not touch it.
- Ledger has a start but no stop (SubagentStop also lost): D adds a transcript fallback with a live-child ledger check. B: identity recovery does not justify widening the terminal rule; such a record stays unresolved naming the missing stop (A agrees with B). Ledger pruned entirely: the existing legacy transcript rule applies (B Q3).
- Worker transcript path for effort rebuild when no suspended stop or evidence record exists: held stop's path when present, else `deriveAgentTranscriptPath` from the caller transcript (B E5, A).
- Missing `expected_pin` because bind never ran: the bind sets it from `getSkillEffortPin` (C P5); covered by reusing the hook's bind.

### Pitfalls and what removes each

- Wrong worker bound: exact tool_use_id receipt only; conflicting ids refuse (A,B,D).
- Running worker completed: no tool_result refuses; rejudge refuses a later start or live child (A,B,C,D).
- Suspended stop judged without its task snapshot: the held stop's suspended branch records `suspended_stop` exactly as the hook does (A variant), never an empty task list (B R3).
- Fresh replay claim tripping the five-minute "still running" guard: eligibility is judged before the claim (B R5).
- Pending stop pruned after one hour: the ledger stop stays authoritative; no retention change (B R2, D Q1 asks for rooting; A,B decline).

### Open questions raised

- C Q-X1/Q-X2: persist unbound ids before the bind; match `unbound_agent_id` at SubagentStop. A: a lock loss on the first write loses the ids too, so this does not remove the class; the replay does.
- D pitfall 3: `main`'s inline non-fork branch passes `argsPath: dispatch.window_key`, wrong for slot skills. Not this report's path.

## Q2. Change the live hook path or rely on the replay

### Options

- O2a Fold the fork stamp into the bind's mutation (B, C). Removes one strict write per receipt and the torn bind-without-stamp state. Rejected-bind unbound ids written in the same mutation (C P2).
- O2b One strict mutation for the receipt's bind, fork stamp and held-stop drain; slot release stays first and separate (A). Same direction as D, but keeps slot release apart because it must run even when the call is not a fork or later steps fail (B R8, D pitfall 1).
- O2c Collapse all four (slot release, bind, stamp, drain) into one transaction (D).
- O2d Bounded retry or higher LOCK_TIMEOUT: rejected (A,B,C,D). acquireLock already polls 50 ms for 5 s; the hooks have 8 s; dispatch-close lock.
- O2e Replay only, no hook change (none pick; B calls it defensible).

### Pitfalls

- Fewer writes sold as a cure: the claim is fewer acquisitions per receipt, not a measured timeout fix (B R9).
- Slot claim kept after an early failure: slot release stays before the receipt mutation (B R8).
- Moving completion work under the state lock: completion stays outside the receipt mutation (B O9).

### Open questions raised

- D Q5: `finalizeDispatchRecord` runs `finalizeDispatch` then `releaseSlotDispatch` as two writes on every slot-skill completion. Adjacent, slot skills only.
- C Q-Y1: same fold for `recordAgentStop` + `holdPendingStop` in SubagentStop. Adjacent.
