# Implementation Brief

## Inherited Intent Snapshot

Requested change: Replace per-spawn typed confirmation with a tiered spawn-authorization gate: retain unforgeable confirmation at blueprint phases marked `checkpoint: true` and other true decision boundaries, while allowing already-authorized continuation work to proceed without a repeated ritual.
Execution outcome sought: One fail-closed enforcement path classifies each framework-skill spawn, admits only a planning-approved continuation tier, gives useful feedback for confirmation near-misses, and preserves auditable hook-owned authorization provenance.
Why this implementation matters now: The current rule blocks every framework-skill Task spawn, and common confirmations either fail silently or expire, producing repeated operator interruptions for work already directed.
Constraints and exclusions: User authority must originate in UserPromptSubmit-observed input or trusted hook state, never Task prompt text or orchestrator-writable handoff fields. A `checkpoint: true` phase dominates every bypass. Existing checkpoint A/B/C/D behavior, Agent-to-Task normalization, phase sequencing, and resume-state safety must not regress.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Operator approval of the implementation synthesis.

## Implementation Scope

- Reshape `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` around one closed spawn-authorization classifier and the existing intent-gate executor.
- Reuse canonical runtime state plus `.claude/hooks/infrastructure/phase-actor.ts` phase parsing to resolve checkpoint metadata. Do not trust `handoff.blueprint` as an authority selector.
- Extend `.claude/hooks/validation/validate-phase-sequence.ts` only as needed to share canonical phase-target resolution and explicitly reject a handoff blueprint that conflicts with active runtime state.
- Extend `.claude/hooks/infrastructure/hook-state-core.ts`, `hook-state-gates.ts`, and `hook-state.ts` with a session-bound standing grant, an admission-only authorization ledger, non-expiring intent gates, deterministic same-scope supersession, and consume-to-ledger transfer.
- Parse the Claude Code hook protocol's `session_id` once at the hook-input boundary in `.claude/hooks/infrastructure/hook-logger.ts`, carry the normalized value through `.claude/hooks/types/index.ts`, `.claude/hooks/pretool/pretool-task.ts`, and UserPromptSubmit control handling, and treat missing identity as an explicit non-grant state.
- Validate handoff `id` at the existing external-data boundary in `.claude/hooks/validation/validate-handoff-schema.ts` and declare it in both handoff types before the ledger uses it.
- Replace the exact whole-message PROCEED regex in `.claude/hooks/userprompt/userprompt-controls.ts` with the settled first-token fuzzy grammar and add `SPAWN GRANT: ON` / `SPAWN GRANT: OFF` controls.
- Align the normative invocation, checkpoint, handoff, and reference-index prose with the runtime taxonomy. Audit linked orchestration docs for remaining universal `user_confirmation.proceed: true` claims and change only contradictory normative statements.
- Add focused unit and process-level fixtures, register any new test file in `package.json`, and run the repository verification chain.

## Non-Goals

- Do not modify checkpoint-gate creation or the A/B/C/D post-phase resolution flow.
- Do not accept handoff `user_confirmation`, `delta.enabled`, `base_handoff_id`, skill frontmatter, admin prefixes, Task prompt content, or assistant-authored prose as authority by themselves.
- Do not add a second phase-validity system. Phase targeting and ordering remain owned by the phase-sequence validation surface; spawn classification consumes the same canonical resolution result only to determine checkpoint weight.
- Do not create a general handoff registry, a new gate framework, a configurable utility bypass list, or a new confirmation UI.
- Do not broaden the utility allowlist beyond `admin-create-resume-state`, `admin-project-status`, and `admin-review-handoff`.
- Do not let a standing grant or any continuation tier bypass a `checkpoint: true` phase or a blueprint phase that cannot be resolved exactly.
- Do not emit chat-facing success notices for routine continuation admissions. Structured hook logs remain required.
- Do not remove the one-shot `SPAWN OVERRIDE: NO PROCEED` escape hatch or merge it with the standing grant.

## Deliverables

1. A closed classifier result model covering `hard-gate`, `blueprint-continuation`, `authorized-delta`, `session-grant`, and `utility-allowlist`, with a diagnostic reason on `phase-unresolved` hard gates.
2. A shared canonical phase-target resolution result derived from active runtime state and parsed blueprint phases, including exact phase/scope/unique-skill matching and checkpoint metadata.
3. Boundary-validated handoff identity and a hook-owned `authorized_handoffs` ledger keyed by that identity, with source, parent ID when applicable, authorization time, and session provenance where relevant.
4. A single state mutation for confirmed-gate consumption plus ledger admission, followed by deletion of a fully consumed gate; every admitted handoff, including an explicitly overridden spawn, receives provenance.
5. Non-expiring intent gates with deterministic scope keys, replacement of older same-scope unconsumed gates, and normalization of legacy persisted `expiresAt` fields out of runtime state.
6. A session-bound grant stored as `{ sessionId, grantedAt }`, exact ON/OFF user controls, cross-session rejection, and visible feedback when ON cannot obtain session identity.
7. A pure fuzzy PROCEED parser: strip leading/trailing punctuation from the first token, accept exact `proceed` or Damerau-Levenshtein distance one, read a `B<n>` alias only from the immediately following token, and surface corrective context for residual near-misses while a gate is pending.
8. Schema and prose alignment in `validate-handoff-schema.ts`, `handoff-schema.md`, `invoke-contract.md`, `interaction-checkpoints.md`, linked normative references found by audit, and `reference-index.md`.
9. Unit, state-lifecycle, process-hook, combination-matrix, documentation-contract, and full verification coverage.

## Inputs Reviewed

- Approved planning synthesis at `issues/open/spawn-gate-confirmation/planning/plan.md`.
- Current implementation scaffold and lifecycle state (`I-draft`).
- Configured grounding entry points and the live hook, state, validation, orchestration, and test surfaces listed under Grounding Anchors.
- Claude Code Hooks reference for the external hook-envelope contract: `session_id` is a common input field on UserPromptSubmit and PreToolUse.

## Findings

- `spawn-gate.ts` currently checks the one-shot override, attempts to consume an intent gate, or issues a new gate for every handoff-based framework spawn. It has no checkpoint, delta-lineage, session-grant, or fixed-utility classification.
- The enforcement order already runs phase-sequence validation before spawn-gate classification. Explicit target errors should continue to terminate there; only valid or residual fail-open cases reach the spawn gate.
- The Task phase-sequence rule resolves the active blueprint from runtime state, while the handoff's `blueprint` field is not part of that request. A checkpoint classifier that parses only `handoff.blueprint` would let writable input choose different checkpoint metadata. Canonical runtime state must select the blueprint, and an explicit mismatch must be rejected by the phase owner.
- `ParsedHandoff` and `HandoffObject` omit a required `id`, and the handoff validator does not enforce one. The ledger therefore cannot be introduced before identity is declared and boundary-validated.
- `user_confirmation.proceed: true` is still a universal handoff-schema validation requirement. That is incompatible with chat-silent continuation handoffs and duplicates authority already owned by hook state. The runtime validator must stop requiring it universally; optional compatibility metadata and resume-state `proceed: false` remain valid.
- Claude Code's hook protocol supplies `session_id`, but `HookStdinData` currently retains it only inside untyped `raw`, and PreToolUse passes `{ phase: 'pre' }` into enforcement. Session binding requires one normalized field carried through both hook paths.
- Intent gates stamp and enforce a five-minute `expiresAt`, and fully consumed gates remain for TTL cleanup. Removing expiry without changing consumption would leak records indefinitely.
- `withState` provides one read/mutate/write unit but does not make a sequence of separate public state calls atomic — and it is not inter-process serializable either: `withState` calls `readHookState(true)` before `writeHookState` acquires its exclusive lock (`hook-state-core.ts:368-372`, lock inside the write at `:315`). Gate consumption and provenance recording must therefore be expressed as one specialized state mutation producing one crash-safe persisted payload, not `consumeIntentGate()` followed by a second ledger write, and not a claimed cross-process transaction.
- `pending_spawn_gate_id` can continue to identify the default plain-PROCEED target; aliases can address other pending gates. Supersession must be scoped, not global, so unrelated batches are not invalidated.
- Existing process-test harnesses already run hook scripts with JSON stdin. The new UserPromptSubmit/session fixtures should follow those patterns instead of inventing another harness.

## Judge Synthesis

Both implementation positions plus both rebuttal round-1 addendums converged; every contested point resolved on live-code evidence, none needs an operator ruling.

- **Optional `user_confirmation.proceed` (Codex).** The live validator rejects every handoff without `proceed: true` (`validate-handoff-schema.ts:1143`), which would force silent continuations to forge confirmation evidence. Claude conceded in rebuttal; the field becomes optional structural metadata (`true` non-authoritative, `false` preserved for resume freshness, absent normal for continuations).
- **Shared canonical phase-target resolver (Codex, light variant).** `validatePhaseSequence` owns requested-target matching and resolves the blueprint from state frontmatter (`validate-phase-sequence.ts:299`); a second matcher inside `spawn-gate.ts` could drift and resolve a different `checkpoint` flag. Claude conceded and adopted Codex's own simpler shape: one exported resolver beside `validatePhaseSequence`, both callers consume it, no broad refactor of revision/reset/slot logic, existing terminal diagnostics stable.
- **Lifetime ledger retention (Codex).** Claude withdrew its 200-entry FIFO cap: count pruning nondeterministically re-gates legitimate old delta bases while defending against nothing. Records persist for the lifetime of workspace hook state; count exposed in diagnostics; compaction deferred to a future measured-growth issue.
- **Top-level state keys (Claude, adopted by Codex).** `authorized_handoffs` and `spawn_grant` live as `HookStateData` fields shaped like `spawn_override`, not as `gates.ts` `GATE_TYPES` entries.
- **Typed `phase` on `ParsedHandoff` (Claude, with Codex's constraint).** `HandoffObject` already declares optional `phase` (`contracts.ts:96`); `ParsedHandoff` is the remaining typed mismatch. Typed as structural input only — a phase name is accepted only together with the invoked skill, and blueprint mismatch remains a phase-sequence error; it never becomes an independent authorization field.
- **Transaction honesty and per-consume provenance (Codex precision on the converged mutation).** Both sides require one specialized consume-to-admission mutation, but `withState` calls `readHookState(true)` before `writeHookState` acquires its exclusive lock (`hook-state-core.ts:368-372`, lock at `:315`), so the commitment is one crash-safe persisted payload with no gap between gate consumption and ledger admission — not inter-process serializability. The mutation accepts the boundary-validated current handoff ID on every consume, because batch members arrive with distinct IDs.
- **Session identity through the normalized field only (Codex).** Both positions name the same boundary (`readHookStdinJson` is defined in `hook-logger.ts:149`); after normalization, no code path — including UserPromptSubmit grant issuance — reads `raw.session_id` again.
- **Converged without contest:** six-step boundaries-first delivery order, grant commands evaluated before fuzzy PROCEED, A/B/C/D tokens outside the confirmation grammar, read-boundary `expiresAt` normalization, skill+batch/handoff supersession key, session-agnostic `SPAWN GRANT: OFF`, `spawn-override` provenance recording, opaque bounded handoff `id` with no invented timestamp grammar.

## Risks

- Phase authority can be weakened if checkpoint metadata is selected from handoff JSON instead of the active state blueprint. Mitigation: one canonical resolver shared with phase-sequence validation and explicit blueprint mismatch coverage.
- A crash or exception between confirmation consumption and ledger write could lose the only trusted provenance. Mitigation: one state transition performs consume, admission record write, pending-pointer cleanup, and final gate deletion.
- Existing `.hook-state.json` files can contain intent gates with `expiresAt`. Mitigation: accept the legacy persisted shape only at the read boundary, normalize it to the expiry-free runtime shape, and write the normalized state on the next mutation.
- Fuzzy first-token matching accepts phrases such as "Proceed with caution". This is an operator-accepted product trade-off; fixtures must lock the one-edit boundary and reject distance-two unrelated words.
- A workspace authorization ledger grows with admitted handoffs. Retain records for the lifetime of that workspace hook state so old authorized bases remain usable; keep each record minimal and expose count in structured diagnostics rather than adding an arbitrary TTL.
- Universal removal of `user_confirmation.proceed: true` can expose stale tests or prose that treated agent-authored metadata as a hard gate. Mitigation: preserve the field as optional compatibility data, retain resume freshness checks for explicit `false`, and prove the spawn gate blocks hard-gated invocations without the field.
- Process fixtures without `session_id` may currently pass. Update the spawn/prompt fixtures deliberately and test the explicit missing-identity behavior rather than adding a fallback identifier.

## Ordered Execution Structure

### 1. Establish trusted typed boundaries

- [x] Add required `id: string` to `ParsedHandoff` and `HandoffObject`; declare optional `phase?: string` on `ParsedHandoff` to match the field `HandoffObject` already carries. Both are structural inputs — neither becomes an independent authorization field.
- [x] Validate handoff `id` once in `validateHandoffSchema`: non-empty, bounded, free of control characters, and suitable as an opaque map key. Do not invent a stricter timestamp grammar than the current documented convention guarantees.
- [x] Remove the universal validator error for missing or false `user_confirmation.proceed`; add fixtures proving omitted metadata is structurally valid and resume-state `false` remains available to freshness validation.
- [x] Parse exact `raw.session_id` into normalized `HookStdinData.sessionId: string | null` in `readHookStdinJson`; reject non-string/blank protocol values at that boundary.
- [x] Add `sessionId: string | null` to `EnforcementContext` and pass it from `pretool-task.ts`; make UserPromptSubmit controls consume the same normalized field. After the boundary, no code path reads `raw.session_id` again.
- [x] Update all handoff validator fixtures with unique IDs where their purpose is unrelated to identity.

### 2. Share canonical phase resolution

- [x] Extract one typed phase-target resolution primitive from `validate-phase-sequence.ts` using the active state blueprint and `parseBlueprintPhases`.
- [x] Match in the inherited order: exact `phase + skill`, then `scope + skill`, then skill-only when unique.
- [x] Carry the resolved `ParsedPhase`, canonical blueprint name, and a diagnostic closed union for direct/no-state/unloadable/ambiguous/mismatched cases.
- [x] Have `validatePhaseSequence` retain ownership of explicit target and blueprint mismatch blocks while reusing the shared result.
- [x] Have spawn classification consume the same result only for `checkpoint` weight; for any blueprint-mode unresolved result, return `hard-gate/phase-unresolved` before evaluating bypass tiers.
- [x] Add a fixture where `handoff.blueprint` points to a checkpoint-free blueprint while active state points to a checkpoint-bearing phase; the phase surface must block the mismatch and the spawn surface must never admit it.

### 3. Reshape hook state and provenance

- [x] Define closed `SpawnAuthorizationSource`, `SpawnAuthorizationRecord`, and session-grant types in `hook-state-core.ts`; add optional persisted `authorized_handoffs` and `spawn_grant` fields for backward-compatible state loading.
- [x] Retain authorized handoff records for the lifetime of workspace hook state. Reject reuse of an already admitted current handoff ID instead of overwriting provenance.
- [x] Define deterministic intent-gate scope identity: normalized skill plus batch ID when present, otherwise normalized skill plus handoff ID.
- [x] On issue, delete older same-scope unconsumed gates and their aliases before recording the replacement; do not delete unrelated scopes.
- [x] Remove runtime `expiresAt` from intent-gate issue, confirm, consume, and pending lookup paths; remove `INTENT_GATE_TTL_MS`, the `intent_gate_ttl_ms` default, and `cleanupExpiredIntentGates` exports/tests while leaving unrelated generic gate TTL behavior intact.
- [x] Normalize legacy persisted intent-gate expiry fields at state read and verify the next mutation writes the current shape.
- [x] Add one specialized admission mutation that can consume a confirmed gate, record provenance, clear pending/alias state, and delete a fully consumed gate in one persisted update. Partial batch consumption retains the gate with its remaining count. The mutation accepts the boundary-validated current handoff ID on every consume — batch members arrive with distinct IDs, so provenance transfers from the admission request, never from gate-issue-time scope. The guarantee is one crash-safe persisted payload; it does not claim inter-process serializability across the `withState` read and write.
- [x] Record every admitted handoff with source and parent ID when applicable. The one-shot override remains a separate pre-classifier path but records `spawn-override` provenance after consumption.
- [x] Add grant issue, revoke, read-for-session, and stale-session rejection operations. ON overwrites the single stored grant for the current session; OFF clears the stored grant regardless of which session created it.

### 4. Implement the authorization classifier and rule flow

- [x] Add a pure, closed `classifySpawnAuthorization` whose inputs are normalized invocation data, canonical phase resolution, current session ID, grant state, and ledger lookup results.
- [x] Apply precedence exactly: resolved `checkpoint: true` → hard gate; resolved `checkpoint: false` → blueprint continuation; blueprint unresolved → diagnostic hard gate before all bypasses; then authorized immediate delta parent; matching session grant; frozen utility allowlist; default hard gate.
- [x] Require `delta.base_handoff_id` to exist in the hook-owned ledger. Record the current handoff with that parent; never treat base shape alone as authority.
- [x] Keep the three-skill allowlist frozen in `spawn-gate.ts` and cover exact-match rejection for similarly prefixed admin skills.
- [x] Preserve the existing no-handoff behavior and one-shot override semantics.
- [x] Use the existing intent-gate path for all hard-gate outcomes. Include the phase-resolution diagnostic in the block text while retaining the ordinary PROCEED instruction.
- [x] Emit structured admission logs naming tier, handoff ID, parent ID when present, and canonical phase; emit no continuation success text to chat.

### 5. Implement user controls and confirmation lifecycle

- [x] Extract a pure first-token parser from `userprompt-controls.ts` with explicit normalized result types for accepted confirmation, accepted alias, near-miss, and unrelated text.
- [x] Strip only leading/trailing punctuation from the first token; accept exact `proceed` or Damerau-Levenshtein distance one. Parse `B<n>` only from the immediately following token after equivalent edge-punctuation stripping.
- [x] Define corrective feedback narrowly: while a gate is pending, a rejected first token at distance two from `proceed` receives accepted-form guidance; unrelated prompts remain untouched.
- [x] Preserve alias mismatch feedback and plain PROCEED behavior when additional prose follows.
- [x] Add exact `SPAWN GRANT: ON` and `SPAWN GRANT: OFF` branches. ON without normalized session identity returns visible failure context and does not write a grant; OFF visibly confirms removal.
- [x] Evaluate exact control commands (`SPAWN GRANT`, `SPAWN OVERRIDE`) before the fuzzy PROCEED branch so a control token is never fuzzily consumed as a confirmation.
- [x] Keep checkpoint A/B/C/D resolution and other existing control-token branches behaviorally unchanged.

### 6. Align contracts and index

- [x] Update `handoff-schema.md`: move `user_confirmation` out of universally required core fields, describe it as optional compatibility evidence, and state that hooks never trust it as authority.
- [x] Update invoke-contract Step 4 and Step 5 so typed authority is required for hard-gated boundaries, while structurally authorized continuations may write a handoff without claiming fresh confirmation.
- [x] Update the pre-phase section of `interaction-checkpoints.md` to distinguish input validation from spawn authority and remove the universal wait-before-every-spawn requirement. Keep post-phase checkpoint and first-item batch approval language intact.
- [x] Audit `input-resolution.md`, `mini-blueprint-plan.md`, and other linked orchestration documents found by `rg user_confirmation` or `rg PROCEED`; update only statements that still claim every spawn requires fresh authority. Preserve parked resume handoffs with `proceed: false`.
- [x] Add or repair reference-index rows for every changed hook/validation/orchestration surface and include `phases[].checkpoint` in the blueprint schema row.
- [x] Add a documentation-contract search assertion or verification checklist proving no normative universal per-spawn confirmation claim remains.

### 7. Verify in layers

- [x] Extend `test-spawn-gate-rule.ts` with the full classifier matrix, including every continuation tier combined with `checkpoint: true`, unresolved blueprint, direct mode, unknown delta base, duplicate current ID, and near-match allowlist names.
- [x] Add state-lifecycle fixtures for same-scope supersession, unrelated-scope preservation, confirmed long-delay consumption, partial/final batch consumption, consume-to-ledger transfer, legacy expiry normalization, grant overwrite/revoke, and cross-session mismatch.
- [x] Add a process-level UserPromptSubmit/PreToolUse fixture using JSON stdin with `session_id`; cover prose-prefixed acceptance, transposition/insertion typo acceptance, distance-two feedback, unrelated prompts, alias parsing, missing identity, ON/OFF, and checkpoint A/B/C/D preservation.
- [x] Add handoff-schema fixtures for required unique IDs and optional confirmation metadata.
- [x] Register any new test in `hooks:selftest` and preserve existing process isolation/cleanup conventions.
- [x] Run focused tests first, then `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify`.
- [x] Inspect `.hook-state.json` fixtures after tests to prove no consumed gate or legacy expiry residue remains and no test state leaked into the working tree.

## Review Addendum

Synthesized 2026-07-16 from both independent implementation positions and both round-1 rebuttals. Implementation QA re-reviewed the remediated worktree, verified every implementation and regression checklist item, reproduced the refreshed Quality Self-Check measurements, and signed off with no remaining required defects. Recorded AQ threshold exceedances remain advisory.

## Regression Checklist

- [x] A `checkpoint: true` phase hard-gates with an active grant, authorized delta parent, allowlisted skill, or assistant-written `user_confirmation.proceed: true`.
- [x] A checkpoint-free phase admitted as blueprint continuation is chat-silent and receives a ledger record.
- [x] A forged or mismatched handoff blueprint cannot select checkpoint-free metadata.
- [x] Direct-mode framework spawns remain hard-gated unless a later approved tier or explicit one-shot override admits them.
- [x] Delta admission requires the immediate parent ID in the hook-owned ledger; unknown, blank, duplicate-current, and never-admitted IDs fail closed.
- [x] Intent gates survive arbitrary elapsed time, same-scope retries do not accumulate gates, unrelated aliases remain usable, and final consumption deletes the record after provenance transfer.
- [x] `proceed. Continue the work`, `proceeed`, and `procede` confirm; distance-two and unrelated tokens do not silently confirm.
- [x] `B<n>` is consumed only from token two, and wrong aliases produce actionable context.
- [x] Grant ON is session-bound, stale grants do not admit, OFF revokes, and missing session identity cannot create or use a grant.
- [x] Existing SPAWN OVERRIDE remains one-shot and user-originated.
- [x] Existing checkpoint A/B/C/D resolution, checkpoint-gate dominance, phase order, revision/reset validation, canonical Agent normalization, library injection, and resume-state freshness tests remain green.
- [x] Handoff omission of `user_confirmation` no longer fails schema, but no runtime path gains authority from that omission or from a true value.
- [x] Structured logs contain tier/provenance fields without interpolated dynamic strings; routine continuations add no operator-facing confirmation notice.
- [x] The reference index points to every changed contract-bearing surface and accurately names the checkpoint field.

## Rollout Notes

- Ship runtime, schema, tests, and normative docs together. A hook-only rollout would leave the orchestrator asking unnecessarily; a docs-only rollout would instruct behavior the hook still blocks.
- Persisted hook state requires no separate command or destructive migration. The read boundary accepts the one legacy intent-gate shape, normalizes away `expiresAt`, and writes the current shape during the next state mutation.
- The authorization ledger is workspace-state-scoped and intentionally has no time-based pruning. Its entries are compact and survive sessions so a legitimate later delta can prove its base. Future compaction is out of scope unless measured state growth justifies a separate issue.
- Treat any failure to obtain canonical blueprint state or exact session identity as visible loss of the relevant bypass, never as permission to infer or synthesize authority.
- If full verification exposes unrelated pre-existing failures, record them separately; do not weaken the new gate or add fallback behavior to make the suite appear green.

## Acceptance Criteria

- Every framework spawn deterministically lands in one closed authorization result, and `checkpoint: true` or unresolved blueprint phase metadata reaches the hard gate before any bypass.
- Canonical runtime state—not writable handoff blueprint text—selects the phase checkpoint flag.
- All admitted handoffs have unique, boundary-validated IDs and hook-owned provenance; a delta passes only from an immediately named admitted base.
- Confirmed gates do not expire, and fully consumed gate records are deleted only after their admission record is persisted in the same transition.
- The standing grant is created only by exact UserPromptSubmit control input, works only for the matching `session_id`, and is visibly unavailable without that identity.
- Fuzzy PROCEED and corrective feedback match the settled grammar without intercepting unrelated prompts or checkpoint choices.
- Continuations are silent in chat but visible in structured logs.
- Handoff schema and orchestrator prose no longer require an agent-authored `proceed: true` on every spawn, while resume-state `false` and hard-gate enforcement remain intact.
- Focused and full verification commands pass with no leaked fixture state.

## Done Means

The operator is asked to type confirmation only at real decision boundaries, routine authorized work continues silently, and every bypass remains session-, phase-, or provenance-bound in hook-owned state with verified regression coverage.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured lookup surface; Hooks and Workflow coverage was spot-checked and is incomplete for several files this issue changes.
- `.claude/docs/llm-context.md` - framework vocabulary and bounded admin-skill context.
- `.claude/docs/framework-overview.md` - canonical spawn-lane, execution hierarchy, and checkpoint vocabulary.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - current undifferentiated confirmation rule and override/intent-gate ordering.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` - earlier enforcement owner for handoff-derived phase validity.
- `.claude/hooks/validation/validate-phase-sequence.ts` - canonical state-blueprint resolution and explicit target-error behavior.
- `.claude/hooks/infrastructure/phase-actor.ts` - shared parsed phase shape carrying `checkpoint`, `phase`, `skill`, and `scope`.
- `.claude/hooks/infrastructure/hook-state-core.ts` - persisted state types and read/mutate/write primitive.
- `.claude/hooks/infrastructure/hook-state-gates.ts` - current intent expiry, consumption retention, pending pointer, aliases, and override operations.
- `.claude/hooks/infrastructure/hook-state.ts` - public hook-state export surface.
- `.claude/hooks/infrastructure/gates.ts` - timing default source and TTL-less checkpoint precedent.
- `.claude/hooks/infrastructure/hook-logger.ts` - hook-envelope boundary that preserves raw protocol input.
- `.claude/hooks/types/index.ts` - `HookStdinData`, `ParsedHandoff`, and `EnforcementContext` types.
- `.claude/hooks/types/contracts.ts` - second handoff object contract used by validators and rules.
- `.claude/hooks/pretool/pretool-task.ts` - PreToolUse entrypoint that currently omits session identity from enforcement context.
- `.claude/hooks/userprompt/userprompt-controls.ts` - exact PROCEED grammar, checkpoint controls, feedback, and override commands.
- `.claude/hooks/validation/validate-handoff-schema.ts` - current universal confirmation requirement and missing handoff-ID validation.
- `.claude/hooks/validation/freshness-predicates.ts` - parked resume handoffs require explicit `user_confirmation.proceed: false`.
- `.claude/hooks/tests/test-spawn-gate-rule.ts` - current narrow rule coverage and state-reset pattern.
- `.claude/hooks/tests/test-checkpoint-gate-integration.ts` - existing spawned-hook JSON-stdin integration pattern and checkpoint coverage.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - existing fixture that expects false confirmation metadata to fail the universal base schema.
- `.claude/hooks/tests/test-resume-state-contract.ts` - existing process-level UserPromptSubmit harness and resume confirmation fixtures.
- `package.json` - hook typecheck/selftest/verification registration and full framework verification commands.
- `.claude/workflow/orchestrator/handoff-schema.md` - documented required ID and universal confirmation evidence contract.
- `.claude/workflow/orchestrator/invoke-contract.md` - user-authority step that currently requires explicit authority before every spawn.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` - universal pre-phase wait language and checkpoint behavior that must be separated.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - parked handoff confirmation must remain false through resume preparation.
- `.claude/workflow/orchestrator/handoff-drafting.md` - resolver boundary that deliberately leaves confirmation evidence to the invoke contract.
- `.claude/workflow/orchestrator/input-resolution.md` - linked universal `proceed: true` requirement requiring contract audit.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` - linked mini-blueprint checklist still naming universal true confirmation metadata.
- `.claude/workflow/orchestrator/resume-round-trip-example.md` - continuation example that deliberately writes a parked handoff with false confirmation metadata.
- `.claude/workflow/orchestrator/startup.md` - resume startup validation that preserves the parked false-confirmation contract.
- `issues/config.yaml` - configured lifecycle and grounding contract.

## Doc/Code Tensions

- `handoff-schema.md` calls `id` a required core field, but neither live handoff type requires it and `validateHandoffSchema` does not validate it. Resolve by typing and validating opaque handoff identity before ledger use.
- `handoff-schema.md`, `invoke-contract.md`, and `interaction-checkpoints.md` require `user_confirmation.proceed: true` or explicit PROCEED before every skill spawn, and the live schema validator enforces that universal claim. The approved tiered design requires silent continuations. Resolve by making the handoff field optional compatibility metadata, preserving explicit resume-state `false`, and making hook state the only runtime authority.
- The planning decision says to resolve checkpoint metadata through parsed blueprint phases, but live Task phase validation selects the blueprint from runtime state and ignores `handoff.blueprint`. Resolve by sharing canonical state-based phase resolution and blocking explicit blueprint mismatch; parsing the writable handoff-selected blueprint would violate the authority invariant.
- Claude Code documents `session_id` as a common hook input field, but live `HookStdinData` omits a normalized session field and PreToolUse passes only phase context. Resolve at the external-input boundary and carry `string | null` explicitly; do not synthesize a fallback identity.
- Live intent-gate consumption retains final records for TTL cleanup, while the approved design removes the TTL. Resolve with consume-to-ledger transfer and final deletion in one state mutation.
- The reference index does not directly cover several contract-bearing hook and validation files this issue changes, and its blueprint schema row omits `phases[].checkpoint`. Repair those rows in the same implementation.
- The implementation phase was already `I-draft` while this file remained a planning-pending scaffold. This pass replaces the scaffold with the inherited execution brief; no lifecycle correction is needed.
- `HandoffObject` declares optional `phase?: string` (`contracts.ts:96`) but `ParsedHandoff` does not — the two handoff contracts have drifted. Resolve by declaring `phase` on `ParsedHandoff` in the same boundary pass that adds `id`.

### Quality Self-Check

- Assessed inventory — runtime TypeScript: `engine.ts`, enforcement `index.ts`, `spawn-gate.ts`, `phase-sequence.ts`, `gates.ts`, `handoff-resolver.ts`, `hook-logger.ts`, `hook-state-core.ts`, `hook-state-gates.ts`, `hook-state.ts`, the Task/Skill/Bash/Web PreTool adapters, `userprompt-controls.ts`, `validate-handoff-schema.ts`, `validate-phase-sequence.ts`, `types/index.ts`, and `types/contracts.ts`; tests and registration: the seven modified hook fixtures, new `test-spawn-authorization-controls.ts`, and `package.json`; agent Markdown: the six modified orchestrator references and `reference-index.md`.
- Measurement method — a TypeScript-compiler AST scan compared `HEAD` and worktree function bodies, counting `if`, loops, `catch`, `case`, conditional expressions, and short-circuit `&&`/`||`, plus physical body lines, declared parameters, and lexical control-flow depth. `git --no-pager diff --check`, symbol-reference searches, focused fixtures, `hooks:typecheck`, `hooks:verify`, and `framework:verify` supplied the remaining evidence.
- AQ-COMPLEXITY-01 — high — newly reshaped control functions exceed the advisory cyclomatic ceiling of 15: `spawn-gate.run` is 34, `resolvePhaseTargetFromState` is 20, and `consumeIntentGateAndAuthorize` is 20. Their smallest remedy is extraction of admission, target-matching, and confirmed-gate selection helpers; the current explicit ordering is retained because it is the issue's security contract and is branch-covered.
- AQ-COMPLEXITY-02 — high — touched pre-existing functions remain above 15: `phase-sequence.run` 40 from 39, `handoff-resolver.draft` 70 from 69, `userprompt-controls.main` 37 from 33, and `validateHandoffSchema` 102 from 100; the final fail-closed state-read branch leaves `validatePhaseSequence` at 28 versus 42 before this issue. The smallest follow-up is contract-preserving extraction in dedicated issues rather than expanding this authorization diff.
- AQ-COMPLEXITY-03 — medium — new `issueIntentGate` measures 11, inside the 11–15 justification band; its single state mutation owns scope supersession, alias allocation, and gate creation, so splitting it would divide one persistence transition.
- AQ-COMPLEXITY-04 — medium — changed `readHookState` measures 15 and final `runEnforcement` measures 12. The read boundary intentionally centralizes cache selection, legacy-shape normalization, corruption recovery, and parsed-state publication; the engine keeps ordered aggregation and fail-closed exception conversion in one loop.
- AQ-SIZE-01 — medium — changed functions over the 50-line advisory threshold are `spawn-gate.run` 148, `resolvePhaseTargetFromState` 84, `consumeIntentGateAndAuthorize` 75, `validatePhaseSequence` 125, `userprompt-controls.main` 220, `validateHandoffSchema` 290, `handoff-resolver.draft` 224, `phase-sequence.run` 140, `readHookState` 63, `writeHookState` 74, and `runEnforcement` 58. The first four are the smallest authorization-specific extraction candidates; the rest are pre-existing large dispatch/boundary functions touched minimally or one ordered enforcement loop.
- AQ-NESTING-01 — medium — `userprompt-controls.main` remains at depth 5 and `validateHandoffSchema` at depth 8 versus the threshold of 4; all newly created authorization helpers are at depth 3 or less, and no signature exceeds three parameters.
- AQ-COGNITIVE-01 — cognitive complexity was not measured because no Sonar-compatible analyzer is installed; optional `eslint-plugin-sonarjs` would produce the exact required algorithm.
- AQ-DRY-01 — duplicate-line density and 100-token clone families were not numerically measured because `jscpd` is not installed. Manual changed-surface inspection found no re-inlined single-source constants or second authorization classifier; phase targeting and provenance mutation remain centralized.
- AQ-MAINTAINABILITY-01 — Visual Studio rebased Maintainability Index was not measured because Halstead Volume was not computed; an analyzer producing Halstead Volume is the smallest prerequisite.
- AQ-DEAD-01 — symbol-reference searches found consumers for the new public state APIs, classifier/resolver exports, union members, test file, and package registration; the parser result and persistence error types remain private implementation details. No dependency was added and no dead representable authorization tier was found.
- AQ-CHURN-01 — medium — `sourceForTier` is a single-call exhaustive mapping helper without a named future consumer. The smallest remedy is returning the ledger source from the classifier result, but the helper currently prevents a second non-exhaustive tier map.
- AQ-ELEGANCE-01 — the change passes Beck's tests/intent/no-duplication scan: one canonical phase resolver and one authorization classifier own the decisions, hook state owns provenance, the quality pass removed an override-before-checkpoint ordering defect, and QA fixes made unreadable canonical state plus persistence/rule failures block at their ownership boundaries. No information-free comments or fallback paths were added.
- AQ-SPEED-01 — low — no timing budget is declared. The final `framework:verify` workload completed successfully in roughly 84 seconds; qualitative hot-loop review found only bounded-by-`PROCEED` Damerau-Levenshtein work and linear gate/ledger scans, with no repeated parsing or I/O inside nested loops.
- AQ-MARKDOWN-01 — changed orchestration prose preserves one-H1 and heading order and passes the repository mojibake/docs checks plus the new universal-confirmation assertion. Several edited reference files were already longer than 100 lines without short tables of contents; this pass did not create or materially worsen that pre-existing navigation debt.
- Tier-2 Python, CSS, HTML/accessibility, and web-performance bands are not applicable to this TypeScript and agent-Markdown diff.
- Verification result — focused authorization, schema, phase, workspace, resume, persistence-failure, and process-isolation fixtures pass; `bun run hooks:typecheck`, `bun run hooks:verify`, and the final post-QA-fix `bun run framework:verify` all pass. Test-created `.spec`, `.temp`, hook-state backup, lock, and legacy-expiry residue were removed after verification, and the working tree contains only scoped source, test, documentation, and issue-artifact changes.

## Addendum Log

- 2026-07-16: Scaffold created at issue import.
- 2026-07-16: Rewritten at `I-draft` from the approved planning synthesis and live implementation grounding; added canonical blueprint trust, schema-confirmation compatibility, exact session protocol, state-transition, migration, test, and rollout constraints.
- 2026-07-16: Implementation synthesis — merged both independent positions and both round-1 rebuttals; all contested points resolved by evidence (optional confirmation field, shared light-variant phase resolver, lifetime ledger retention, top-level state keys, typed structural `phase`, crash-safe per-consume provenance, normalized-session-only reads); awaiting operator approval.
- 2026-07-16: Implementation quality self-check recorded after focused and full verification; retained measured advisory complexity items, fixed checkpoint dominance over the one-shot override, and made unparseable canonical state fail closed.
- 2026-07-16: Implementation QA reproduced the focused authorization/resume regressions and reported metrics, checked only evidenced plan items, and withheld sign-off: an existing-but-unreadable canonical state is misclassified as direct mode, persistence/rule exceptions can still produce an allowed spawn without durable provenance, the focused unit suite leaves an empty `.spec/` tree, and the Quality Self-Check omits the changed `readHookState` complexity-15 justification while overstating dead-export and residue evidence.
- 2026-07-16: Implementation QA remediation made existing-but-unreadable canonical state unresolved, made hook-state persistence and enforcement rule exceptions fail closed, required explicit nullable session context, added the missing unknown-parent/long-delay/unrelated-alias regressions, repaired fixture cleanup, and refreshed the quality evidence before re-review.
- 2026-07-16: Final implementation QA re-review signed off after reproducing unreadable-state and persistence-failure blocking, the complete authorization/state/prompt regression matrix, explicit nullable session propagation, refreshed quality metrics, focused typecheck, and zero `.spec`/`.temp` residue; no required defects remain.
- 2026-07-17: Merge blocked at NORMALIZE rebase. `worktree-spawn-gate-confirmation` (3 commits, base `99639800`) conflicts with 35 post-base `main` commits carrying merged `guard-caller-identity`, `handoff-envelope-ownership`, and `extension-phase-invisible` work. First rebased commit conflicts in `.claude/docs/reference-index.md`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/hook-state.ts`, `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, and `package.json`. Both sides changed hook-state, prompt-control, and phase-sequence semantics (SHARED-LOGIC class), so resolution needs a semantic integration pass with re-verification, not a mechanical merge. Rebase aborted; branch, worktree, and `D-merge` state preserved. Remedy: integrate the worktree branch onto current `main` (rebase with conflict-by-conflict semantic resolution, then `hooks:typecheck`/`hooks:verify`/`framework:verify`), then re-run merge-issue.
