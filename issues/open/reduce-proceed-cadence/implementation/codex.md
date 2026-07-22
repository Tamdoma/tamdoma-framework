# Position

Implement the approved plan as one dependency-gated change with three independently testable seams: canonical execution context, deterministic handoff identity, and blueprint checkpoint declarations. Do not start code edits until `spawn-admission-atomicity` has landed, then rebase so the new continuation tier uses the repaired admission/ledger path rather than planning against a stale copy.

The runtime change should preserve a single canonical state read. `resolvePhaseTargetFromState` already parses the workspace snapshot while resolving the target, whereas `spawn-gate.ts` currently receives only the target; adding a second state read in the spawn gate would permit target and liveness to come from different snapshots. Expose a target-context result from the validator containing both `CanonicalPhaseTargetResolution` and the parsed workflow posture, keep `resolveCanonicalPhaseTarget` as a compatibility wrapper, and pass a precomputed boolean into the pure classifier. This changes the carrier, not the resolver's matching rules. (`.claude/hooks/validation/validate-phase-sequence.ts`; `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`)

The snapshot boundary should parse `workflow_state` into a strict union plus `null`, not an unconstrained string. The schema and state machine define the complete vocabulary, while the current `WorkspaceStateSnapshot` omits the field. (`.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/state-machine.json`; `.claude/hooks/infrastructure/phase-actor.ts`)

Handoff identity derivation needs one important distinction: derive the active phase and its scope only when the active phase's declared skill matches the requested skill. A Tamdoma skill absent from the blueprint must remain phase-less so it resolves as `outside-blueprint` and can use the new active-execution tier; assigning the current phase to that skill would manufacture `phase-skill-mismatch` and defeat the approved policy. Explicit phase/scope values must still be copied and validated, and readable canonical contradictions must throw rather than being rewritten. (`.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/hooks/validation/validate-phase-sequence.ts`)

# Recommended Direction

1. **Land the dependency and freeze baseline behavior.** Merge/rebase after `spawn-admission-atomicity`, then run the focused spawn-gate test before changing cadence.
2. **Add one-snapshot execution context.**
   - Add a strict `WorkspaceWorkflowState` union and `workflowState` field to `WorkspaceStateSnapshot`; parse unknown/missing values as `null` at the state-file boundary.
   - Add an exported canonical target-context function in `validate-phase-sequence.ts` that returns the existing target plus `workflowState` from the same parsed snapshot. Keep `resolveCanonicalPhaseTarget(request)` delegating to `.target` so existing consumers do not change.
   - In `spawn-gate.ts`, precompute `activeBlueprintContext` only when the handoff has no explicit blueprint/phase/scope target, resolution is `outside-blueprint`, and posture is `ready | phase_active | phase_review | blocked`.
   - Add `active-blueprint-context` to `SpawnAuthorizationTier` and `SpawnAuthorizationSource`. Place its classifier branch after unresolved and duplicate checks, before grant/allowlist tiers, then reuse `admitContinuation` unchanged for the ledger record and structured notice. The existing admission helper already records the tier as provenance and emits `spawn-authorized`. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`; `.claude/hooks/infrastructure/hook-state-core.ts`; `.claude/hooks/infrastructure/hook-state-gates.ts`)
3. **Derive handoff identity without mutating caller input.**
   - Extend the effective blueprint drafting context with the canonical snapshot's active phase identity.
   - Resolve an immutable draft identity before constructing the handoff: validate an explicit phase by exact name, skill, and scope; otherwise derive phase/scope only when the snapshot phase and requested skill agree.
   - Always copy explicit `scope`; copy canonical scope when phase identity is derived. Feed the resolved phase to phase-input and invariant selection so all consumers use the same identity.
   - If state is absent/unreadable and identity was omitted, preserve today's phase-less output. If state is readable but its phase name/index conflicts, or explicit blueprint/phase/skill/scope conflicts with the resolved phase, throw one path-rich identity error.
   - Do not modify `resolveNamedPhase`, `resolveScopedPhase`, or `resolveSkillPhase`; their unresolved vocabulary remains the fail-closed runtime contract. (`.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/hooks/validation/validate-phase-sequence.ts`)
4. **Make checkpoint cadence data, not inference.**
   - Audit all 13 blueprint markdown sources through the existing blueprint parser. For each of the 11 production manifests, write the approved exact checkpoint-name set into a regression fixture; inspect `_template.md` and `fixture-extension-proof.md` for source consistency without counting them as production cadence.
   - Demote only subphase skill checkpoints. Retain top-level boundaries and every operator-action manual checkpoint. Never change `skill`, and update each blueprint's diagram/prose markers in the same patch.
   - Add a focused checkpoint-cadence test that reuses `listAvailableBlueprints`/`parseBlueprintPhases` rather than creating another parser. A dedicated test file is justified because no existing test owns the cross-blueprint exact-set contract; wire it into `hooks:selftest` and index it. (`.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/tests/test-blueprint-call-refs.ts`; `package.json`)
5. **Verify in narrowing order.** Run the new cadence test, `test-phase-actor.ts`, `test-handoff-resolver.ts`, and `test-spawn-gate-rule.ts`; then run `bun run hooks:typecheck` and `bun run hooks:verify`.

# Risks

- **Two-read race:** independently reading workflow posture in `spawn-gate.ts` can admit against a different state version than phase resolution. Carry both from one validator read.
- **Over-eager derivation:** stamping the active phase onto a skill that is not assigned to that phase converts an intentional `outside-blueprint` spawn into a false unresolved mismatch.
- **Scope drift:** fixing `draft_handoff.scope` but leaving phase-input or invariant filtering on raw `input.phase`/`input.scope` creates two identities inside one draft.
- **Manual actor regression:** `skill: manual` plus `checkpoint: true` currently infers user ownership; demoting such a checkpoint can silently turn the phase into a system phase. (`.claude/hooks/infrastructure/phase-actor.ts`)
- **Stale diagrams:** frontmatter and `[checkpoint]` prose can disagree unless both are reviewed in the same blueprint edit; `advertising-landing-page.md` currently carries both representations. (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`)
- **Dependency skew:** implementing before the atomicity issue lands risks conflicts in the exact admission and ledger surfaces this issue must reuse.

# Simpler Alternative

The smallest tempting patch is to classify every `outside-blueprint` result as continuation and only remove obvious subphase checkpoint flags. Reject it. `outside-blueprint` does not encode whether execution is live because target resolution does not consult `workflow_state`, so completed, failed, and operator-parked workspaces would also admit. (`.claude/hooks/validation/validate-phase-sequence.ts`; `.claude/workflow/orchestrator/state-and-modes.md`)

The recommended design is still narrow: one added snapshot field, one target-context carrier, one classifier boolean/tier, one drafting identity helper, blueprint flag/prose edits, and focused tests. It adds no new admission path and no resolver tolerance.

# Checklist

- [ ] Confirm `spawn-admission-atomicity` is merged; rebase and run the existing spawn-gate test.
- [ ] Add and boundary-parse `WorkspaceWorkflowState`; cover every accepted posture plus unknown/missing values.
- [ ] Return target and workflow posture from one canonical state read; preserve the existing target-only API.
- [ ] Add `active-blueprint-context` to tier/source unions and classify only contextless `outside-blueprint` handoffs in the approved active posture set.
- [ ] Prove inactive postures, Direct mode, explicit target context, malformed state, unresolved targets, checkpoints, and duplicate IDs do not enter the new tier.
- [ ] Prove continuation admission records `active-blueprint-context` provenance and emits the existing structured notice.
- [ ] Derive omitted phase/scope only for the active phase's matching skill; preserve phase-less outside-blueprint auxiliary skills.
- [ ] Copy explicit scope; reject explicit blueprint/phase/skill/scope contradictions with named values.
- [ ] Prove missing/unreadable snapshot degradation and extension-composed active-phase derivation.
- [ ] Audit all 13 blueprint sources; record exact checkpoint sets for the 11 production manifests.
- [ ] Demote only subphase skill checkpoints; preserve manual user actors and synchronize prose/diagrams.
- [ ] Add and register the exact-set cadence test using existing blueprint discovery/parsing primitives.
- [ ] Run focused tests, `bun run hooks:typecheck`, and `bun run hooks:verify`.

## Rebuttal Addendum

Claude correctly preserves the three-workstream architecture, the `B -> A -> C` landing order, reuse of `admitContinuation`, and the drafting degrade rule. I also agree that `TAMDOMA_STATE_PATH` must remain authoritative in spawn-gate fixtures. Four implementation details need correction before synthesis.

1. **Do not accept the proposed double state read.** Claude identifies the race but understates it as fail-closed. The first read can resolve `outside-blueprint` against blueprint A while the second read observes a live blueprint B; a posture-only boolean would then admit an authorization assembled from two different authority snapshots. The validator already creates one `CanonicalTargetOutcome` after `findStateFile()` and `parseWorkspaceStateSnapshot()` have read and parsed the canonical file, so the smallest coherent change is to expose target plus typed workflow posture from that outcome and retain `resolveCanonicalPhaseTarget` as the target-only compatibility wrapper. This preserves every matching branch while eliminating the cross-snapshot authority mix and automatically honors `TAMDOMA_STATE_PATH`. (`.claude/hooks/validation/validate-phase-sequence.ts`; `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`)

   The peer's claim that the resolver is locked byte-untouched overreads the planning non-goal. The locked contract is that `resolveNamedPhase`, `resolveScopedPhase`, `resolveSkillPhase`, and all unresolved outcomes keep their matching semantics; changing the return carrier around those functions does not add resolver tolerance. The existing reference index itself describes this module as the canonical resolver over one workspace-state snapshot. (`.claude/hooks/validation/validate-phase-sequence.ts`; `.claude/docs/reference-index.md`)

2. **Keep the admission predicate exactly contextless and give it causal precedence.** `outside-blueprint` proves that phase/scope matching fell through to skill matching, but it does not prove that the handoff omitted `blueprint`; a matching explicit blueprint is accepted before skill resolution. The approved tier is for a handoff with no explicit blueprint, phase, or scope, so `resolveRuntimeAuthorization` must include that structural fact when deriving the boolean. Treating an explicitly blueprint-bound handoff as "equivalently contextless" silently broadens the synthesized policy. (`.claude/hooks/validation/validate-phase-sequence.ts`; `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`)

   Place `active-blueprint-context` after unresolved and duplicate-ID rejection but before delta, session-grant, and utility tiers. A qualifying spawn should be recorded under the new tier that actually authorized it; placing the branch immediately before `default` would retain incidental grant/allowlist attribution and fail the accepted provenance contract. Checkpoint and resolved continuation branches remain above it, while `admitContinuation` can remain unchanged because it already writes the selected tier as `source`. (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`; `.claude/hooks/infrastructure/hook-state-core.ts`)

3. **Derive from the active phase, not from uniqueness across the whole blueprint.** Claude's omitted-identity algorithm searches all effective phases and derives only when a skill is globally unique. That reproduces what `resolveSkillPhase` already does and does not repair the important duplicate-skill case even though the canonical snapshot carries `phase` and `currentPhaseIndex`. Extend the drafting context with that active identity; derive phase/scope only when the active phase's declared skill matches the requested skill. If it does not match, leave omitted identity omitted so the runtime resolver and phase-sequence rule retain authority. (`.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/hooks/validation/validate-phase-sequence.ts`)

   For the same reason, reject Claude's optional early throw on an omitted ambiguous skill. The approved plan requires drafting failures for explicit contradictions and otherwise preserves today's fail-closed runtime judgment when identity cannot be derived. Explicit phase/scope should be copied and validated; omitted ambiguity without an active-phase match should still emit as today, not introduce a new producer hard stop. All phase-input and invariant lookups must consume the one resolved draft identity rather than continue reading raw `input.phase`/`input.scope`. (`.claude/hooks/infrastructure/handoff-resolver.ts`)

4. **Use the schema's closed workflow-state vocabulary.** `workflowState: string | null` is weaker than the boundary contract. Define a `WorkspaceWorkflowState` union for the nine schema values and parse missing or unrecognized values to `null`; the active set remains `ready | phase_active | phase_review | blocked`. This keeps illegal postures out of internal classifier inputs instead of relying on repeated string comparisons. (`.claude/schemas/state-workspace.schema.yaml`; `.claude/workflow/state-machine.json`; `.claude/hooks/infrastructure/phase-actor.ts`)

The verification plan should therefore add four discriminating cases beyond Claude's list: prove one canonical state read supplies both target and posture; prove an explicit blueprint excludes the new contextless tier; prove an active duplicate-skill phase derives its exact phase/scope while a nonmatching active phase does not; and prove qualifying active-context spawns retain `active-blueprint-context` provenance even when a grant or utility allowlist also matches. The checkpoint census, actor-preservation audit, exact-set manifest test, focused hook tests, typecheck, and full verification remain agreed. (`.claude/hooks/tests/test-spawn-gate-rule.ts`; `.claude/hooks/tests/test-handoff-resolver.ts`; `.claude/hooks/infrastructure/phase-actor.ts`)

Execution remains blocked until `spawn-admission-atomicity` lands; its current lifecycle phase is `C-fix`, so implementation must not begin against the pre-fix admission ledger.

## Addendum Log

- 2026-07-22: Scaffolded at issue import.
- 2026-07-22: Added Codex independent implementation position from the approved planning synthesis and current live hook surfaces.
- 2026-07-22: Added Codex implementation rebuttal; accepted the shared workstream shape and corrected snapshot atomicity, tier scope/precedence, active-phase derivation, and workflow-state typing.
