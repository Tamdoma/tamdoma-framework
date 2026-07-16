# Planning Brief

Seed: `issues/open/spawn-gate-confirmation.md`
Issue root: `issues/open/spawn-gate-confirmation/`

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

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — the undifferentiated per-spawn rule; must learn to consult decision-weight signals (blueprint phase `checkpoint:` flag, delta linkage to a confirmed base handoff, standing authorization).
- `.claude/hooks/userprompt/userprompt-controls.ts` — the exact-match PROCEED regex and the confirmation feedback path.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — `INTENT_GATE_TTL_MS`, expiry behavior, and any new standing-grant state.
- `.claude/schemas/blueprint.schema.yaml` `phases[].checkpoint` — existing decision-weight signal the gate currently ignores.
- `.claude/workflow/orchestrator/handoff-schema.md` delta extension (`delta.base_handoff_id`) — existing continuation linkage the gate currently ignores.

## Non-Goals

- No change to the checkpoint gate itself (A/B/C/D resolution flow in `userprompt-controls.ts:126-161`).
- No weakening of the core security invariant: hook-state confirmations set only by UserPromptSubmit; no Task-prompt content scanning.
- No new confirmation UI beyond hook `additionalContext` feedback.
- No removal of the intent-gate mechanism itself — only its expiry; hard typed gates remain at `checkpoint: true` phases.
- The standing grant never bypasses `checkpoint: true` phases.
- No audit notice on continuation spawns — operator chose fully silent pass-through.

## Deliverables

- Tiered spawn-gate rule: hard typed gate at `checkpoint: true` phases; silent pass-through for the four continuation signals (checkpoint-false blueprint phases, delta-from-confirmed-base handoffs, active session grant, admin/park utility allowlist).
- Session-scoped standing grant: operator command to issue, operator command to revoke, stored in hook state, set only via UserPromptSubmit.
- Fully fuzzy confirmation matching in UserPromptSubmit: `proceed`-prefixed prose and close typos confirm; anything else near-missing gets visible corrective feedback.
- Gate expiry removal: pending gates persist until answered or superseded; no `proceed-no-gate` re-ask loop.
- Tests/fixtures for the new gate tiers per existing hook verification conventions (`bun run hooks:verify`).

## Inputs Reviewed

- Seed report `issues/open/spawn-gate-confirmation.md` (imported; recorded as `seed_path` in `state.yaml`).
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` (full rule).
- `.claude/hooks/infrastructure/hook-state-gates.ts` (intent gate lifecycle, TTLs, overrides).
- `.claude/hooks/userprompt/userprompt-controls.ts:60-219` (PROCEED matching, checkpoint resolution, overrides).
- `.claude/schemas/blueprint.schema.yaml:38-45` (`checkpoint` phase flag).
- `.claude/workflow/orchestrator/handoff-schema.md:112-134` (delta handoff extension, `base_handoff_id`).
- `.claude/docs/reference-index.md` Hooks row for `hook-state-gates.ts`.

## Findings

- `spawn-gate.ts` applies one rule to every Task spawn of a tamdoma skill; nothing in it reads `checkpoint:`, delta linkage, or any session-scoped grant. Confirmed against the live rule.
- The seed's "silent expiry" claim is confirmed for non-matching messages (any prose-carrying "proceed…" message bypasses the PROCEED branch entirely, producing zero feedback). For a bare `PROCEED` after expiry, feedback exists but is misleading ("PROCEED acknowledged but no pending spawn. Continue normally.") rather than actionable — see Doc/Code Tensions.
- The intent-gate system already supports batch aliases, consume limits, and idempotent confirmation; a tiered design can extend `issueIntentGate`/`consumeIntentGate` scope rather than adding a parallel gate type.
- `SPAWN OVERRIDE: NO PROCEED` state is validated against the spawn-gate TTL (`fromLegacyFormat('spawn_gate', override)`, `hook-state-gates.ts:498`) and consumed one-shot — confirming the seed's "reduces nothing over a session" claim.
- The checkpoint gate resolution path (`resolveCheckpointGate`) is a separate mechanism from intent gates; a continuation tier keyed on "phase follows an approved checkpoint" needs a bridge between checkpoint approval state and spawn-gate admission.

## Decision Framing

All four planning forks were resolved by the operator during the planning grill pass (2026-07-16); consultants treat these as settled and do not re-open them.

1. Continuation-tier admission signals — **all four in scope**: (a) blueprint phases with `checkpoint: false` inside an active blueprint run, (b) delta handoffs whose `base_handoff_id` descends from a confirmed authorization, (c) a session-scoped standing grant the operator can issue and revoke, and (d) a fixed allowlist of low-stakes admin/park utility skills that never gate. The standing grant does **not** cover `checkpoint: true` phases — ◆ checkpoints stay hard regardless of any grant.
2. Confirmation matching — **fully fuzzy**: accept `proceed`-prefixed prose (any case, any trailing text) and close typos of "proceed" as confirmation. The operator accepts the accidental-confirmation risk in exchange for zero re-ask friction.
3. Gate TTL — **remove expiry entirely** (expiry only, not the gate mechanism): a pending gate stays valid until the operator answers it or the spawn attempt is superseded. No more `proceed-no-gate` re-ask loops. `INTENT_GATE_TTL_MS`-based expiry checks in issue/confirm/consume paths go away; housekeeping of stale gates must find a non-time trigger (supersession/consumption), left to implementation planning.
4. Soft-gate shape for continuation spawns — **fully silent**: no gate artifact, no per-spawn notice. The operator declines an audit-trail notice line.

## Detailed Checklist

- [ ] Define the tier taxonomy (hard gate / continuation) in `spawn-gate.ts` with the four settled continuation signals as deterministic selectors.
- [ ] Wire blueprint `checkpoint:` visibility into the enforcement context so the rule can read the active phase's flag; `checkpoint: true` keeps the hard gate.
- [ ] Honor delta handoffs whose `base_handoff_id` descends from a confirmed authorization per `handoff-schema.md` delta fields.
- [ ] Define the admin/park utility allowlist and its home (skill metadata vs rule-local constant — implementation planning decides placement per existing conventions).
- [ ] Implement the session-scoped standing grant: issue/revoke operator commands in `userprompt-controls.ts`, grant state in hook state, never applying to `checkpoint: true` phases.
- [ ] Implement fully fuzzy confirmation matching in `userprompt-controls.ts` (proceed-prefixed prose, close typos) with visible corrective feedback on residual near-misses.
- [ ] Remove intent-gate expiry from issue/confirm/consume paths in `hook-state-gates.ts`; replace time-based housekeeping with supersession/consumption cleanup.
- [ ] Preserve security invariants: UserPromptSubmit-only confirmation, no Task-prompt scanning, unguessable gate IDs.
- [ ] Add/extend hook fixtures for: hard-gate block at checkpoint phases, all four continuation pass-throughs, fuzzy-match acceptance, near-miss feedback, grant issue/revoke, grant-does-not-cover-checkpoint.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

## Acceptance Criteria

- A spawn for a `checkpoint: true` phase still blocks until unforgeable typed confirmation, even while a session grant is active.
- A continuation spawn covered by any of the four settled signals proceeds silently, with no typed ritual and no notice.
- A `proceed`-prefixed message ("proceed. Make sure to…") and a close typo ("proceeed") both confirm the pending gate.
- A residual near-miss that fuzzy matching cannot accept produces visible corrective feedback instead of silence.
- A pending gate never expires: confirming it minutes or hours later still authorizes the spawn without a re-ask.
- The operator can issue and revoke a session-scoped standing grant with typed commands; while active, all non-checkpoint spawns flow.
- No confirmation path trusts orchestrator-writable fields or Task prompt content.

## Done Means

The operator types a confirmation only at real decision boundaries; continuation work flows on existing authority; every failed confirmation attempt tells the operator what to do next.

## Grounding Anchors

- `.claude/docs/reference-index.md` — Hooks-section lookup for gate state ownership.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — live undifferentiated spawn rule; behavior truth for the gate.
- `.claude/hooks/infrastructure/hook-state-gates.ts` — intent gate lifecycle, TTL constants, spawn override one-shot semantics.
- `.claude/hooks/userprompt/userprompt-controls.ts` — PROCEED regex, confirmation feedback paths, override commands.
- `.claude/schemas/blueprint.schema.yaml` — `phases[].checkpoint` decision-weight flag.
- `.claude/workflow/orchestrator/handoff-schema.md` — delta handoff extension and `base_handoff_id` linkage.
- `.claude/hooks/infrastructure/hook-logger.ts` — hook-envelope preservation surface for session identity.
- `.claude/hooks/types/index.ts` — typed hook input and enforcement-context boundary.
- `.claude/hooks/pretool/pretool-task.ts` — live PreToolUse path that currently passes only phase context into enforcement.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live delta validation proving `base_handoff_id` shape but not authorization provenance.
- `.claude/hooks/infrastructure/hook-state-core.ts` — intent-gate and persisted hook-state types available for authorization provenance.
- `.claude/docs/llm-context.md` — framework vocabulary and bounded admin-skill inventory.
- `.claude/docs/framework-overview.md` — execution hierarchy, checkpoint, and canonical spawn-lane vocabulary.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — parsed handoff loading into the normalized PreToolUse invocation.
- `.claude/hooks/infrastructure/gates.ts` — unified TTL-less checkpoint precedent and intent timing default.
- `.claude/hooks/infrastructure/phase-actor.ts` — exported blueprint phase parser carrying the live `checkpoint` flag.
- `.claude/hooks/posttool/posttool-core.ts` — current private phase-name matching and post-execution checkpoint activation flow.
- `.claude/hooks/infrastructure/skill-registry.ts` — frontmatter-backed registry and category surface that must not own bypass authority.

## Doc/Code Tensions

- Seed says failed confirmations are silent. Live `userprompt-controls.ts:109-113` shows a bare expired `PROCEED` does emit `additionalContext` ("PROCEED acknowledged but no pending spawn. Continue normally.") — visible but misleading, since it neither names the expiry nor the recovery step. Messages with extra text or typos truly produce no feedback. Resolved term for this brief: "silent or misleading failure feedback."
- Seed cites `INTENT_GATE_TTL_MS = 300000, hook-state-gates.ts`; live value is `getTiming('intent_gate_ttl_ms') || 300000` — the constant is sourced from `gates.ts` `TIMING_DEFAULTS` with a 300000 fallback, so the repair surface includes `gates.ts` timing defaults, not only the fallback literal.
- The brief calls for a session-scoped standing grant, but the live hook path does not carry a session identity into `EnforcementContext`: `HookStdinData.raw` preserves the envelope, while `pretool-task.ts` calls enforcement with only `{ phase: 'pre' }`. A true session grant therefore requires typed session-identity plumbing through `hook-logger.ts`, `types/index.ts`, and `pretool-task.ts`; otherwise the state would be a durable grant, not a session grant.
- The brief treats `delta.base_handoff_id` as continuation authorization lineage, but live schema validation proves only that it is a non-empty string, and `spawn-gate.ts` neither records nor checks handoff IDs. Implementation must add hook-owned authorization provenance keyed by handoff ID before delta linkage can be trusted.
- The handoff document lists `id` as a required core field, but live `ParsedHandoff` does not declare `id` and `validateHandoffSchema` does not validate its presence or shape. The ledger design therefore requires typed, boundary-validated handoff identity before `id` can serve as an authorization key.
- Reference-index spot-check found missing direct live rows for `spawn-gate.ts`, `userprompt-controls.ts`, `phase-actor.ts`, `posttool-core.ts`, `pretool-task.ts`, and `validate-handoff-schema.ts`; the existing `blueprint.schema.yaml` row also omits its contract-bearing `phases[].checkpoint` field. These are index-coverage gaps that must be repaired with the gate change.

## Addendum Log

- 2026-07-16: Imported from seed `issues/open/spawn-gate-confirmation.md`; grounding pass confirmed all seed code claims with the two nuances recorded in Doc/Code Tensions.
- 2026-07-16: Planning grill pass (two question rounds) settled all four decision forks; operator answers integrated into scope, non-goals, deliverables, decision framing, checklist, and acceptance criteria.
- 2026-07-16: Codex independent-position grounding added the session-binding, delta-provenance, and reference-index coverage tensions.
- 2026-07-16: Codex rebuttal grounding expanded reference-index coverage and recorded the required-handoff-id documentation/validation divergence found while evaluating delta authorization.
