# Implementation Brief

Status: Reviewed — merge-ready, awaiting operator approval.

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

- **Dependency skew:** `spawn-admission-atomicity` was confirmed merged before implementation; the baseline spawn-gate suite passed before these edits.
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

- [x] Degraded QA confirmed the implementation follows the synthesized B → A → C order and does not add a parallel admission path.
- [x] Degraded QA reviewed the changed-file inventory for missed files, overscope, new duplication, naming drift, and unresolved source-filtering of `SpawnAuthorizationSource`; no issue-scoped defect remained.
- [x] Degraded QA reconciled the original 43 checkpoint demotions (10 advertising + 11 ecommerce + 11 local business + 11 national brand), the four restored deployment-prep gates, and the final 39 net demotions; every demotion belongs to a named-skill subphase and no `skill: manual` phase was demoted.
- [x] Degraded QA reproduced the exact cadence test, phase actor, handoff resolver, spawn gate, phase decomposition, typecheck, and full hook verification results.
- [x] The environment exposes no agent-spawn tool, so the mandatory reviewer pass was completed as degraded self-QA rather than by a separate reviewer agent.
- [x] Operator-promoted AQ-COMPLEXITY-01 repaired by extracting narrowly named classifier and resolver helpers; reproducible AST measurement now puts every affected function at complexity 7 or lower.
- [x] Degraded repair QA verified explicit earlier-phase Lens dispatch, named-phase inputs and invariant selection, all negative identity cases, refreshed grounding/index capture, focused suites, typecheck, and full verification with the documented temporary LF normalization.

### Review - Codex

- Last review date: 2026-07-23
- Checked by agent: Codex
- Checker LLM: OpenAI API assistant (model identifier unavailable)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no blocking findings. The legal earlier-phase Lens dispatch, contradiction handling, shared resolved identity, and refreshed grounding/index capture are verified against live code, plans, blueprints, and tests; no high or medium quality advisory remains.

#### Fix Checklist

None — no blocking findings. Verified in this pass: `resolveExplicitPhaseIdentity` accepts the blueprint-authored `mockups-refine` → explicit `lens-client-review` / `dev-lens-connector` dispatch while rejecting unknown phase, phase/skill mismatch, and phase/scope mismatch; omitted identity still derives only from the active phase; one `resolvedInput` drives handoff fields, effective-phase inputs, and invariant selection; both phase plans now describe the typed workflow-state carrier, scope carriage, and legal earlier-phase dispatch; and the relevant reference-index rows match the live surfaces. Independently re-run clean: cadence (2), phase actor (19), handoff resolver (42), spawn gate (40), phase decomposition (16), and `bun run hooks:typecheck`. Natural `bun run hooks:verify` reproduced only the unrelated Windows CRLF instruction-parity fixture failure; the full command passed after temporarily normalizing unchanged `parallel.md` to LF and restoring its exact CRLF bytes, with no resulting issue diff.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — the prior TypeScript AST inventory remains current: one pre-repair handoff-resolver test callback measures 54 physical lines versus the 50-line advisory threshold; the repair's changed functions measure 9, 14, and 34 lines and its changed test callbacks remain within threshold. The smallest optional remedy is extracting cohesive fixture setup from the 54-line callback.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because `jscpd` is not installed; `git diff --find-copies --summary` and the repair diff found no copied-file family or parallel identity-resolution path. The smallest optional analyzer is `jscpd`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript metrics tool that emits Halstead Volume for the Visual Studio rebased formula.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; the repair adds only one bounded effective-phase lookup and no I/O or unbounded iteration. The smallest optional remedy is to declare and measure a budget if this path becomes performance-sensitive.

No cyclomatic-complexity threshold is exceeded: reproducible McCabe/NIST decision-point counts are 1 for `phaseIdentityError`, 7 for `resolveExplicitPhaseIdentity`, and 8 for `resolveDraftIdentity`, against the threshold of 10. The repair adds at most one nested control-flow level, no signature wider than three parameters, no new export or dependency, and no reference-index drift.

### Review - Claude

- Last review date: 2026-07-23
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code CLI)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent contract review after the repair pass found no blocking findings: every plan deliverable (B1-B5, A1-A2, C1-C4) is verified against the live diff, all four Codex required fixes are confirmed repaired on the live surfaces, and the focused suites plus typecheck were independently re-run clean in this pass.

#### Fix Checklist

None — no blocking findings. Verified in this pass: strict nine-value `WorkspaceWorkflowState` boundary parse; single-read target-context carrier with `resolveCanonicalPhaseTarget` as a `.target` wrapper and matching dispatch untouched; classifier branch last-before-`default` with exactly `kind === 'outside-blueprint' && blueprintExecutionActive` and precedence preserved through the helper extraction; active-phase-keyed drafting derivation with `draft_handoff.scope` carriage, contradiction throw, and absent-state degrade feeding invariant and phase-input selection; `deployment-prep` retained as `checkpoint: true` in all four edited blueprints with frontmatter, body prose, cadence test expected sets, and the framework-overview National Brand diagram in agreement; no `SpawnAuthorizationSource` consumer filters on specific literals (`admitted.source` passes through generically). Independently re-run clean: cadence (2), phase-actor (19), handoff-resolver (40), spawn-gate (40), phase-decomposition (16), and `bun run hooks:typecheck`. Residual risk: full `bun run hooks:verify` was not re-run in this pass — the implementer's clean run required the documented temporary LF normalization of the unrelated CRLF `parallel.md` fixture; and the drafting contradiction throw is intentionally strict for producers that explicitly name a non-active phase while a live active phase exists, which the plan mandates and the handoff-resolver suite pins.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — one pre-existing handoff-resolver test callback remains at 54 physical lines versus the 50-line advisory threshold (ESLint `max-lines-per-function`); unchanged by the repair and not promoted; the smallest optional remedy remains extracting cohesive fixture setup.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`. Cyclomatic results are not substituted for this measure.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript metrics tool emitting Halstead Volume for the Visual Studio rebased formula.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; a qualitative hot-loop scan of the changed surfaces found only bounded nine-state set membership and per-blueprint phase scans, with no repeated parsing or hoistable pure computation in loops.

No complexity threshold is exceeded: independent manual decision-point counts (McCabe/NIST) reproduce `classifyPhaseAuthorization` 5, `classifyStandingAuthorization` 7, `classifySpawnAuthorization` 1, `resolveRequestedTarget` 5, and `resolvePhaseTargetFromState` 7, and measure the new `resolveDraftIdentity` at exactly 10, at but not above the advisory threshold. DRY, dead-code, and nesting checks over the diff found no new clone family, no unused new export (`WorkspaceWorkflowState`, `CanonicalPhaseTargetContext`, and `resolveCanonicalPhaseTargetContext` are all consumed), and no nesting deeper than the existing bands.

## Regression Checklist

- [x] Snapshot boundary: every accepted posture parses to its union member; unknown and missing values parse to `null`.
- [x] Single-read proof: target and posture in one admission decision come from the same state read (fixture drives `TAMDOMA_STATE_PATH`).
- [x] New-tier admission: one case per active posture (`ready`, `phase_active`, `phase_review`, `blocked`); ledger `source` records `active-blueprint-context`; `spawn-authorized` notice emitted.
- [x] New-tier rejection: each inactive posture (`not_started`, `initializing`, `failed`, `completed`, `awaiting_operator_resume`), missing `workflow_state`, Direct mode, no state, malformed state.
- [x] Precedence: checkpoint and unresolved outcomes dominate the new tier; duplicate handoff IDs still block; delta/grant/utility attributions unchanged (branch fires only when no earlier branch does); `direct`-kind still hard-gates `default`.
- [x] Tier condition: a handoff naming the matching active blueprint with no phase/scope admits via the tier during live execution; a mismatched blueprint hard-gates `unresolved: blueprint-mismatch`.
- [x] Drafting derivation: active phase + matching skill derives exact phase and scope (including the duplicate-skill case); non-matching active phase leaves identity omitted; skill absent from blueprint stays phase-less and reaches `outside-blueprint`.
- [x] Drafting validation: explicit contradictions (blueprint/phase/skill/scope) throw with named values; explicit `scope` is copied to `draft_handoff.scope`; phase-input and invariant selection consume the resolved identity.
- [x] Drafting degrade: absent/unreadable snapshot with omitted identity emits as today; extension-composed active-phase derivation covered.
- [x] Cadence: exact checkpoint-name set asserted per production manifest; no `skill: manual` phase was demoted.
- [x] Preservation: typed PROCEED, intent gates, anti-replay, `SPAWN_UTILITY_ALLOWLIST` behaviorally untouched; all ten `unresolved` reasons still hard-gate.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` clean for the issue diff; full verification required temporary LF normalization of an unrelated CRLF checkout fixture described below.

### Quality Self-Check

Assessed changed-file inventory (TypeScript band, Agent Markdown band, and package JSON as applicable): `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/infrastructure/phase-actor.ts`, `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts`, `.claude/hooks/tests/test-handoff-resolver.ts`, `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`, `.claude/hooks/tests/test-phase-actor.ts`, `.claude/hooks/tests/test-phase-decomposition-rules.ts`, `.claude/hooks/tests/test-spawn-gate-rule.ts`, `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `package.json`, this implementation plan, and the sibling planning plan. The current repair pass directly changes `handoff-resolver.ts`, `test-handoff-resolver.ts`, and the two phase plans.

- AQ-COMPLEXITY-01 — resolved — Complexity — the operator promoted this medium advisory to required work. The prior TypeScript-AST decision-point measurement remains below threshold for the classifier and target resolver; a manual repair-diff count using the sidecar's McCabe/NIST rules measures `phaseIdentityError` at 1, `resolveExplicitPhaseIdentity` at 7, and `resolveDraftIdentity` at 8 versus the advisory threshold of 10. The count includes each `if` and each short-circuit `&&`/`||`; the focused resolver and spawn suites preserve policy precedence.
- AQ-FUNCTION-SIZE-01 — low — Function size — physical-line measurement with `nl -ba` puts the changed resolver functions at 9, 14, and 34 lines and the three changed test callbacks at 19, 32, and 32 lines, all within the 50-line advisory threshold. One pre-existing handoff-resolver test callback remains at 54 lines; it was not promoted, and the smallest optional remedy remains extracting cohesive fixture setup.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`. Cyclomatic results are not substituted for this measure.
- AQ-NESTING-01 — pass — Nesting and signatures — the repair functions add at most one nested control-flow level and at most three declared parameters, within the depth-4 and parameter-3 thresholds; focused typecheck and resolver regressions validate the signatures.
- AQ-DRY-01 — pass — DRY and churn — `git diff --find-copies --summary` found no copied-file family, and degraded self-QA found no new clone family or parallel classifier/resolver path; duplicate-line density was not measured because `jscpd` is not installed, which is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript metrics tool that emits Halstead Volume for the Visual Studio rebased formula.
- AQ-DEAD-CODE-01 — pass — Dead code — `resolveExplicitPhaseIdentity` is consumed once by `resolveDraftIdentity`, which remains consumed by the public `draft` path; no file, export, representable state, or dependency was added.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the four production manifests remain unchanged by this repair, while both phase plans now agree with the live single-read carrier, scope carriage, and explicit earlier-phase Lens dispatch contract.
- AQ-ELEGANCE-01 — pass — Elegance — the repair reshapes the existing draft-identity seam, separates explicit named-phase validation from omitted active-phase derivation, and introduces no parallel policy path or new placement location.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; focused suites and full `hooks:verify` completed, and the helper extraction adds no I/O or unbounded iteration.

## Rollout Notes

Status: Reviewed — merge-ready, awaiting operator approval.

`spawn-admission-atomicity` was merged before implementation. Workstream A and its exact cadence test land with Workstream B so demoted subphase gates are absorbed by the new active-execution admission tier.

On this Windows checkout, the pre-existing `test-subagentstart-libraries.ts` multi-line assertion fails when Git materializes unrelated `.claude/workflow/orchestrator/parallel.md` with CRLF. Full `bun run hooks:verify` passed after temporarily normalizing only that unchanged file to LF; the original bytes were restored immediately afterward, and the unrelated file is absent from this issue's diff.

Workstream A's demotions change live operator-facing cadence the moment they land; land them together with the cadence walk (C1) in the same change, after Workstream B exists to absorb demoted spawns.

## Done Means

A blueprint execution from first phase to last asks the operator to type `PROCEED` only at its declared major boundaries, the new tier admits contextless spawns only during live executions, and `bun run hooks:verify` proves all of it.

## Grounding Anchors

- `.claude/docs/llm-context.md` - canonical execution-hierarchy and issue-lifecycle vocabulary used by this review.
- `.claude/docs/framework-overview.md` - documented National Brand phase and checkpoint flow checked against the live manifest.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - classifier order, `resolveRuntimeAuthorization` input derivation, `admitContinuation` provenance path.
- `.claude/hooks/validation/validate-phase-sequence.ts` - dispatch order proving `outside-blueprint` implies no phase/scope; internal `CanonicalTargetOutcome` carrier; single snapshot parse on the resolution path; `findStateFile` honoring `TAMDOMA_STATE_PATH`.
- `.claude/hooks/infrastructure/phase-actor.ts` - `WorkspaceStateSnapshot`/`parseWorkspaceStateSnapshot` extension seam; `resolvePhaseActor` actor inference; `readEffectivePhaseSnapshot` env divergence.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - `resolveDraftIdentity` active-phase derivation versus explicit effective-phase validation, resolved scope carriage, and shared resolved identity consumption.
- `.claude/hooks/infrastructure/hook-state-core.ts` - `SpawnAuthorizationSource` union.
- `.claude/schemas/state-workspace.schema.yaml` - closed nine-value `workflow_state` vocabulary.
- `.claude/workflow/orchestrator/interaction-checkpoints.md` - operator-interaction and post-phase checkpoint contract used to review checkpoint demotions.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` - deployment prep/operator-push/bring-up ownership contract.
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` - live checkpoint manifest and same-file pause/hard-gate prose.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` - live checkpoint manifest and same-file checkpoint/hard-gate prose.
- `.claude/workspaces/website/blueprints/local-business-website.md` - live checkpoint manifest and same-file checkpoint/hard-gate prose.
- `.claude/workspaces/website/blueprints/national-brand-website.md` - live checkpoint manifest and same-file checkpoint/hard-gate prose.
- `.claude/hooks/tests/test-spawn-gate-rule.ts` - `TAMDOMA_STATE_PATH` fixture pattern the new coverage extends.
- `.claude/hooks/tests/test-handoff-resolver.ts` - explicit earlier-phase Lens dispatch and explicit phase/skill/scope contradiction regressions.
- `.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts` - exact checkpoint sets and complete 13-source audit introduced by this implementation.
- `.claude/hooks/tests/test-phase-decomposition-rules.ts` - existing decomposition contract updated to stop requiring demoted subphase checkpoints.
- `.claude/docs/reference-index.md` - indexed-scope registration for the new cadence test.
- `package.json` - `hooks:verify` / `hooks:verify:core` / `hooks:selftest` chain the cadence test registers with.

## Doc/Code Tensions

- Resolved: `.claude/docs/framework-overview.md` now matches the live National Brand sparse cadence, including the retained deployment-prep operator gate and demoted intermediate skill subphases.
- Resolved: all four edited blueprint frontmatters retain `deployment-prep` as a checkpoint, their body/table/diagram/user-checkpoint prose names the operator push, and stale checkpoint/pause/approval wording was removed from the demoted phases.
- The planning synthesis wrote "the runtime resolver stays byte-untouched" while its binding Non-Goals and preservation constraints say "matching semantics untouched." Resolved for matching semantics: the target-context export changes the return carrier only; `resolveNamedPhase`/`resolveScopedPhase`/`resolveSkillPhase` and all `unresolved` outcomes are untouched.
- `findStateFile` (validate-phase-sequence.ts) honors `TAMDOMA_STATE_PATH`; `readEffectivePhaseSnapshot` (phase-actor.ts) reads the spec path unconditionally. The liveness posture must ride the resolver's read; `readEffectivePhaseSnapshot` must not be used for it.
- Planning's "contextless" is resolved to the resolution-level fact (`kind: 'outside-blueprint'`), not a structural no-blueprint-field check: the planning findings themselves equate contextless spawns with the `outside-blueprint` resolution, and dispatch order guarantees no phase/scope was requested.
- Resolved: `handoff-schema.md` requires `scope` on duplicate-skill blueprint handoffs, and `createDraftHandoff` now writes the validated or derived `draft_handoff.scope` supplied by `resolveDraftIdentity`.
- Resolved: all four edited blueprints explicitly permit `mockups-refine` to dispatch `dev-lens-connector` at the earlier `lens-client-review` phase. `resolveDraftIdentity` now validates explicit identity against that named effective phase while reserving active-phase matching for omitted-identity derivation; unknown phase, phase/skill mismatch, and phase/scope mismatch still fail.
- Reference-index spot-check: the rows for `handoff-resolver.ts`, `validate-phase-sequence.ts`, `phase-actor.ts`, and the four Lens-loop blueprints match the repaired live contracts; the existing `test-handoff-resolver.ts` remains outside the index's selective test rows, so no row change is required.
- `test-subagentstart-libraries.ts` compares a multi-line LF literal against `parallel.md` without normalizing checkout line endings; on Windows the unchanged CRLF file fails that unrelated assertion. Verification used temporary LF normalization without adding the file to this issue's diff.

## Addendum Log

- 2026-07-22: Scaffolded at issue import; awaiting planning synthesis.
- 2026-07-22: Implementation synthesis — merged both consultant positions and rebuttals; carrier fork resolved for Codex on the single-read evidence; branch-placement and tier-condition forks resolved for Claude on precedence-preservation and the operator's locked default-tier decision; execution blocked on `spawn-admission-atomicity` (`C-fix`).
- 2026-07-22: Implemented the single-read active-execution admission tier, producer-side handoff identity repair, 43 original named-skill checkpoint demotions, exact cadence regression, quality self-check, and degraded QA pass after the dependency merged.
- 2026-07-23: Review by Codex (OpenAI API assistant; model identifier unavailable) found 4 required fixes, recorded 5 advisory items, and left cognitive complexity and maintainability not measured.
- 2026-07-23: Implementer repair pass restored four deployment-prep gates (39 final net demotions), synchronized blueprint/docs prose, resolved operator-promoted AQ-COMPLEXITY-01, checked all Codex required fixes, and completed focused plus full degraded self-QA verification.
- 2026-07-23: Review by Claude (Claude Fable 5, Claude Code CLI) found no blocking findings, independently re-ran the focused suites and typecheck clean, recorded 4 advisory items (cognitive complexity and maintainability remain not measured; no timing budget declared), and composed merge-ready at `C-ready`, awaiting operator approval.
- 2026-07-23: Review by Codex (OpenAI API assistant; model identifier unavailable) found 2 required fixes, recorded 5 low advisory items, confirmed focused suites and typecheck clean, and reproduced the documented unrelated Windows CRLF full-verification failure; cognitive complexity, duplicate-line density, maintainability, and timing budget remain unmeasured.
- 2026-07-23: Implementer repair pass validated explicit identity against the named effective phase, added earlier-phase Lens plus identity-consumer regressions, refreshed both plans' grounding capture, checked all Codex repair items, and completed focused plus degraded full verification; no high or medium advisory remains.
- 2026-07-23: Re-check by Codex (OpenAI API assistant; model identifier unavailable) found no blocking findings, verified all prior repair items, recorded 5 low advisory items with no high or medium advisory, and composed merge-ready at `C-ready`; natural full verification retains only the unrelated Windows CRLF fixture failure and passes with temporary LF normalization.
