# Implementation Brief

Status: Synthesized — awaiting approval to become execution-ready.

## Inherited Intent Snapshot

Requested change: Demand a typed `PROCEED` only at operator-meaningful blueprint phase boundaries; admit other trusted spawns inside an authorized execution without confirmation.
Execution outcome sought: A full blueprint execution asks for `PROCEED` only at top-level phase boundaries and retained operator-action manual checkpoints, with the hook test suite proving the exact cadence per production manifest.
Why this implementation matters now: Planning is approved; the current cadence trains reflexive `PROCEED` and erodes the confirmations that matter.
Constraints and exclusions: Confirmation mechanism (typed PROCEED, intent gates, anti-replay) unchanged; `SPAWN_UTILITY_ALLOWLIST` unchanged; runtime resolver matching semantics unchanged (every `unresolved` reason keeps hard-gating); depends on `spawn-admission-atomicity` landing first.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Implementation synthesis approved (`I-ready`) and `spawn-admission-atomicity` merged.

## Implementation Scope

- `.claude/hooks/infrastructure/phase-actor.ts` — `WorkspaceWorkflowState` union; `workflowState` field on `WorkspaceStateSnapshot`; boundary parse in `parseWorkspaceStateSnapshot`.
- `.claude/hooks/validation/validate-phase-sequence.ts` — new exported target-context function returning the existing `CanonicalPhaseTargetResolution` plus the parsed workflow posture from the same snapshot read; `resolveCanonicalPhaseTarget` retained as target-only compatibility wrapper. Carrier change only; no matching-rule edits.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — liveness boolean derived in `resolveRuntimeAuthorization` from the target-context result; `active-blueprint-context` added to `SpawnAuthorizationTier`; classifier branch inserted last-before-`default`; admission rides `admitContinuation` unchanged.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `active-blueprint-context` added to `SpawnAuthorizationSource`.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — draft identity resolution keyed to the canonical snapshot's active phase; `draft_handoff.scope` carriage; contradiction throw; degrade on absent/unreadable state; resolved identity fed to phase-input and invariant selection.
- `.claude/workspaces/*/blueprints/*.md` — checkpoint demotions across the 11 production manifests; source-consistency audit of `_template.md` and `fixture-extension-proof.md`.
- Tests: `test-spawn-gate-rule.ts`, `test-handoff-resolver.ts`, `test-phase-actor.ts` extensions; new cadence test file registered in the `hooks:selftest` chain (`package.json`).

## Non-Goals

- No change to typed PROCEED semantics, intent gate issuance/consumption, anti-replay, or alias handling.
- No change to `SPAWN_UTILITY_ALLOWLIST` membership or behavior.
- No change to `resolveNamedPhase`/`resolveScopedPhase`/`resolveSkillPhase` matching semantics; all ten `unresolved` reasons keep hard-gating. The "resolver stays byte-untouched" phrasing in the planning synthesis is resolved to mean matching semantics (see Doc/Code Tensions); the carrier-only export is permitted.
- No rework of the spawn-admission atomicity fixes — owned by `spawn-admission-atomicity`.
- No new admission path parallel to `admitContinuation`.

## Deliverables

- Single-read execution context: target + typed workflow posture from one canonical state read.
- `active-blueprint-context` admission tier with ledger provenance and the existing `spawn-authorized` notice.
- Producer-side handoff identity repair with active-phase derivation, scope carriage, contradiction failure, and status-quo degrade.
- Sparse explicit checkpoint placement across the 11 production manifests with synchronized prose/diagram markers.
- Exact-checkpoint-set cadence test per production manifest, wired into `hooks:selftest`.

## Judge Synthesis

Both consultants converged post-rebuttal on the architecture, the tier name, `admitContinuation` reuse, the B → A → C landing order, the actor-preservation rule, the 11/13 census split, the strict-union posture type, active-phase-keyed derivation, and the dedicated cadence test. Three forks needed judgment:

- **State-read carrier (Codex, conceded by Claude):** liveness posture and phase target come from one canonical read. `resolvePhaseTargetFromState` already parses `parseWorkspaceStateSnapshot` on the resolution path and already returns an internal `CanonicalTargetOutcome`; the implementation surfaces target plus posture through a new export while `resolveCanonicalPhaseTarget` delegates to `.target` unchanged. This eliminates the two-read race and honors `TAMDOMA_STATE_PATH` by construction. Claude's fallback second-read design is rejected as duplicate I/O with a real (if fail-closed) coherence hole.
- **Classifier branch placement (Claude, held against Codex):** the branch goes last, immediately before the `default` return. Codex's earlier placement (before delta/grant/utility) would re-attribute ledger provenance for spawns that today classify `authorized-delta`, `session-grant`, or `utility-allowlist` — a behavioral change to existing admissions with no functional gain, against the planning constraint "classifier precedence unchanged." Under last-position, attribution always names the branch that actually authorized the spawn; the new tier fires only when no existing authority applies, which is exactly the population the operator's locked decision targets.
- **Tier condition (Claude, held against Codex):** the predicate is exactly `kind === 'outside-blueprint'` + active posture, with no structural "no explicit blueprint" precondition. `outside-blueprint` already implies no phase and no scope were requested (dispatch order in `resolvePhaseTargetFromState`), and a handoff naming the *matching* active blueprint with no phase/scope is a default-tier spawn today — the operator's locked decision ("default-tier spawns admit within an active authorized execution") covers it; carving it out would silently narrow the approved policy. A mismatched blueprint already hard-gates as `unresolved: blueprint-mismatch` before skill matching.

Resolved refinements carried into the plan: `WorkspaceWorkflowState` strict union (Codex); active-phase-keyed derivation with the skill-match guard so out-of-blueprint skills stay phase-less (Codex); resolved draft identity feeds `applyOperatorInvariantRefs` and phase-input selection, not just `draft_handoff` fields (Codex's two-identities risk, confirmed live); Claude's drafting-time ambiguity throw withdrawn — omitted identity without an active-phase match emits as today; drafting failure is reserved for explicit contradictions (planning mandate).

## Risks

- **Dependency skew:** `spawn-admission-atomicity` is currently at `C-fix`; starting before it lands risks conflicts in the exact admission/ledger surfaces this issue reuses. Execution is blocked until it merges.
- **Env-path trap:** any liveness read outside the target-context carrier (e.g. `readEffectivePhaseSnapshot`, which ignores `TAMDOMA_STATE_PATH`) would test against the wrong file; the carrier design removes the temptation, and posture fixtures only work through `TAMDOMA_STATE_PATH`.
- **Actor flips:** demoting a `skill: manual` checkpoint flips the inferred actor from `user` to `system`; per-phase before/after `resolvePhaseActor` records and keep-by-default for manual phases mitigate.
- **Two identities in one draft:** derivation that writes only `draft_handoff.phase`/`scope` while invariant and phase-input selection read raw `input.*` splits the draft's identity; the resolved identity must feed all consumers.
- **Stale diagrams:** frontmatter and prose `[checkpoint]` markers drift unless edited together (e.g. `advertising-landing-page.md` carries both).
- **Cadence-walk brittleness is intentional:** any future checkpoint edit fails the exact-set assertion and forces explicit review.

## Ordered Execution Structure

0. **Dependency gate.** Confirm `spawn-admission-atomicity` is merged; rebase; run the existing spawn-gate test to freeze baseline behavior.
1. **Workstream B — spawn admission and handoff identity.**
   - B1: Add `WorkspaceWorkflowState` union (nine schema values) and `workflowState: WorkspaceWorkflowState | null` to `WorkspaceStateSnapshot`; parse in `parseWorkspaceStateSnapshot`, unknown/missing → `null`.
   - B2: Add the exported target-context function in `validate-phase-sequence.ts` returning target + posture from the single snapshot read; keep `resolveCanonicalPhaseTarget` delegating to `.target`.
   - B3: In `resolveRuntimeAuthorization`, consume the target-context result; derive `blueprintExecutionActive` = `kind === 'outside-blueprint'` and posture in `ready | phase_active | phase_review | blocked`; any missing/`null` posture → `false` (fail-closed to `default`). Pass as a new `SpawnAuthorizationInput` field.
   - B4: Classifier branch last-before-`default`: `outside-blueprint` + active → `{ tier: 'active-blueprint-context', reason: 'live-blueprint-execution' }`. Add the literal to `SpawnAuthorizationTier` and `SpawnAuthorizationSource`; `admitContinuation` unchanged.
   - B5: Drafting identity repair in `handoff-resolver.ts`: extend the drafting context with the snapshot's active phase identity; validate explicit `phase` (exact name + skill + scope) and explicit `scope`, throwing one path-rich error naming blueprint/phase/skill/scope on contradiction; derive omitted `phase`+`scope` only when the active phase's declared skill matches the requested skill; always copy validated explicit `scope` into `draft_handoff.scope`; feed the resolved identity to phase-input and invariant selection; absent/unreadable state with omitted identity → emit as today.
2. **Workstream A — checkpoint audit and demotion.**
   - A1: Census via `listAvailableBlueprints` + `parseBlueprintPhases` across all 13 files; per-phase record of `name`, `checkpoint`, `skill`, and `resolvePhaseActor` before/after; keep/demote lists per production manifest (top-level boundaries + operator-action manual checkpoints kept; subphase confirmation gates demoted).
   - A2: Apply demotions as `checkpoint: true → false` only; never edit `skill:`; `skill: manual` phases keep-by-default unless individually justified; synchronize prose/diagram `[checkpoint]` markers in the same edit; preserve checkpoint-dependent prose contracts (e.g. `checkpoint-ambiguous` discriminators, Lens review checkpoint).
3. **Workstream C — verification and landing.**
   - C1: New cadence test file reusing `listAvailableBlueprints`/`parseBlueprintPhases`, asserting the exact checkpoint-name set per production manifest; registered in the `hooks:selftest` chain.
   - C2: Test extensions per the Regression Checklist below.
   - C3: `SpawnAuthorizationSource` consumer review (hook-state-core.ts, hook-state-gates.ts, hook-state.ts) for source-filtering a new literal could bypass.
   - C4: Narrowing verification order: cadence test → `test-phase-actor.ts` → `test-handoff-resolver.ts` → `test-spawn-gate-rule.ts` → `bun run hooks:typecheck` → `bun run hooks:verify`.

## Review Addendum

Pending.

## Regression Checklist

- [ ] Snapshot boundary: every accepted posture parses to its union member; unknown and missing values parse to `null`.
- [ ] Single-read proof: target and posture in one admission decision come from the same state read (fixture drives `TAMDOMA_STATE_PATH`).
- [ ] New-tier admission: one case per active posture (`ready`, `phase_active`, `phase_review`, `blocked`); ledger `source` records `active-blueprint-context`; `spawn-authorized` notice emitted.
- [ ] New-tier rejection: each inactive posture (`not_started`, `initializing`, `failed`, `completed`, `awaiting_operator_resume`), missing `workflow_state`, Direct mode, no state, malformed state.
- [ ] Precedence: checkpoint and unresolved outcomes dominate the new tier; duplicate handoff IDs still block; delta/grant/utility attributions unchanged (branch fires only when no earlier branch does); `direct`-kind still hard-gates `default`.
- [ ] Tier condition: a handoff naming the matching active blueprint with no phase/scope admits via the tier during live execution; a mismatched blueprint hard-gates `unresolved: blueprint-mismatch`.
- [ ] Drafting derivation: active phase + matching skill derives exact phase and scope (including the duplicate-skill case); non-matching active phase leaves identity omitted; skill absent from blueprint stays phase-less and reaches `outside-blueprint`.
- [ ] Drafting validation: explicit contradictions (blueprint/phase/skill/scope) throw with named values; explicit `scope` is copied to `draft_handoff.scope`; phase-input and invariant selection consume the resolved identity.
- [ ] Drafting degrade: absent/unreadable snapshot with omitted identity emits as today; extension-composed active-phase derivation covered.
- [ ] Cadence: exact checkpoint-name set asserted per production manifest; every demoted `skill: manual` phase individually justified with actor record.
- [ ] Preservation: typed PROCEED, intent gates, anti-replay, `SPAWN_UTILITY_ALLOWLIST` behaviorally untouched; all ten `unresolved` reasons still hard-gate.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean.

## Rollout Notes

Status: Blocked
Blocked by: `spawn-admission-atomicity` is at `C-fix`; this issue's admission/ledger changes must ride the repaired path.
Unblocks when: `spawn-admission-atomicity` reaches `D-merge` and is merged; then rebase and run the baseline spawn-gate test before starting Workstream B.

Workstream A's demotions change live operator-facing cadence the moment they land; land them together with the cadence walk (C1) in the same change, after Workstream B exists to absorb demoted spawns.

## Done Means

A blueprint execution from first phase to last asks the operator to type `PROCEED` only at its declared major boundaries, the new tier admits contextless spawns only during live executions, and `bun run hooks:verify` proves all of it.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - classifier order, `resolveRuntimeAuthorization` input derivation, `admitContinuation` provenance path.
- `.claude/hooks/validation/validate-phase-sequence.ts` - dispatch order proving `outside-blueprint` implies no phase/scope; internal `CanonicalTargetOutcome` carrier; single snapshot parse on the resolution path; `findStateFile` honoring `TAMDOMA_STATE_PATH`.
- `.claude/hooks/infrastructure/phase-actor.ts` - `WorkspaceStateSnapshot`/`parseWorkspaceStateSnapshot` extension seam; `resolvePhaseActor` actor inference; `readEffectivePhaseSnapshot` env divergence.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - `createDraftHandoff`, `applyOperatorInvariantRefs` raw-input consumption, `loadEffectiveBlueprintContext` undefined degrade.
- `.claude/hooks/infrastructure/hook-state-core.ts` - `SpawnAuthorizationSource` union.
- `.claude/schemas/state-workspace.schema.yaml` - closed nine-value `workflow_state` vocabulary.
- `.claude/hooks/tests/test-spawn-gate-rule.ts` - `TAMDOMA_STATE_PATH` fixture pattern the new coverage extends.
- `package.json` - `hooks:verify` / `hooks:verify:core` / `hooks:selftest` chain the cadence test registers with.

## Doc/Code Tensions

- The planning synthesis wrote "the runtime resolver stays byte-untouched" while its binding Non-Goals and preservation constraints say "matching semantics untouched." Resolved for matching semantics: the target-context export changes the return carrier only; `resolveNamedPhase`/`resolveScopedPhase`/`resolveSkillPhase` and all `unresolved` outcomes are untouched.
- `findStateFile` (validate-phase-sequence.ts) honors `TAMDOMA_STATE_PATH`; `readEffectivePhaseSnapshot` (phase-actor.ts) reads the spec path unconditionally. The liveness posture must ride the resolver's read; `readEffectivePhaseSnapshot` must not be used for it.
- Planning's "contextless" is resolved to the resolution-level fact (`kind: 'outside-blueprint'`), not a structural no-blueprint-field check: the planning findings themselves equate contextless spawns with the `outside-blueprint` resolution, and dispatch order guarantees no phase/scope was requested.
- `handoff-schema.md` requires `scope` on duplicate-skill blueprint handoffs while `createDraftHandoff` never writes `draft_handoff.scope` (carried from planning; B5 closes it).

## Addendum Log

- 2026-07-22: Scaffolded at issue import; awaiting planning synthesis.
- 2026-07-22: Implementation synthesis — merged both consultant positions and rebuttals; carrier fork resolved for Codex on the single-read evidence; branch-placement and tier-condition forks resolved for Claude on precedence-preservation and the operator's locked default-tier decision; execution blocked on `spawn-admission-atomicity` (`C-fix`).
