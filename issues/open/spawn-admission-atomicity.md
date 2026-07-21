# Seeded Issue

## User Intent Snapshot

The operator types a standalone `PROCEED` to authorize a hard-gated spawn and expects exactly one thing to happen: the pending gate is confirmed, the next spawn attempt for that handoff is admitted, and if anything outside the framework stops the actual spawn, the framework's books still reflect reality so a retry works. Instead the operator hit two dead ends in one dispatch: `PROCEED` that the hook acknowledged but could not attach to any gate ("proceed-no-gate") while the spawn rule kept re-blocking on that very gate, and — after the pointer was manually repaired — an admission ledger that recorded the spawn as authorized even though the harness denied the tool call, locking the handoff behind the unconditional `duplicate-handoff-id` hard gate.

## Observed Symptom

Two distinct failures in the same spawn-admission lifecycle, both reproduced live:

1. **PROCEED deadlock.** A spawn intent gate survived in `intent_gates` across a park/resume cycle, but the `pending_spawn_gate_id` pointer was gone from hook state. The spawn rule's `getPendingIntentGate` found the gate by scope key and re-blocked with `spawn-confirmation-required` (same `gateId` every attempt), while the UserPromptSubmit handler's implicit `confirmIntentGate` — which looks only at `pending_spawn_gate_id` — reported `proceed-no-gate` for every typed `PROCEED`. The gate could never be confirmed by any operator action; recovery required hand-editing `.hook-state.json` to restore the pointer.

2. **Admission committed before the spawn exists.** With the gate confirmed, the PreToolUse pass consumed the gate, wrote the handoff into `authorized_handoffs` (`source: confirmed-gate`), and opened a 60-minute declared-output window — then the harness's own permission layer (auto-mode classifier) denied the Agent tool call. No worker ever spawned, but the ledger now says the spawn happened. Any retry classifies as `currentHandoffAuthorized` → unconditional `hard-gate / duplicate-handoff-id` with no confirmation path. This happened twice in a row; each recovery required manually deleting the ledger entry and resurrecting the confirmed gate.

## Expected Behavior

- A typed `PROCEED` confirms the gate the spawn rule is actually blocking on. If a pending gate exists anywhere in `intent_gates`, implicit confirmation must be able to reach it; a block emitted for a gate must guarantee that gate is addressable by the confirmation path.
- Admission side effects (gate consumption, `authorized_handoffs` entry, declared-output window) must reflect a spawn that actually ran. If the tool call is denied after the PreToolUse pass, either the side effects are not yet durable, or a correction path exists so the same handoff can be re-dispatched without manual state surgery.

## Violated Intent

The spawn gate exists so the operator's explicit confirmation — and nothing else — admits a hard-gated spawn exactly once. Both failures invert that intent: in the first, the operator's confirmation is structurally unreceivable; in the second, the once-only ledger fires for a spawn that never happened, and the anti-replay protection (`duplicate-handoff-id`) turns into a permanent lockout of legitimate work.

## Why This Is Systemic

Nothing here is specific to one skill, one handoff, or one session. Any consumer of the intent-gate ledger is exposed:

- `pending_spawn_gate_id` is written once at gate creation and never re-armed. Any state rewrite between gate creation and confirmation (park/resume, `cleanupPendingIntentGates`, any future writer) orphans every unconfirmed single-spawn gate. `blockPendingGate` re-blocks on the surviving gate without restoring the pointer, so the deadlock is self-sustaining.
- The PreToolUse admission commit is unconditionally ahead of tool execution. Any post-hook denial — harness permission classifier, user manual deny, transport error — strands the ledger. The framework treats "PreToolUse passed" as "spawn happened", which the harness does not guarantee.

## Broken Systemic Contract

The spawn-admission lifecycle (`issueIntentGate` → `confirmIntentGate` → `consumeIntentGateAndAuthorize` → spawn) assumes two invariants the implementation does not hold:

1. **Pointer durability / confirmability invariant:** every gate the spawn rule can block on is reachable by the confirmation handler. Broken: confirmation's implicit path depends on a single volatile `pending_spawn_gate_id` key, while blocking resolves gates independently by scope key. The two lookups can permanently disagree. (`getDefaultPendingIntentGate` already implements the correct fallback scan but `confirmIntentGate` never uses it.)
2. **Admission/execution atomicity invariant:** ledger state equals spawn reality. Broken: consumption, authorization, and the declared-output window are committed at PreToolUse time with no compensation path when the tool call is subsequently denied, and the retry path classifies the stranded authorization as a replay attack (`duplicate-handoff-id` hard gate has no PROCEED escape).

## Scope Of The Problem

- `infrastructure/hook-state-gates.ts` — `confirmIntentGate` implicit lookup; `pending_spawn_gate_id` lifecycle (creation-only write, deletion in cleanup, absence after unrelated `writeHookState` cycles); `consumeIntentGateAndAuthorize` committing authorization irreversibly.
- `infrastructure/enforcement/rules/spawn-gate.ts` — `blockPendingGate` not re-arming the pointer; `classifySpawnAuthorization` treating `currentHandoffAuthorized` as an unconditional hard gate with no stranded-authorization discrimination.
- `userprompt/userprompt-controls.ts` — `proceed-no-gate` branch reachable while a blocking gate exists.
- PostToolUse/session accounting — nothing reconciles `authorized_handoffs` entries whose spawn never produced a worker (the declared-output window TTL self-heals, the authorization entry never does).

## Recommended Direction

1. **Make confirmation reach any blocking gate.** In `confirmIntentGate`, when `pending_spawn_gate_id` resolves to nothing, fall back to the same scan `getDefaultPendingIntentGate` already performs (unconfirmed, unconsumed gates; error only on genuine ambiguity such as multiple pending aliased batches). Additionally, `blockPendingGate` should re-arm `pending_spawn_gate_id` for alias-less gates every time it blocks — the block message is the framework's promise that PROCEED will work.
2. **Close the admission/execution gap.** Preferred shape: two-phase admission — PreToolUse marks the authorization provisional (e.g. `pending_execution: true`), and the PostToolUse pass for the same spawn finalizes it; a provisional entry older than a short TTL (or superseded by a new PreToolUse pass for the same handoff) is reclaimable instead of classifying as `duplicate-handoff-id`. Minimum viable alternative: let `classifySpawnAuthorization` distinguish "authorized and executed" (posttool-confirmed) from "authorized, execution unconfirmed" and route the latter through the confirmed-gate path instead of the unconditional hard gate.
3. Keep the anti-replay property intact: a handoff whose spawn demonstrably ran (posttool observed) must still hard-gate on re-dispatch.

## Acceptance Criteria

- With a gate present in `intent_gates` and `pending_spawn_gate_id` absent, a blocked spawn followed by a typed `PROCEED` confirms that exact gate (hook emits `intent-gate-confirmed` with the blocking `gateId`); `proceed-no-gate` is unreachable while any spawn block is outstanding.
- A park/resume cycle (or `cleanupPendingIntentGates` run) between gate creation and confirmation no longer produces an unconfirmable gate.
- After a PreToolUse-admitted spawn whose tool call is denied by the harness, re-attempting the same handoff succeeds without manual edits to `.hook-state.json`, and the authorization ledger ends with exactly one entry for the handoff once a spawn actually runs.
- A handoff whose spawn completed (posttool observed) still blocks re-dispatch as `duplicate-handoff-id`.
- Regression coverage in the hook test suite for: orphaned-pointer confirmation, block-time pointer re-arm, denied-after-admission retry, and executed-handoff replay rejection.

## Constraints And Exclusions

- The hard-gate tier itself, the typed-PROCEED requirement, and the utility allowlist are correct and out of scope.
- The harness-side auto-mode classifier denying Agent calls is an upstream/environment behavior, not this issue's target; this issue makes the framework resilient to any post-hook denial, whatever its source.
- Manual hook-state repairs performed during the incident are local remediation and not part of the fix.
- The separate park-shape contract gap is already seeded (`resume-dispatch-semantics`) and excluded here; only the gate-pointer durability interaction with parks is in scope.

## Sanitized Evidence Summary

- During a post-resume dispatch, the spawn rule repeatedly blocked on a persisted intent gate while every typed `PROCEED` returned "no pending spawn gate"; the state file contained the gate but not the pointer the confirmation path requires.
- After manual pointer repair and a hook-observed confirmation, the PreToolUse pass consumed the gate, ledgered the handoff as authorized, and opened the declared-output window; the harness then denied the tool call, and the subsequent retry was hard-blocked as a duplicate handoff despite no worker ever having spawned. The sequence repeated identically on a second attempt.

## Grounding Anchors

- .claude/hooks/infrastructure/hook-state-gates.ts
- .claude/hooks/infrastructure/hook-state-core.ts
- .claude/hooks/infrastructure/hook-state.ts
- .claude/hooks/infrastructure/paths.ts
- .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts
- .claude/hooks/userprompt/userprompt-controls.ts
- .claude/docs/reference-index.md

## Doc/Code Tensions

- `hook-state.ts` header documents the state file as `/.spec/orchestrator/.hook-state.json`, but `hook-state-core.ts` resolves it through workspace-scoped `specPath(...)`, so the live file is `.spec/workspaces/<workspace>/orchestrator/.hook-state.json`. The doc comment describes the root path only.
- `hook-state-gates.ts` provides `getDefaultPendingIntentGate` as a fallback scan over pending gates, implying implicit confirmation degrades gracefully — but `confirmIntentGate` never calls it, so the documented-by-API fallback does not exist on the confirmation path.
- `spawn-gate.ts` block messaging promises "Type PROCEED to continue", a contract the confirmation handler cannot honor whenever the pointer is absent; the message asserts a capability the code does not guarantee.

Grounding: .claude/docs/reference-index.md (read, partial: keyword-scan for gate/spawn/hook-state entries only — index carries no rows for the hook-state gate ledger), .claude/hooks/infrastructure/hook-state-gates.ts (read), .claude/hooks/infrastructure/hook-state-core.ts (read), .claude/hooks/infrastructure/hook-state.ts (diverged), .claude/hooks/infrastructure/paths.ts (confirmed), .claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts (read), .claude/hooks/userprompt/userprompt-controls.ts (read)
