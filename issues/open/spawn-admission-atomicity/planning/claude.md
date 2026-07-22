# Position

The brief's two bugs are the same defect seen from two sides: the framework treats volatile, single-writer state (`pending_spawn_gate_id`, an eager `authorized_handoffs` entry) as if it were durable truth about the world. The fix in both workstreams is to make the ledger converge on observed reality instead of trusting a single write.

On the open fork (confirmability shape), I recommend **both** the `confirmIntentGate` fallback scan **and** the `blockPendingGate` pointer re-arm — not either alone.

- Fallback alone is insufficient in ordering terms but is the actual bug fix: the operator can type `PROCEED` at any moment while a gate exists, including before any next block re-arms anything, and the implicit branch resolves only `state.pending_spawn_gate_id` today (`.claude/hooks/infrastructure/hook-state-gates.ts`, `confirmIntentGate` implicit branch).
- Re-arm alone is insufficient because it only repairs the pointer at the next blocked spawn attempt; a `PROCEED` typed between pointer loss and the next attempt still lands on `proceed-no-gate` (`.claude/hooks/userprompt/userprompt-controls.ts`, `handleAcceptedProceed`).
- Together they close both windows: fallback makes confirmation reachable regardless of pointer state; re-arm restores the invariant the block message asserts ("Type PROCEED to continue" is only honest if the pointer or the fallback can find the gate) (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `blockPendingGate`).

The fallback must be narrower than `getDefaultPendingIntentGate` as currently written: that helper returns any unconsumed gate including aliased batch gates (`.claude/hooks/infrastructure/hook-state-gates.ts`, `getDefaultPendingIntentGate`), but an implicit bare `PROCEED` must never confirm an aliased gate — aliased gates demand `PROCEED B<n>` by design. The implicit fallback should scan for unconfirmed, unconsumed, **alias-less** gates; exactly one candidate confirms, zero returns `no_pending_gate`, more than one returns a distinct ambiguity reason so the operator is told which aliases are pending rather than the framework guessing.

# Recommended Direction

Workstream A — confirmability:

1. In `confirmIntentGate`, when the implicit path finds no gate via `pending_spawn_gate_id`, run the narrowed alias-less fallback scan described above; also repair the pointer to the found gate as a side effect so subsequent state readers agree (`.claude/hooks/infrastructure/hook-state-gates.ts`).
2. Add a small gates-module helper (e.g. re-arm of `pending_spawn_gate_id` for an alias-less gate id) and call it from `blockPendingGate`; the enforcement rule should not hand-edit hook state inline — state writes live behind the `hook-state` facade per the module's own layering (`.claude/hooks/infrastructure/hook-state-gates.ts` is the private module behind the `./hook-state` facade).
3. With both in place, `proceed-no-gate` is reachable only when genuinely no alias-less pending gate exists, which is exactly the brief's acceptance criterion.

Workstream B — two-phase provisional admission (shape operator-locked):

1. Extend `SpawnAuthorizationRecord` with an execution marker (e.g. `executedAt?: number`; absent = provisional) — a type change in `.claude/hooks/infrastructure/hook-state-core.ts` (`SpawnAuthorizationRecord`).
2. `consumeIntentGateAndAuthorize` and the other admission writers keep writing at PreToolUse, but the record is provisional by construction; no second write happens unless the spawn is observed.
3. Finalize in the PostToolUse Task pass: `posttool-task.ts` already parses the handoff file out of the Task prompt and carries `handoff.id`, and already closes the declared-output window there — finalization is one more call at the same site (`.claude/hooks/posttool/posttool-task.ts`, `resolveTaskOutputContext`; `closeDeclaredOutputWindow` import).
4. Reclaim (operator-locked: supersede-on-retry + TTL, retry rides the original PROCEED): in the spawn rule's admission path, a `currentHandoffAuthorized` hit whose record is provisional is not a duplicate — it is a stranded admission; re-admit the same handoff, refreshing `authorizedAt`, and emit a distinct notice (e.g. `spawn-reclaimed`) so the log shows the denial happened. Executed records keep the unconditional `duplicate-handoff-id` hard gate (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `classifySpawnAuthorization` — the boolean `currentHandoffAuthorized` input becomes a three-state: none / provisional / executed).
5. TTL for abandoned strands follows the existing timing convention: a new `TIMING_DEFAULTS` key alongside `spawn_gate_ttl_ms` (`.claude/hooks/infrastructure/gates.ts`, `TIMING_DEFAULTS`), applied lazily wherever provisional records are read, matching how gate expiry is checked today rather than adding a sweeper.

# Risks

1. **Spawn ran but PostToolUse never observed it** (worker crash, session end mid-flight): the record stays provisional, and after the TTL a re-dispatch would ride the old confirmation — a real double-spawn window. Severity: low likelihood, bounded by TTL. Mitigation: pick the provisional TTL comfortably longer than a typical spawn round-trip, and have the declared-output window machinery (which already tracks expected outputs) feed finalization as a second observation channel where available.
2. **PostToolUse handoff parsing misses** (`handoffPath` not extractable from the prompt): finalization silently skipped, same exposure as risk 1. Mitigation: the finalizer should also accept the handoff id recovered from the declared-output window close path at the same call site.
3. **Ambiguity fallback surprises batch flows**: an implicit `PROCEED` typed while only aliased gates are pending must keep failing with the alias hint, or batch confirmation semantics silently weaken. The narrowed scan handles this; a regression test must pin it.
4. **Classifier input change ripples**: `SpawnAuthorizationInput.currentHandoffAuthorized` is consumed by tests (`test-spawn-authorization-controls.ts`, `test-spawn-gate-rule.ts`); the three-state change is small but touches every fixture that builds the input.

# Simpler Alternative

Classification discrimination without provisional records: keep the eager commit, set an `executed` flag from PostToolUse, and route unexecuted-authorized retries through the confirmed-gate path. This is roughly half the diff (no reclaim/supersede write path) but the ledger still lies between denial and retry, and the brief's operator-locked decision already rejected this shape; I record it only as the fallback if the PostToolUse finalization site proves less reliable than `posttool-task.ts` suggests.

# Checklist

- [ ] Narrowed alias-less fallback scan in `confirmIntentGate` implicit branch, with pointer repair on hit and a distinct multi-candidate ambiguity reason.
- [ ] Facade helper to re-arm `pending_spawn_gate_id`; called from `blockPendingGate` for alias-less gates.
- [ ] `SpawnAuthorizationRecord.executedAt` (absent = provisional) in `hook-state-core.ts`.
- [ ] Finalization call in `posttool-task.ts` at the declared-output/handoff resolution site.
- [ ] Three-state authorization input in `classifySpawnAuthorization`; provisional hit → reclaim/re-admit with `spawn-reclaimed` notice; executed hit → `duplicate-handoff-id` hard gate.
- [ ] `TIMING_DEFAULTS` key for provisional-authorization TTL; lazy expiry at read sites.
- [ ] Tests: orphaned-pointer confirmation; block-time re-arm; implicit-PROCEED-vs-aliased-gates ambiguity; denied-after-admission retry without second PROCEED; executed-handoff replay rejection; provisional TTL expiry.

## Rebuttal Addendum

Rebuttal against Codex's independent planning position.

**Where we converge (no fork remains on the brief's open decision).** Codex's confirmability shape is materially identical to mine: both fixes rather than either alone, a narrowed alias-less selector instead of calling `getDefaultPendingIntentGate` directly, a distinct ambiguity reason that never downgrades to `proceed-no-gate`, and a dedicated hook-state mutation for the `blockPendingGate` re-arm rather than inline state edits in the enforcement rule. Decision fork 1 in `plan.md` is settled by agreement; synthesis can record it without a user call.

**Conceded: separate provisional map beats my `executedAt?` field.** Codex's Simpler Alternative section correctly identifies the defect in my shape. Every legacy `authorized_handoffs` record lacks `executedAt`, and `normalizeAuthorizedHandoffs` carries records forward unchanged, so under "absent = provisional" every already-run handoff in durable state would load as reclaimable — an anti-replay regression on day one (`.claude/hooks/infrastructure/hook-state-core.ts`, `normalizeAuthorizedHandoffs`). Stamping legacy records at normalization time could patch that, but it makes normalization semantically lossy, and a single missed status filter anywhere `getAuthorizedHandoff` is consumed becomes an anti-replay bypass. A distinct `provisional_spawn_admissions` map keeps `authorized_handoffs` finalized-by-definition with zero migration. I adopt Codex's shape.

**Conceded and verified: finalization must precede the empty-output early exit.** My position placed finalization "at the `resolveTaskOutputContext` site," which is unreachable for exactly the outputs that matter: `main` drains and exits before `resolveTaskOutputContext` when `toolOutput` is empty (`.claude/hooks/posttool/posttool-task.ts`, `main` empty-output guard ahead of `resolveTaskOutputContext`). Since PostToolUse firing at all means the tool executed, an empty, HALT, or failure-text output is still an executed spawn and must finalize. Codex's ordering (finalize before the early return and before progression/log analysis) is correct and my checklist item is amended accordingly.

**Challenged: 30 seconds is the wrong TTL and fails the brief's acceptance criterion in the common case.** The criterion reads "re-attempting the same handoff succeeds without manual edits and without a second typed PROCEED." A human-paced retry — operator reads the denial, re-dispatches — routinely exceeds 30 seconds; under Codex's point 4 the expired provisional is pruned and the retry reclassifies to a hard gate demanding a fresh PROCEED, which is exactly the outcome the criterion excludes. The risk the TTL bounds (an unintended same-handoff re-dispatch riding the old confirmation) is already operator-accepted in `plan.md` decision 3, so a short window buys little safety at the cost of the acceptance criterion. Recommend sizing the TTL on the order of the existing `spawn_gate_ttl_ms` (300000 ms) rather than 30000 (`.claude/hooks/infrastructure/gates.ts`, `TIMING_DEFAULTS`). Codex's point 7 (TTL never age-rejects finalization) stands regardless of length and I endorse it.

**Challenged as an open verification item: "delta authorization continues to trust only a parent whose worker was observed."** Under the separate-map shape, a parent's record stays provisional until its PostToolUse fires — which happens only when the parent worker completes. If any legitimate delta-authorized spawn can occur while its parent is still provisional (mid-flight or between dispatch and observation), finalized-only parent trust would deny spawns that are admitted today, a regression outside this issue's scope. Before implementation planning, the delta lane's actual timing must be checked against `resolveRuntimeAuthorization`'s parent lookup; if provisional-parent delta spawns are real, the delta check must accept provisional-or-finalized parents while duplicate rejection stays finalized-only (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `resolveRuntimeAuthorization`).

**Minor: keep the reclaim visible.** Codex's supersede-and-refresh path should still emit a distinct notice (my `spawn-reclaimed`) so the log records that a denial happened; silent refresh hides exactly the event this issue exists to make survivable.

**Endorsed additions I lacked.** Provisionalizing all admission lanes (continuation, delta, session-grant, utility, override, confirmed-gate) is the honest generalization — repairing only `consumeIntentGateAndAuthorize` would leave the same false-finalization bug elsewhere. The `reference-index.md` and `invoke-contract.md` updates close an index drift my position missed.

## Addendum Log

- 2026-07-22: Scaffold created at import; grill pass ran in place of the initial Claude position.
- 2026-07-22: Independent Claude planning position written against the grill-sharpened brief.
- 2026-07-22: Rebuttal addendum written against Codex's independent planning position; conceded record shape and finalization ordering, challenged TTL length and finalized-only delta trust.
