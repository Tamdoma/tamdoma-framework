# Position

Proceed with the operator-locked two-phase admission shape, but keep `authorized_handoffs` as the finalized, anti-replay ledger and add a separate provisional-admission map. Today every successful PreToolUse path writes directly to `authorized_handoffs`, while `getAuthorizedHandoff` is also the predicate used to reject a repeated handoff ID; using one map for both “the hook admitted this call” and “the worker demonstrably ran” is the root atomicity error. (`.claude/hooks/infrastructure/hook-state-gates.ts:recordAuthorization`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:resolveRuntimeAuthorization`)

Repair confirmability at both ends. `confirmIntentGate` needs a deterministic fallback when the pointer is absent or dangling, and `blockPendingGate` needs to re-arm the pointer for the exact alias-less gate it is currently blocking. The existing fallback scan in `getDefaultPendingIntentGate` is too broad to call directly from confirmation because it can return an aliased batch gate and silently choose the first of several pending gates. (`.claude/hooks/infrastructure/hook-state-gates.ts:confirmIntentGate`, `.claude/hooks/infrastructure/hook-state-gates.ts:getDefaultPendingIntentGate`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:blockPendingGate`)

Apply provisional admission to every authorization tier, not only typed-PROCEED gates. Continuation, delta, session-grant, utility, one-shot override, and confirmed-gate paths all currently converge on direct ledger writes, so repairing only `consumeIntentGateAndAuthorize` would leave the same false-finalization bug in the other lanes. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:admitContinuation`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:admitSpawnOverride`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:admitConfirmedGate`)

# Recommended Direction

1. **Make implicit confirmation exact and ambiguity-aware.** Add one private selector in `hook-state-gates.ts` that returns a discriminated result: the valid `pending_spawn_gate_id` target; otherwise the sole unconsumed, alias-less intent gate; otherwise `none` or `ambiguous`. Do not let plain `PROCEED` confirm a `B<n>` gate. Return a specific `ambiguous_pending_gates` reason, and make `handleAcceptedProceed` report that reason instead of emitting `proceed-no-gate`. Aliased batches must continue to require their explicit second token. (`.claude/hooks/infrastructure/hook-state-gates.ts:confirmIntentGate`, `.claude/hooks/userprompt/userprompt-controls.ts:handleAcceptedProceed`, `.claude/hooks/userprompt/userprompt-controls.ts:parseProceedPrompt`)
2. **Re-arm the exact gate on every block.** Add a small hook-state mutation that sets `pending_spawn_gate_id` only for an existing alias-less, unconsumed gate, then call it from `blockPendingGate` before emitting the block. This makes the latest concrete blocked spawn authoritative without turning a getter into a hidden mutation. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:blockPendingGate`, `.claude/hooks/infrastructure/hook-state-gates.ts:getPendingIntentGate`)
3. **Separate provisional attempts from finalized provenance.** Add `provisional_spawn_admissions` to `HookStateData`, keyed by handoff ID, with the same source/parent/session provenance plus `admittedAt`. Keep legacy and current `authorized_handoffs` records finalized by definition, so existing durable state needs no status migration and delta authorization continues to trust only a parent whose worker was observed. (`.claude/hooks/infrastructure/hook-state-core.ts:HookStateData`, `.claude/hooks/infrastructure/hook-state-core.ts:SpawnAuthorizationRecord`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:resolveRuntimeAuthorization`)
4. **Use one short, named reclaim window.** Add `provisional_spawn_admission_ttl_ms` to the existing timing-default surface, initially `30_000`, and export the derived constant for tests. A same-ID PreToolUse pass inside the window replaces and refreshes the provisional record without consuming another gate; a pass after the window removes the abandoned provisional and runs normal authorization classification, which means hard-gated work asks for fresh authority while checkpoint-free continuations remain automatic. (`.claude/hooks/infrastructure/gates.ts:TIMING_DEFAULTS`, `.claude/hooks/infrastructure/hook-state-gates.ts:getTiming`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:classifySpawnAuthorization`)
5. **Provision in the same state write that consumes authority.** Reshape the confirmed-gate and spawn-override helpers so gate/override consumption and provisional creation persist together. Reshape continuation admission to create the same provisional record rather than a finalized ledger entry. A finalized record remains an immediate duplicate; a fresh provisional is the one explicit retry lane and must bypass a second PROCEED. (`.claude/hooks/infrastructure/hook-state-gates.ts:consumeIntentGateAndAuthorize`, `.claude/hooks/infrastructure/hook-state-gates.ts:consumeSpawnOverrideAndAuthorize`, `.claude/hooks/infrastructure/hook-state-gates.ts:recordAuthorizedHandoff`)
6. **Finalize on PostToolUse before output-dependent early exits.** `posttool-task.ts` already extracts the handoff path from the original spawn prompt and parses the handoff. Move that resolution ahead of the empty-output return, then move the matching provisional record into `authorized_handoffs` as soon as a Task/Agent PostToolUse event identifies the handoff. A worker that returns HALT, failure text, or an empty payload still ran and must be anti-replay finalized. (`.claude/hooks/posttool/posttool-task.ts:resolveTaskOutputContext`, `.claude/hooks/posttool/posttool-task.ts:main`)
7. **Do not age-reject finalization.** TTL applies when a new PreToolUse pass decides whether an abandoned provisional may be reclaimed; it must not prevent a long-running worker's eventual PostToolUse from finalizing its admission. If PostToolUse identifies no matching provisional, emit a specific structured warning and do not synthesize a finalized record. (`.claude/hooks/posttool/posttool-task.ts:main`, `.claude/docs/validation.md:Write-Lane Enforcement`)
8. **Keep the contract surfaces honest.** Update the hook-state, spawn-gate, and PostTool rows in the reference index from immediate “consume-to-ledger admission” to provisional-then-finalized admission, and update the invoke contract to state that anti-replay provenance becomes final only after PostToolUse observes the spawn. The current index accurately describes the immediate-ledger implementation, so it will drift when this change lands unless updated in the same implementation. (`.claude/docs/reference-index.md:Hooks`, `.claude/workflow/orchestrator/invoke-contract.md:Step 4: Spawn Authority Classification`, `.claude/workflow/orchestrator/invoke-contract.md:Step 6: Spawn`)

# Risks

- **A retry cannot prove the earlier attempt was denied rather than still running.** The operator explicitly accepted that a same-ID re-dispatch inside the reclaim window rides the original confirmation. Keep the window short, record only one provisional row, and test the accepted behavior rather than claiming execution-level exactly-once semantics the harness cannot prove. The framework's current durable identity is the handoff ID, not a per-attempt token. (`.claude/hooks/infrastructure/hook-state-core.ts:SpawnAuthorizationRecord`, `.claude/workflow/orchestrator/invoke-contract.md:Step 6: Spawn`)
- **PostToolUse is observational and fail-open.** If its state write fails after a real worker ran, the framework cannot retroactively stop that worker and may retain a reclaimable provisional. Put finalization before unrelated progression/log work and surface a specific persistence diagnostic; do not hide the limitation behind success-shaped handling. (`.claude/hooks/posttool/posttool-task.ts:main`, `.claude/docs/validation.md:Write-Lane Enforcement`)
- **Plain PROCEED must never consume batch authority by fallback.** `issueIntentGate` assigns aliases whenever a batch ID or multi-consume gate is present, while the prompt parser recognizes an alias only in token two. The fallback selector must therefore exclude aliased gates rather than broadening the control grammar. (`.claude/hooks/infrastructure/hook-state-gates.ts:nextIntentGateAlias`, `.claude/hooks/userprompt/userprompt-controls.ts:parseProceedPrompt`)
- **Partial batch gates must retain their existing consume accounting.** Provisionalizing each handoff must not finalize or delete a multi-consume gate early; the current gate remains until `consumeCount === consumeLimit`. (`.claude/hooks/infrastructure/hook-state-gates.ts:consumeConfirmedGate`)
- **Existing finalized state must remain authoritative.** Treat all pre-change `authorized_handoffs` entries as finalized; reinterpreting them as provisional would reopen already-run handoffs and weaken anti-replay. (`.claude/hooks/infrastructure/hook-state-core.ts:normalizeAuthorizedHandoffs`)

# Simpler Alternative

Add a `status: provisional | finalized` field directly to each `authorized_handoffs` record and teach every lookup to filter it. This changes fewer top-level state keys, but it leaves denied calls inside the object whose established meaning is finalized authorization, makes one missed status check an anti-replay bypass, and requires migration semantics for every existing record. A separate provisional map is slightly more code but preserves the current ledger contract and makes the two states visibly distinct. (`.claude/hooks/infrastructure/hook-state-core.ts:SpawnAuthorizationRecord`, `.claude/hooks/infrastructure/hook-state-gates.ts:getAuthorizedHandoff`)

For confirmability alone, calling `getDefaultPendingIntentGate` from `confirmIntentGate` would be the smallest patch. Reject that shortcut because its current first-match scan includes aliased batches and does not represent ambiguity; the safe fallback must be narrower than the near-miss helper. (`.claude/hooks/infrastructure/hook-state-gates.ts:getDefaultPendingIntentGate`)

# Checklist

### Confirmability

- [ ] Add a typed implicit-gate selection result covering pointer hit, sole alias-less fallback, none, and ambiguity.
- [ ] Preserve explicit ID and `B<n>` confirmation behavior.
- [ ] Exclude aliased gates from plain-PROCEED fallback.
- [ ] Re-arm `pending_spawn_gate_id` for the exact alias-less gate in `blockPendingGate`.
- [ ] Emit a specific ambiguity response; never downgrade it to `proceed-no-gate`.
- [ ] Test absent pointer, dangling pointer, multiple alias-less gates, and unaffected batch aliases.

### Two-phase admission

- [ ] Add the provisional record/map types and the named 30-second timing constant.
- [ ] Preserve `authorized_handoffs` as finalized-only and normalize legacy records unchanged.
- [ ] Convert continuation, delta, session-grant, utility, override, and confirmed-gate admissions to provisional writes.
- [ ] Keep authority consumption and provisional creation in one persisted mutation.
- [ ] Let one fresh same-ID provisional retry refresh the provisional without a new gate.
- [ ] Prune an expired provisional only at the next PreToolUse classification boundary.
- [ ] Finalize by moving one provisional record into the finalized ledger on matching Task/Agent PostToolUse.
- [ ] Finalize before the empty-output early return and before progression/log analysis.
- [ ] Preserve finalized duplicate rejection and finalized-parent-only delta authorization.

### Regression and contract proof

- [ ] Unit-test orphaned pointer confirmation and block-time pointer re-arm in `test-spawn-gate-rule.ts`.
- [ ] Integration-test `PROCEED` feedback, denied-after-admission retry, PostToolUse finalization, and replay rejection in `test-spawn-authorization-controls.ts`.
- [ ] Cover empty, HALT, and ordinary PostToolUse outputs as finalized executions.
- [ ] Cover fresh reclaim and expired reclassification without real-time sleeps by using persisted timestamps and the exported TTL.
- [ ] Assert one finalized ledger row and no provisional row after observed completion.
- [ ] Update `reference-index.md` and `invoke-contract.md` with the two-phase contract.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Claude and I agree on the core shape: repair confirmability with both a narrowed alias-less fallback and block-time pointer re-arm, represent runtime admission as provisional until Task/Agent PostToolUse observes the call, and preserve finalized duplicate rejection. Claude's three-state classifier is also the right behavioral model. The disagreements are about where that state lives and exactly where TTL applies.

I do not support putting provisional and finalized records together in `authorized_handoffs` behind an optional `executedAt`. The current `getAuthorizedHandoff` API exposes any row as authorization, and its two runtime callers use truthiness both to reject a same-ID dispatch and to authorize a delta parent; an optional marker would make every present record look finalized unless every caller remembers an additional check. Existing persisted rows also lack the marker and must be interpreted as finalized, which gives absence two incompatible meanings: legacy-finalized and new-provisional. A separate `provisional_spawn_admissions` map preserves the existing ledger and getter contract while making the classifier's none/provisional/finalized states structurally distinct. (`.claude/hooks/infrastructure/hook-state-core.ts:SpawnAuthorizationRecord`, `.claude/hooks/infrastructure/hook-state-gates.ts:getAuthorizedHandoff`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:resolveRuntimeAuthorization`)

I also reject the suggested declared-output-window fallback as a second finalization channel. The window record carries a normalized handoff path and path authority, not a handoff ID; PostToolUse closes it by that path before it parses the handoff. Recovering an ID from the close path would therefore parse the same handoff file used by `resolveTaskOutputContext`, not provide independent execution evidence. Adding another channel would widen this issue without reducing the actual identity failure mode. Finalization should use the original Task/Agent prompt's handoff path, parse that handoff once, and emit a specific warning when no matching provisional exists. (`.claude/hooks/infrastructure/hook-state-core.ts:DeclaredOutputWindow`, `.claude/hooks/infrastructure/hook-state-tracking.ts:closeDeclaredOutputWindow`, `.claude/hooks/posttool/posttool-task.ts:resolveTaskOutputContext`)

TTL must be narrower than Claude's “wherever provisional records are read” wording. An expired provisional should be pruned only when a new PreToolUse attempt classifies that handoff, after which normal authority rules apply; matching PostToolUse must finalize regardless of age because a legitimate worker may run longer than the short reclaim window. This keeps the TTL as abandoned-attempt cleanup rather than an execution deadline. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts:resolveRuntimeAuthorization`, `.claude/hooks/posttool/posttool-task.ts:main`, `.claude/hooks/infrastructure/gates.ts:TIMING_DEFAULTS`)

With those changes, Claude's confirmability recommendation and PostTool finalization placement should be adopted. The merged plan should choose separate provisional storage, one atomic authority-consumption/provisional-write mutation, PreTool-only expiry decisions, and PostTool finalization before the current empty-output early return. (`.claude/hooks/infrastructure/hook-state-core.ts:mutateHookStateStrict`, `.claude/hooks/infrastructure/hook-state-gates.ts:consumeIntentGateAndAuthorize`, `.claude/hooks/posttool/posttool-task.ts:main`)

## Addendum Log

- 2026-07-22: Scaffold created at import.
- 2026-07-22: Codex independent planning position added from the sharpened brief and live hook/runtime grounding.
- 2026-07-22: Codex rebuttal round 1 added against Claude's independent planning position.
