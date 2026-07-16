# Planning Brief

Seed: `issues/open/spawn-gate-confirmation.md`
Issue root: `issues/open/spawn-gate-confirmation/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

Requested change: Tier the spawn confirmation gate so a typed confirmation is demanded only at ◆ phase checkpoints and important sub-phase completions; routine continuation spawns ride on authorization already given.
Outcome sought: The operator confirms proportionally to decision weight — an unforgeable typed gate where his judgment is actually needed, no ritual for work he already directed — and failed confirmation attempts produce visible feedback instead of silent expiry.
Why this matters now: In one working session (tamdoma consumer repo, 2026-07-16) the operator was gated ~8 times in a row for already-authorized work, with roughly half the confirmation attempts failing silently on regex misses or TTL expiry. Direct quote: "I don't want to have to type proceed every time. This is crazy. Only in phase checkpoints, and when important subphases are done."
Constraints and exclusions: The gate's core security property must survive — confirmation authority comes from UserPromptSubmit observing real user input, never from orchestrator-writable handoff fields or Task prompt content.
Decision trigger: Operator approval of the planning synthesis.

## Observed Symptom

Every framework-skill worker spawn — checkpoint-bearing or not — blocks with `[spawn-confirmation-required]` and demands a chat message matching `/^PROCEED(?:\s+(B\d+))?[.!]?$/i` (`.claude/hooks/userprompt/userprompt-controls.ts:89`). Observed failure modes:

- Messages carrying any additional text ("proceed. Make sure to use the framework orchestration methods…") never enter the PROCEED branch and produce no feedback at all.
- Confirmations arriving after the 5-minute gate TTL (`INTENT_GATE_TTL_MS`, `.claude/hooks/infrastructure/hook-state-gates.ts:113`) land as `proceed-no-gate`; the orchestrator must re-attempt the spawn to mint a fresh gate and ask again.
- A typo ("proceeed") misses the regex the same way as extra text.
- The only bypass, `SPAWN OVERRIDE: NO PROCEED`, is one-shot per spawn (`clearSpawnOverride()` on consume, `spawn-gate.ts:44`), so it reduces nothing over a session.

## Expected Behavior

Confirmation demanded proportionally to decision weight: an unforgeable typed gate at ◆ checkpoints and other operator-decision boundaries; routine continuation spawns (next blueprint phase after checkpoint approval, delta-revision workers applying rulings just issued, admin/park utilities) flow without a typed ritual. Failed confirmation attempts produce visible, actionable feedback.

## Scope

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — hosts the new spawn-authorization classifier and the rule-local utility allowlist.
- `.claude/hooks/userprompt/userprompt-controls.ts` — fuzzy confirmation parsing, corrective feedback, and the `SPAWN GRANT` command pair.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — expiry removal, supersession/consumption lifecycle, grant state, and the authorization-provenance ledger.
- `.claude/hooks/infrastructure/hook-state-core.ts` — typed state additions (grant, ledger; `scope.handoffIds` already anticipates handoff provenance).
- `.claude/hooks/types/index.ts`, `.claude/hooks/infrastructure/hook-logger.ts`, `.claude/hooks/pretool/pretool-task.ts` — typed session-identity plumbing into `EnforcementContext`.
- `.claude/hooks/validation/validate-handoff-schema.ts` and `ParsedHandoff` — typed boundary validation of the handoff `id` field, prerequisite of the delta ledger.
- `.claude/hooks/infrastructure/phase-actor.ts` — shared `parseBlueprintPhases` reused by the classifier (read-only reuse; no posttool imports).
- `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/reference-index.md` — contract prose and index alignment in the same implementation.

## Non-Goals

- No change to the checkpoint gate itself (A/B/C/D resolution flow in `userprompt-controls.ts:126-161`).
- No weakening of the core security invariant: hook-state confirmations set only by UserPromptSubmit; no Task-prompt content scanning.
- No new confirmation UI beyond hook `additionalContext` feedback.
- No removal of the intent-gate mechanism itself — only its expiry; hard typed gates remain at `checkpoint: true` phases.
- The standing grant never bypasses `checkpoint: true` phases.
- No audit notice on continuation spawns — operator chose fully silent pass-through (chat-silent; structured hook-log entries remain).
- The spawn classifier does not become a second phase-validity authority — explicit phase-resolution errors stay owned by the earlier `phase-sequence` rule.
- No new gate framework, no frontmatter- or category-derived bypass authority, no general handoff registry (the ledger records admissions only).

## Deliverables

- One fail-closed spawn-authorization classifier in `spawn-gate.ts` returning a closed result set (`hard-gate`, `blueprint-continuation`, `authorized-delta`, `session-grant`, `utility-allowlist`) with `checkpoint: true` dominating every bypass.
- Hook-owned authorization-provenance ledger keyed by boundary-validated handoff ID, populated on confirmed-gate consumption and structurally admitted continuations; delta spawns pass only when their immediate `base_handoff_id` is in the ledger.
- Session-scoped standing grant: `SPAWN GRANT: ON` / `SPAWN GRANT: OFF` UserPromptSubmit commands, `{ sessionId, grantedAt }` state, session-ID comparison on every admission, fail-visible issuance without session identity.
- Rule-local frozen utility allowlist: exactly `admin-create-resume-state`, `admin-project-status`, `admin-review-handoff`.
- Fuzzy confirmation matching: punctuation-stripped first token accepted at exact `proceed` or Damerau-Levenshtein distance 1, `B<n>` alias from the immediately following token only, corrective feedback on residual near-misses while a gate is pending.
- Gate expiry removal with deterministic lifecycle: same-scope pending supersession; fully consumed records deleted after provenance transfer.
- Orchestrator contract prose and reference-index updates teaching the same taxonomy the hooks enforce.
- Tests/fixtures for every tier, every combination against `checkpoint: true`, fuzzy accept/reject, grant lifecycle, ledger lineage, and no-expiry long-delay confirmation (`bun run hooks:verify`).

## Inputs Reviewed

- Seed report `issues/open/spawn-gate-confirmation.md` (imported; recorded as `seed_path` in `state.yaml`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds each (round 2 operator-requested).
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `engine.ts` (`RULE_PRIORITIES`), `rules/phase-sequence.ts`.
- `.claude/hooks/infrastructure/hook-state-gates.ts`, `hook-state-core.ts`, `gates.ts`, `phase-actor.ts`, `hook-logger.ts`, `skill-registry.ts`.
- `.claude/hooks/userprompt/userprompt-controls.ts:60-219`, `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/posttool/posttool-core.ts`.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `validate-phase-sequence.ts`, `.claude/hooks/types/index.ts`.
- `.claude/schemas/blueprint.schema.yaml:38-45`, `.claude/workflow/orchestrator/handoff-schema.md:112-134`, `invoke-contract.md`, `interaction-checkpoints.md`.
- `.claude/docs/reference-index.md` (targeted rows), `llm-context.md`, `framework-overview.md`.

## Findings

- `spawn-gate.ts` applies one rule to every Task spawn of a tamdoma skill; nothing in it reads `checkpoint:`, delta linkage, or any session-scoped grant. Confirmed against the live rule.
- Rule ordering already partitions phase-resolution failures: `phase-sequence` runs at priority 21 before `spawn-gate` at 40 (`engine.ts` `RULE_PRIORITIES`), and `validatePhaseSequence` terminal-blocks explicit unknown phase, unknown scope, phase/skill mismatch, and unreachable phase. Only fail-open residuals reach the spawn classifier: absent/unparseable state, no active blueprint, unloadable phase list, or a skill not declared as a blueprint phase (`validate-phase-sequence.ts`).
- `parseBlueprintPhases` is the shared exported phase parser carrying the `checkpoint` flag; the posttool matcher `getMatchedBlueprintPhase` is module-private (`posttool-core.ts:75`), so the classifier reuses the parser plus its own pure matching, never posttool orchestration.
- `IntentGateState.scope.handoffIds?: string[]` exists unused (`hook-state-core.ts:45`), so handoff provenance extends an existing state shape.
- `delta.base_handoff_id` is validated only as a non-empty string (`validate-handoff-schema.ts:1098`), and the handoff `id` core field is neither declared on `ParsedHandoff` (`types/index.ts:224-234`) nor validator-enforced — both are orchestrator-writable today, so neither can carry authorization authority without a hook-owned ledger and typed `id` validation.
- The typed hook path carries no session identity: `HookStdinData.raw` preserves the envelope (`hook-logger.ts:120`) but `pretool-task.ts` calls enforcement with only `{ phase: 'pre' }` — a grant without threaded session ID would be durable, not session-scoped.
- `consumeIntentGate` retains fully consumed gates ("Keep gate for audit trail, will be cleaned by TTL", `hook-state-gates.ts:293`); with expiry removed, retention must be replaced by delete-after-provenance-transfer or hook state grows without bound. `cleanupPendingIntentGates` already provides the non-time deletion pattern; the unified `checkpoint_gate` is already TTL-less (`gates.ts` `GATE_TYPES`).
- Skill frontmatter is agent-writable repo content (`skill-registry.ts`), and the `admin` category contains framework-mutating skills — neither prefix nor frontmatter may grant bypass authority.
- `invoke-contract.md` and `interaction-checkpoints.md` still instruct PROCEED-before-every-spawn; roughly half the observed ritual is orchestrator-initiated prose, so the hook change alone fixes only half the pain.

## Decision Framing

All four product forks were resolved by the operator during the planning grill pass (2026-07-16) and are settled: (1) all four continuation signals in scope, grant never covers `checkpoint: true`; (2) fully fuzzy matching; (3) remove expiry only; (4) fully silent continuation.

All five technical forks raised during consultation were resolved by evidence across two rebuttal rounds; none requires an operator ruling:

1. **Delta authority** — resolved for the hook-owned provenance ledger (Codex). Structural `delta.enabled` validation proves shape, not authorization; trusting it would mint authority from an orchestrator-writable field, which the brief's Non-Goals forbid. Claude conceded in round 1.
2. **Session binding** — resolved as a planning commitment (Codex). Thread a typed session ID through `hook-logger.ts` → `types/index.ts` → `pretool-task.ts`; startup-boundary cleanup alone leaves a stale-grant window. Claude conceded in round 1 and settled it in round 2.
3. **Consumed-gate lifecycle** — resolved for delete-after-provenance-transfer (Codex). Live consumption retains records for TTL cleanup that will no longer exist. Claude conceded in round 2.
4. **Phase-resolution reuse** — resolved for shared parser + pure rule-local classifier (converged). The posttool matcher is private; nothing imports posttool orchestration into the enforcement lane.
5. **Unresolvable blueprint phase** — resolved for the diagnostic-carrying hard gate (Claude), with Codex's precision: classification falls **directly** to `hard-gate` with reason `phase-unresolved` before any grant/delta/allowlist evaluation, and the block message carries the resolution diagnostic plus the ordinary PROCEED instruction. Codex withdrew its terminal-block recommendation in round 2 after live rule ordering showed explicit resolution errors are already terminally owned by `phase-sequence` at priority 21; a second terminal block in `spawn-gate.ts` would duplicate that ownership, while the residual fail-open lane keeps today's typed-confirmation floor.

## Decision

Implement one fail-closed `classifySpawnAuthorization` step at the top of `spawn-gate.ts:run`, keeping the existing intent-gate mechanism as the hard-gate executor:

1. Resolve live phase metadata first via `parseBlueprintPhases`. A resolved `checkpoint: true` phase returns `hard-gate` before every bypass. A resolved `checkpoint: false` phase returns `blueprint-continuation`. A blueprint-mode handoff whose phase cannot be resolved to exactly one live phase returns `hard-gate` with reason `phase-unresolved` — falling directly to the hard gate, skipping all bypass tiers, with the resolution diagnostic in the block message.
2. For remaining non-checkpoint spawns, admit in order: `authorized-delta` (immediate `base_handoff_id` present in the hook-owned ledger), `session-grant` (active grant whose stored session ID matches the current validated session), `utility-allowlist` (frozen three-skill set). Direct-mode spawns matching none remain hard-gated.
3. Record authorization provenance keyed by boundary-validated handoff `id` when a confirmed hard gate is consumed and when a continuation is structurally admitted. Typed validation of `id` on `ParsedHandoff` and in `validateHandoffSchema` is a prerequisite. Never infer provenance from `user_confirmation.proceed`, Task text, or `base_handoff_id` alone.
4. Make intent gates non-expiring: strip `expiresAt` from issue/confirm/consume/pending-read paths, remove the `intent_gate_ttl_ms` timing default and `cleanupExpiredIntentGates`; supersede same-scope pending gates deterministically on new issue; delete fully consumed records after provenance transfer.
5. Fuzzy confirmation in UserPromptSubmit: punctuation-stripped first token, exact `proceed` or DL distance 1; `B<n>` alias only from the immediately following token; checkpoint A/B/C/D resolution preserved and fixture-guaranteed; corrective `additionalContext` on residual near-misses while a gate is pending. `SPAWN GRANT: ON` / `SPAWN GRANT: OFF` join the existing control-token grammar; issuance fails visibly without session identity.
6. Continuation passes are chat-silent but emit structured hook-log entries naming the admitting tier. The one-shot `SPAWN OVERRIDE: NO PROCEED` remains a separate explicit escape hatch and must not become the grant storage path.
7. Update `invoke-contract.md`, `interaction-checkpoints.md`, `handoff-schema.md` confirmation wording, and `reference-index.md` (including the coverage gaps in Doc/Code Tensions) in the same implementation.

Staged-delivery fallback (not the plan): if implementation planning finds the phase-resolution or session-ID plumbing harder than expected, fuzzy matching + expiry removal + grant + allowlist may ship first with the two handoff-inspecting tiers following — scope stays locked, only sequencing flexes.

Residual risks accepted or carried: fuzzy false positives ("Proceed with caution, but first…" confirms) — operator-accepted at the grill; never-expiring confirmed-but-unconsumed gates bounded by supersession — operator chose no expiry; ledger growth bounded by admission-only scope, with exact retention policy left to implementation planning.

## Detailed Checklist

Workstream A — classifier and tiers (`spawn-gate.ts`):
- [ ] Closed spawn-authorization result type and pure `classifySpawnAuthorization`; `checkpoint: true` dominant; default-deny to `hard-gate`.
- [ ] Phase resolution via shared `parseBlueprintPhases` (`phase-actor.ts`); match by handoff phase first, then scope per the duplicate-skill contract; no posttool imports.
- [ ] `phase-unresolved` → direct `hard-gate` with diagnostic-carrying block message; bypass tiers skipped.
- [ ] Rule-local frozen allowlist constant: `admin-create-resume-state`, `admin-project-status`, `admin-review-handoff`; expansion requires a reviewed code change.
- [ ] Combination fixtures: `checkpoint: true` with active grant, with authorized delta, and with allowlisted skill — every combination hard-gates.

Workstream B — authorization provenance ledger:
- [ ] Typed handoff `id` on `ParsedHandoff` and presence/shape validation in `validateHandoffSchema` (boundary validation precedes the ledger).
- [ ] Ledger state in `hook-state-core.ts`/`hook-state-gates.ts` (extending the anticipated `scope.handoffIds` shape) with source, parent ID when applicable, and authorization time; admission records only, not a handoff registry.
- [ ] Populate on confirmed hard-gate consumption and on structurally admitted continuations.
- [ ] Delta tier passes only on immediate ledger-present base; tests for unknown, forged, valid, and two-hop lineage.

Workstream C — session-scoped grant:
- [ ] Thread the stable hook-protocol session ID: parse once in `hook-logger.ts`, type in `types/index.ts`, pass through `pretool-task.ts` into `EnforcementContext`.
- [ ] `SPAWN GRANT: ON` / `SPAWN GRANT: OFF` in `userprompt-controls.ts`; store `{ sessionId, grantedAt }`; compare session on every admission; delete on OFF.
- [ ] Fail-visible issuance and admission diagnostics when session identity is absent; cross-session mismatch rejection test.

Workstream D — confirmation parsing and gate lifecycle:
- [ ] Pure first-token parser: punctuation strip, exact `proceed` or DL-1; immediate-next-token `B<n>` alias; invalid-alias feedback preserved.
- [ ] Corrective `additionalContext` naming accepted forms on residual near-miss while a gate is pending.
- [ ] Fixture asserting checkpoint A/B/C/D resolution is never swallowed by fuzzy PROCEED.
- [ ] Remove `expiresAt` stamping and checks from issue/confirm/consume/getPending; remove `intent_gate_ttl_ms` from `gates.ts` `TIMING_DEFAULTS`; retire `cleanupExpiredIntentGates`.
- [ ] Same-scope pending supersession on issue; delete fully consumed records after provenance transfer; long-delay confirmation test with controlled clock.
- [ ] Continuation passes chat-silent with structured `emit` entries naming the admitting tier; `SPAWN OVERRIDE` preserved as separate one-shot escape hatch.

Workstream E — contracts, index, verification:
- [ ] Update `invoke-contract.md` (user-authority gate step), `interaction-checkpoints.md` (pre-phase validation protocol), and `handoff-schema.md` confirmation wording to the hard-gate/continuation taxonomy.
- [ ] Repair `reference-index.md` coverage gaps (rows for `spawn-gate.ts`, `phase-sequence.ts`, `userprompt-controls.ts`, `phase-actor.ts`, `posttool-core.ts`, `pretool-task.ts`, `validate-handoff-schema.ts`, `validate-phase-sequence.ts`; add `phases[].checkpoint` to the blueprint schema row).
- [ ] Extend `test-spawn-gate-rule.ts` with the classification matrix; process-level UserPromptSubmit test for fuzzy matching and grant commands.
- [ ] Preserve Agent-to-Task canonicalization and all existing checkpoint-gate behavior; run focused spawn-gate/prompt-control/checkpoint/phase-sequence/state-lifecycle tests, then `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`.

## Acceptance Criteria

- A spawn for a `checkpoint: true` phase still blocks until unforgeable typed confirmation, even while a session grant is active, a valid delta lineage exists, or the skill is allowlisted.
- A continuation spawn covered by any of the four settled signals proceeds chat-silently, with a structured log entry naming the admitting tier.
- A blueprint-mode spawn whose phase cannot be resolved hard-gates with a block message carrying the resolution diagnostic and the PROCEED instruction; it never passes any continuation tier.
- A delta spawn passes only when its immediate `base_handoff_id` is present in the hook-owned ledger; unknown or forged base IDs hard-gate.
- A `proceed`-prefixed message ("proceed. Make sure to…") and a one-edit typo ("proceeed", "procede") both confirm the pending gate; a residual near-miss produces corrective feedback naming the accepted forms.
- A pending gate never expires: confirming it minutes or hours later still authorizes the spawn without a re-ask; fully consumed gate records do not accumulate.
- The operator can issue and revoke the standing grant with typed commands; the grant works only in its issuing session and fails visibly when session identity is unavailable.
- No confirmation or continuation path trusts orchestrator-writable fields or Task prompt content.
- Orchestrator contract prose no longer instructs PROCEED-before-every-spawn; the reference index covers the touched surfaces.

## Done Means

The operator types a confirmation only at real decision boundaries; continuation work flows on existing authority; every failed confirmation attempt tells the operator what to do next; the orchestrator's own instructions agree with what the hooks enforce.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/engine.ts` - live rule-priority ordering (`phase-sequence: 21`, `spawn-gate: 40`) that partitions phase-resolution ownership.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` - canonical Task adapter from the enforcement rule to phase-sequence validation.
- `.claude/hooks/validation/validate-phase-sequence.ts` - terminal ownership of explicit phase-target errors and the fail-open residual cases that reach the spawn classifier.
- `.claude/docs/reference-index.md` — Hooks-section lookup for gate state ownership.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — live undifferentiated spawn rule; behavior truth for the gate.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — intent gate lifecycle, TTL constants, consumed-record retention, spawn override one-shot semantics.
- `.claude/hooks/userprompt/userprompt-controls.ts` — PROCEED regex, confirmation feedback paths, override command grammar.
- `.claude/schemas/blueprint.schema.yaml` — `phases[].checkpoint` decision-weight flag.
- `.claude/workflow/orchestrator/handoff-schema.md` — delta handoff extension and `base_handoff_id` linkage.
- `.claude/workflow/orchestrator/invoke-contract.md` — orchestrator PROCEED-per-spawn contract prose slated for alignment.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` — pre-phase validation protocol prose slated for alignment.
- `.claude/hooks/infrastructure/hook-logger.ts` — hook-envelope preservation surface for session identity.
- `.claude/hooks/types/index.ts` — typed hook input, `ParsedHandoff`, and enforcement-context boundary.
- `.claude/hooks/pretool/pretool-task.ts` — live PreToolUse path that currently passes only phase context into enforcement.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live delta validation proving `base_handoff_id` shape but not authorization provenance.
- `.claude/hooks/infrastructure/hook-state-core.ts` — intent-gate and persisted hook-state types, including unused `scope.handoffIds`.
- `.claude/docs/llm-context.md` — framework vocabulary and bounded admin-skill inventory.
- `.claude/docs/framework-overview.md` — execution hierarchy, checkpoint, and canonical spawn-lane vocabulary.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — parsed handoff loading into the normalized PreToolUse invocation.
- `.claude/hooks/infrastructure/gates.ts` — unified TTL-less checkpoint precedent and intent timing default.
- `.claude/hooks/infrastructure/phase-actor.ts` — exported blueprint phase parser carrying the live `checkpoint` flag.
- `.claude/hooks/posttool/posttool-core.ts` — private phase-name matching; boundary proof that only the parser is shared.
- `.claude/hooks/infrastructure/skill-registry.ts` — frontmatter-backed registry and category surface that must not own bypass authority.

## Doc/Code Tensions

- Seed says failed confirmations are silent. Live `userprompt-controls.ts:109-113` shows a bare expired `PROCEED` does emit `additionalContext` ("PROCEED acknowledged but no pending spawn. Continue normally.") — visible but misleading, since it neither names the expiry nor the recovery step. Messages with extra text or typos truly produce no feedback. Resolved term for this brief: "silent or misleading failure feedback."
- Seed cites `INTENT_GATE_TTL_MS = 300000, hook-state-gates.ts`; live value is `getTiming('intent_gate_ttl_ms') || 300000` — the constant is sourced from `gates.ts` `TIMING_DEFAULTS` with a 300000 fallback, so the repair surface includes `gates.ts` timing defaults, not only the fallback literal.
- The brief calls for a session-scoped standing grant, but the live hook path does not carry a session identity into `EnforcementContext`: `HookStdinData.raw` preserves the envelope, while `pretool-task.ts` calls enforcement with only `{ phase: 'pre' }`. A true session grant therefore requires typed session-identity plumbing through `hook-logger.ts`, `types/index.ts`, and `pretool-task.ts`; otherwise the state would be a durable grant, not a session grant.
- The brief treats `delta.base_handoff_id` as continuation authorization lineage, but live schema validation proves only that it is a non-empty string, and `spawn-gate.ts` neither records nor checks handoff IDs. Implementation must add hook-owned authorization provenance keyed by handoff ID before delta linkage can be trusted.
- The handoff document lists `id` as a required core field, but live `ParsedHandoff` does not declare `id` and `validateHandoffSchema` does not validate its presence or shape. The ledger design therefore requires typed, boundary-validated handoff identity before `id` can serve as an authorization key.
- Live `consumeIntentGate` retains fully consumed gates with the comment "Keep gate for audit trail, will be cleaned by TTL" (`hook-state-gates.ts:293`) — a retention contract that becomes unbounded once TTL cleanup is removed; the merged lifecycle replaces it with delete-after-provenance-transfer.
- `invoke-contract.md` and `interaction-checkpoints.md` mandate PROCEED before every skill spawn, which will contradict the tiered rule until updated in the same implementation.
- Reference-index spot-check found missing direct live rows for `spawn-gate.ts`, `phase-sequence.ts`, `userprompt-controls.ts`, `phase-actor.ts`, `posttool-core.ts`, `pretool-task.ts`, `validate-handoff-schema.ts`, and `validate-phase-sequence.ts`; the existing `blueprint.schema.yaml` row also omits its contract-bearing `phases[].checkpoint` field. These index-coverage gaps must be repaired with the gate change.

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/spawn-gate-confirmation.md`; grounding pass confirmed all seed code claims with the two nuances recorded in Doc/Code Tensions.
- 2026-07-16: Planning grill pass (two question rounds) settled all four decision forks; operator answers integrated into scope, non-goals, deliverables, decision framing, checklist, and acceptance criteria.
- 2026-07-16: Codex independent-position grounding added the session-binding, delta-provenance, and reference-index coverage tensions.
- 2026-07-16: Codex rebuttal grounding expanded reference-index coverage and recorded the required-handoff-id documentation/validation divergence found while evaluating delta authorization.
- 2026-07-16: Codex rebuttal round-2 grounding resolved the final phase-resolution fork against live rule ordering and added the newly observed phase-sequence reference-index gaps.
- 2026-07-16: Planning synthesis — merged both positions and both rebuttal rounds into one decision; all five technical forks resolved by evidence (ledger, session binding, consumed-gate deletion, parser-only reuse, diagnostic-carrying hard gate with direct fall-through); awaiting operator approval.
