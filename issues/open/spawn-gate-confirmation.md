# Seeded Issue

## User Intent Snapshot

The operator wants explicit confirmation only where his judgment is actually needed: at ◆ phase checkpoints and when important sub-phases complete. Routine dispatches that merely continue already-authorized work (the next blueprint phase after a checkpoint approval, a revision worker applying rulings the operator just issued, admin/park utilities) should flow without a typed ritual. Direct quote (2026-07-16): "I don't want to have to type proceed every time. This is crazy. Only in phase checkpoints, and when important subphases are done."

## Observed Symptom

Every framework-skill worker spawn — checkpoint-bearing or not — blocks with `[spawn-confirmation-required]` and demands a chat message that is exactly `PROCEED`. In one working session (tamdoma consumer repo, 2026-07-16) the operator was gated ~8 times in a row for work he had already authorized in plain language, including a delta-revision worker whose entire scope was four rulings the operator had typed out one message earlier. Roughly half the confirmation attempts failed silently:

- Messages carrying any additional text ("proceed. Make sure to use the framework orchestration methods…", "proceed, don't ask me for permissions anymore", "proceed. Why am I getting this…") fail the exact-match regex `/^PROCEED(?:\s+(B\d+))?[.!]?$/i` with no feedback to the user.
- Confirmations arriving after the 5-minute gate TTL (`INTENT_GATE_TTL_MS = 300000`, `hook-state-gates.ts`) land as `proceed-no-gate`; the orchestrator must re-attempt the spawn to mint a fresh gate and ask again.
- A typo ("proceeed") fails silently the same way.

## Expected Behavior

Confirmation demanded proportionally to decision weight: an unforgeable typed gate at ◆ checkpoints and other operator-decision boundaries; routine continuation spawns ride on the authorization already given (checkpoint approval, explicit chat directive recorded in the handoff). Failed confirmation attempts produce visible feedback instead of silent expiry.

## Violated Intent

The gate exists to guarantee that spawns happen on real user authority — but it defines "authority" as a ritual token rather than the operator's actual expressed intent. A message reading "proceed. …" is unambiguous authority and is rejected; meanwhile the ceremony repeats so often that it trains the operator to type PROCEED reflexively, which erodes the very attention the gate is supposed to capture at the moments that matter.

## Why This Is Systemic

- `spawn-gate.ts` (priority 40) applies one undifferentiated rule to every registered-skill spawn; nothing in the gate consults the blueprint phase's `checkpoint:` flag, the handoff's `delta` linkage to an already-confirmed base handoff, or any session-scoped standing authorization.
- The per-spawn contract was finalized in the 2026-04-24 `injectable-spawn-contract` merge; the 2026-05-11 `agent-tool-hook-matcher` merge normalized Agent-tool calls into the Task enforcement lane, extending the gate to every spawn path. No tiering was introduced in either.
- The strict matcher + 5-minute TTL interact pathologically with the gate's own protocol: the orchestrator must present an input checklist and wait — but reading a checklist routinely takes longer than the TTL, and replying to it conversationally breaks the regex.
- The only bypass, `SPAWN OVERRIDE: NO PROCEED`, is itself one-shot per spawn, so it reduces nothing over a session.
- Every consumer repo pays this on every phase of every blueprint; multi-phase sessions compound it (this session: reconciliation, curve re-run, amendment, distill, park, IA, IA revision — seven gates for one afternoon of already-directed work).

## Broken Systemic Contract

Proportional authorization. The framework already encodes decision weight (blueprint `checkpoint: true/false`, ▣/◆ gate taxonomy, delta handoffs referencing a confirmed base) but the spawn gate ignores all of it. Repair direction: (1) tier the gate — hard typed confirmation at `checkpoint: true` phases and operator-decision boundaries; soft/no gate for continuation spawns whose handoff descends from a confirmed authorization (same blueprint run, delta.base_handoff_id chain, or an explicit session-scoped standing grant the operator can issue and revoke); (2) tolerant confirmation matching (accept a `proceed`-prefixed message, or emit visible "confirmation didn't match — reply PROCEED alone" feedback on near-misses); (3) TTL sized to a human review cycle, or pause-the-clock while the checklist is the pending question.

## Scope Of The Problem

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` (undifferentiated per-spawn rule, exact-match regex).
- `.claude/hooks/infrastructure/hook-state-gates.ts` (`INTENT_GATE_TTL_MS`, silent expiry).
- UserPromptSubmit confirmation path (no feedback on failed matches; `SPAWN OVERRIDE: NO PROCEED` one-shot).
- Blueprint phase schema (`checkpoint:` flag exists but is unread by the gate).
- Evidence: session gates ig_1784185865916 … ig_1784204693032 (tamdoma consumer repo, 2026-07-16), including repeated `proceed-no-gate` expiries and regex misses on clearly-authorizing operator messages.
