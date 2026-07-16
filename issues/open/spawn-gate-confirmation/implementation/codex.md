# Position

The planning decision is implementable without a parallel gate system, but the safest implementation is slightly stricter than a direct rewrite of `spawn-gate.ts`: checkpoint classification must consume the same canonical phase target as `validatePhaseSequence`, and confirmed-gate consumption must transfer authority into the ledger in the same persisted state mutation.

The central runtime shape should be:

1. Normalize external identity once: handoff `id` at schema validation and Claude hook `session_id` at hook-input parsing.
2. Resolve the requested phase against the active state blueprint, not `handoff.blueprint`.
3. Classify the spawn with a pure closed function.
4. Execute either the existing hard-gate flow or one trusted admission mutation.
5. Record every admitted handoff before returning allow.

`user_confirmation.proceed` should cease to be a required schema field. Keeping it mandatory would force silent continuations to forge evidence of a user action that did not occur. It can remain optional compatibility metadata, while the actual authority proof stays in hook state.

# Recommended Direction

## Share phase targeting with the existing owner

Extract a typed `resolvePhaseTarget` result inside `validate-phase-sequence.ts` and have `validatePhaseSequence` reuse it. Its input should include the handoff's declared mode, blueprint, phase, scope, and skill; its output should be a closed union such as:

- `direct`
- `resolved` with canonical blueprint name, `ParsedPhase`, and phase index
- `unresolved` with a stable diagnostic code and message

The resolver must load the blueprint name from active state, compare any declared handoff blueprint to that canonical value, and then reuse `parseBlueprintPhases`. This keeps unknown phase, duplicate skill, phase/skill mismatch, and blueprint mismatch errors under phase-sequence ownership. The spawn rule consumes only `resolved.phase.checkpoint` or the residual unresolved diagnostic.

This is preferable to parsing `handoff.blueprint` directly in `spawn-gate.ts`. The latter is writable input and can point to a blueprint with different checkpoint flags even when the requested phase/skill is otherwise valid against active state.

## Keep classification pure and execution imperative

`classifySpawnAuthorization` should receive already-resolved facts and return no side effects. Its precedence should be encoded in one expression-oriented decision chain:

1. Resolved blueprint phase with `checkpoint: true` → `hard-gate`.
2. Resolved blueprint phase with `checkpoint: false` → `blueprint-continuation`.
3. Blueprint mode without exactly one resolved phase → `hard-gate` with `phase-unresolved`; do not evaluate any bypass.
4. Delta whose immediate parent ID is present in `authorized_handoffs` → `authorized-delta`.
5. Stored grant whose `sessionId` equals current normalized session ID → `session-grant`.
6. Exact membership in the frozen three-skill set → `utility-allowlist`.
7. Otherwise → `hard-gate`.

The existing one-shot spawn override remains outside this closed classifier because it is an explicit escape hatch rather than a normal authorization tier. After consuming it, however, record the admitted handoff so a legitimate later delta can use that base.

## Make admission one hook-state operation

Add minimal persisted state:

- `spawn_grant?: { sessionId: string; grantedAt: number }`
- `authorized_handoffs?: Record<string, SpawnAuthorizationRecord>`

Each authorization record should contain `handoffId`, a closed source value, `authorizedAt`, optional `parentHandoffId`, and optional `sessionId` only for session-derived authority. Do not store handoff content or create a registry.

Introduce one specialized mutation that accepts the proposed admission plus an optional confirmed gate ID. Within one `withState` callback it must:

- reject an already-admitted current handoff ID;
- verify and increment the named confirmed gate when present;
- write the authorization record;
- clear pending/alias references when applicable;
- delete the gate only when its consume limit is fully reached.

This replaces the unsafe sequence “consume gate, return, then write ledger.” It also makes the old consumed-record audit retention unnecessary because the ledger becomes the durable audit surface.

The ledger should persist for the lifetime of workspace hook state. Arbitrary TTL or count pruning would make old but legitimate delta bases fail nondeterministically. Keep records compact; a future measured-growth issue can add an explicit workflow-run boundary if the framework later gains one.

## Remove only intent-gate expiry

Remove `expiresAt` from the runtime `IntentGateState`, issue/confirm/consume/pending-read paths, the intent timing default, and the expired-intent cleanup export. Do not alter generic TTL behavior used by other gate types.

At state-read normalization, accept the prior persisted intent-gate shape with `expiresAt`, discard that field, and expose only the current runtime type. This is a one-way data-shape migration, not fallback behavior. Same-scope supersession should use:

- normalized skill + batch ID when a batch exists;
- otherwise normalized skill + current handoff ID.

Issuing a replacement deletes any earlier unconsumed gate in that same scope, including a confirmed-but-not-yet-consumed record, but leaves unrelated aliases intact. A normal retry first finds/consumes the existing gate, so replacement occurs only when a new gate is actually issued.

## Parse protocol identity and controls at their boundaries

Extend `readHookStdinJson` to normalize exact `raw.session_id` to `sessionId: string | null`. Blank or non-string values are invalid external data; no transcript-derived, environment-derived, or process-derived fallback should exist. `EnforcementContext` carries that value explicitly.

For grants:

- `SPAWN GRANT: ON` requires a non-null current session ID, overwrites the single grant, and returns visible success or missing-identity failure context.
- `SPAWN GRANT: OFF` clears the grant regardless of its originating session, because revocation is itself current real-user input.
- Admission compares stored and current IDs exactly. Missing or mismatched identity means only that the grant tier cannot admit; higher-priority blueprint/delta tiers and the ordinary hard gate still behave normally.

For confirmations, use a pure token parser. Strip leading/trailing punctuation from token one, accept exact `proceed` or Damerau-Levenshtein distance one, and inspect token two only when it matches `B\d+` after edge-punctuation stripping. Additional words do not invalidate confirmation. While a gate is pending, distance-two token-one near-misses receive corrective `additionalContext`; unrelated text stays silent. Keep grant commands exact and evaluate them before fuzzy PROCEED.

## Decouple structural handoff metadata from authority

Declare and validate `id`, but treat it as a bounded opaque string rather than enforcing a new timestamp regex that existing runtime handoffs were never schema-checked against. Require non-empty trimmed content, reject control characters, and cap length to a conservative documented value. Uniqueness is enforced when the hook attempts ledger admission.

Remove the validator's universal `user_confirmation.proceed === true` error. The field remains optional and may be true, false, or absent:

- true is historical evidence only and grants nothing;
- false remains meaningful for parked resume-state freshness checks;
- absent is the normal shape for silent continuations.

Update the three named orchestration contracts plus any linked normative statement found by the confirmation audit. Examples that happen to show a confirmed hard-gate handoff do not need mechanical deletion; only universal claims must change.

## Verify the security matrix, not just happy paths

Extend the existing rule test for pure combinations and add one process-level control test using the established `spawnSync` JSON-stdin pattern. The most important fixtures are adversarial:

- active checkpoint blueprint plus a writable alternate non-checkpoint `handoff.blueprint`;
- checkpoint phase combined independently with grant, authorized delta, and allowlist;
- forged/unknown delta base and duplicate current handoff ID;
- stale session grant and missing `session_id`;
- gate confirmation after a controlled long delay;
- final gate consumption proving ledger present and gate absent in the resulting state;
- `proceed. ...`, `proceeed`, `procede`, distance-two text, unrelated prompts, and alias in the wrong token position;
- A/B/C/D checkpoint choices under the new UserPromptSubmit parser;
- omitted/false/true `user_confirmation` showing structure and authority remain separate.

# Risks

- Sharing phase resolution can accidentally change existing phase-sequence diagnostics. Keep its current terminal messages stable where tests assert them; add metadata to the result rather than rewriting unrelated sequence logic.
- Requiring handoff IDs will touch many validator fixtures. Update fixture builders centrally where one exists; do not weaken the new boundary because of test churn.
- `withState` is not a general inter-process transaction lock. The issue should still collapse consume-and-record into one mutation, which removes the current crash window. Reworking all state locking would exceed scope unless a focused concurrency fixture proves it necessary.
- The optional confirmation-field change is contract-visible. Runtime safety depends on spawn-gate tests proving that true, false, and absent values are equally non-authoritative.
- Long-lived ledgers can grow. An admission-only compact map is the correct trade-off until the framework exposes a trustworthy run identifier or cleanup lifecycle.
- Fuzzy acceptance has known false positives at the start of prose. That behavior was explicitly selected; tests should make it deliberate rather than trying to add unapproved context heuristics.

# Simpler Alternative

The simpler safe variant is to keep the classifier and state design above but avoid a broad phase-validator refactor: add one exported canonical target resolver beside `validatePhaseSequence`, then make both callers consume it while leaving the rest of sequence validation intact. This is the recommended implementation shape if extraction starts disturbing revision, phase-reset, or slot-order code.

Do not use the superficially simpler alternatives of trusting `handoff.blueprint`, retaining mandatory `user_confirmation.proceed: true`, consuming a gate before a separate ledger write, binding grants to process lifetime, or pruning ledger entries by TTL. Each one breaks a settled authority or determinism requirement.

# Checklist

- [ ] Materialize typed handoff ID and hook session identity before writing authorization logic.
- [ ] Share canonical state-blueprint phase resolution with phase-sequence and test blueprint mismatch.
- [ ] Add grant/ledger state types and one consume-to-admission mutation.
- [ ] Normalize legacy intent-gate expiry state, remove intent-only TTL paths, and implement scoped supersession.
- [ ] Implement the pure precedence classifier and retain the separate one-shot override.
- [ ] Record provenance for hard-gate confirmation, continuation, delta, grant, allowlist, and override admissions.
- [ ] Implement exact grant controls and the fuzzy first-token confirmation parser with narrow near-miss feedback.
- [ ] Make `user_confirmation` optional structural metadata while preserving resume `false` checks.
- [ ] Align normative orchestration prose and repair reference-index coverage.
- [ ] Add adversarial unit/state/process fixtures and register them in `hooks:selftest`.
- [ ] Run focused tests, `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's six-step ordering is largely compatible with the execution brief, and I adopt four useful precisions: keep the ledger and grant as top-level `HookStateData` fields rather than gate-registry entries; type the already-supported handoff `phase` field on `ParsedHandoff`; evaluate exact grant commands before fuzzy PROCEED; and keep checkpoint A/B/C/D tokens explicitly outside the confirmation grammar. The live contracts support those refinements: `HandoffObject` already declares optional `phase`, blueprint mode already requires it, and `ParsedHandoff` is the remaining typed mismatch. (`.claude/hooks/types/contracts.ts` `HandoffObject`; `.claude/hooks/validation/validate-handoff-schema.ts` `validateHandoffSchema`; `.claude/hooks/types/index.ts` `ParsedHandoff`)

I disagree with the proposed 200-entry FIFO ledger cap. The approved implementation brief requires authorization records to survive for the lifetime of workspace hook state because no trustworthy workflow-run boundary exists yet; count pruning would make an otherwise valid immediate `base_handoff_id` fail solely because 200 unrelated admissions happened later. That is nondeterministic authority loss, not bounded cleanup. Keep compact admission-only records without TTL or count pruning, expose count in diagnostics, and defer compaction until the framework has an explicit lifecycle boundary. (`issues/open/spawn-gate-confirmation/implementation/plan.md` `## Risks`, `## Ordered Execution Structure`, and `## Rollout Notes`; `.claude/hooks/infrastructure/hook-state-core.ts` `HookStateData`)

The phase step must also be narrower than Claude proposes. Reading the blueprint named in active state is necessary but not sufficient: `validatePhaseSequence` already owns requested-target matching and terminal diagnostics for unknown phase, phase/skill mismatch, scope mismatch, and duplicate-skill ambiguity, and it runs before `spawn-gate`. A second matcher inside `spawn-gate.ts` can drift from that contract even when both call `parseBlueprintPhases`. Extract or expose one typed canonical target-resolution result from `validate-phase-sequence.ts`, keep exact `phase + skill`, then `scope + skill`, then unique-skill matching, and let the classifier consume only the resolved `checkpoint` flag or residual diagnostic. (`.claude/hooks/infrastructure/enforcement/engine.ts` `RULE_PRIORITIES`; `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` Task branch; `.claude/hooks/validation/validate-phase-sequence.ts` `validatePhaseSequence`; `.claude/hooks/infrastructure/phase-actor.ts` `parseBlueprintPhases`)

Typing `phase` is therefore a welcome repair, but it must not become a new independent authorization field. The schema already treats blueprint phase as structural input, while active runtime state chooses the canonical blueprint; an explicit handoff blueprint mismatch remains a phase-sequence error, and a phase name is accepted only together with the invoked skill. (`.claude/hooks/types/contracts.ts` `HandoffObject`; `.claude/hooks/validation/validate-handoff-schema.ts` blueprint-mode checks; `.claude/hooks/validation/validate-phase-sequence.ts` `validatePhaseSequence`)

Claude is right that consume plus provenance must become one public state mutation, but `writeHookState` does not make the whole read-modify-write transaction inter-process serializable: `withState` calls `readHookState(true)` before `writeHookState` acquires its exclusive write lock. The implementation should promise one crash-safe persisted payload and no gap between gate consumption and ledger admission, not claim a lock spans the read and mutation. A general transaction-lock redesign remains out of scope unless a focused concurrency fixture proves it necessary. (`.claude/hooks/infrastructure/hook-state-core.ts` `withState`, `writeHookState`, and `acquireLock`)

For the same reason, gate provenance should be transferred from the current admission request, not assumed to be fully known when a batch gate is first issued. The live gate scope can hold a batch ID and a consume limit, while later batch members can arrive with distinct handoff IDs; the specialized mutation should accept the boundary-validated current handoff ID on every consume, write that admission, increment the gate, and delete the gate only on final consumption. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` batch gate issuance; `.claude/hooks/infrastructure/hook-state-gates.ts` `issueIntentGate` and `consumeIntentGate`; `.claude/hooks/infrastructure/hook-state-core.ts` `IntentGateState`)

Finally, session identity should be consumed only through the normalized `HookStdinData.sessionId`, including UserPromptSubmit grant issuance. Claude's prose first proposes parse-once plumbing but later reaches back into `hookData.raw.session_id`; that would duplicate boundary interpretation. `hookStdinData` is the single envelope-normalization point, and PreToolUse currently needs the resulting typed value threaded into `EnforcementContext`. (`.claude/hooks/infrastructure/hook-logger.ts` `hookStdinData`; `.claude/hooks/types/index.ts` `HookStdinData` and `EnforcementContext`; `.claude/hooks/pretool/pretool-task.ts` `enforceTaskInvocation`; `.claude/hooks/userprompt/userprompt-controls.ts` `main`)

With those corrections, the peer plan and mine converge on the same safe implementation: typed ID and session boundaries first; canonical shared phase resolution; top-level grant and lifetime ledger state; one consume-to-admission mutation; non-expiring superseded intent gates; exact grant controls before the fuzzy parser; then contracts and adversarial verification.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Wrote the independent Codex implementation position from the inherited planning decision and live implementation surfaces without reading Claude's implementation position.
- 2026-07-16: Added Codex implementation rebuttal round 1 against Claude's independent position; accepted the compatible sequencing refinements and corrected ledger retention, phase-resolution ownership, state-transaction claims, batch provenance transfer, and session-boundary reuse.
