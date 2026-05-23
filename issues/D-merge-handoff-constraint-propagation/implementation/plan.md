# Implementation Brief: Handoff Constraint Propagation

## Inherited Intent Snapshot

**Requested change.** Land the framework-owned runtime surface for operator-declared, forward-binding invariants that the synthesized planning brief locks: a typed `operator_invariant_refs: string[]` field on `handoff-v1`, workspace-scoped on-disk declarations at `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`, resolver-side auto-population gated on active-workspace presence, hook-side drop validation, one new `verify/invariant-adherence` subroutine with a closed initial `verify_recipe.kind` set, deprecation of the legacy `constraints?: unknown` passthrough, and the advisory-then-blocking Phase Contracts row on the global blueprint template.

**Execution outcome sought.** An operator who writes `INV-N.md` under the active workspace's `orchestrator/invariants/` directory sees every subsequent active-workspace handoff carry the invariant via `operator_invariant_refs[]`, the hook block any active-workspace handoff that silently drops an active applicable ref, and `verify/invariant-adherence` mechanically enumerate active invariants and dispatch by `verify_recipe.kind` (`artifact-matrix`, `artifact-presence`) with PASS/FAIL plus citations. No-workspace runs (direct mode and no-workspace mini-blueprint walks) remain byte-for-byte behaviorally identical apart from unrelated generated metadata.

**Why this implementation matters now.** The consumer-project failure already demonstrated that orchestrator discipline alone is insufficient: an early invariant was improvised into a `downstream_constraints[]` array, a thin sampling verifier missed a late violation, and only a bespoke check caught it. Every link in the failure chain was the absence of a framework primitive. Handoffs are the framework's machine-enforced contract (`.claude/workflow/orchestrator/handoff-schema.md`), and the framework intent (`framework-overview.md`, `_principles/*`) is that illegal states should be unrepresentable. This implementation closes the intent-vs-schema gap.

**Constraints and exclusions.** Additive only. Must not break existing handoffs. Must not subsume `/.spec/learnings/corrections.md` (corrections are cross-run reactive learning; invariants are run-scoped proactive contracts). Must not introduce a new `mode`. Must not introduce any new mini-blueprint directory or schema field (`.claude/workflow/orchestrator/mini-blueprint-plan.md`). A blueprint that declares zero invariants must behave identically before and after this change. The legacy `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` fields stay in the type with a `@deprecated` annotation for one release; full removal is tracked by the follow-up seed `issues/P-draft-remove-legacy-handoff-constraints.md`. No root-scoped `/.spec/orchestrator/invariants/` directory is introduced — direct mode and no-workspace mini-blueprints declare no invariants.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The host codebase already exposes every primitive the new artifact class needs: typed handoff fields (`fidelity_sources` precedent), typed hook-enforced arrays (`verified_inputs[]` precedent), the shared infrastructure library pattern (`skill-registry.ts`, `subroutine-registry.ts`, `phase-actor.ts`, `paths.ts`, `path-security.ts`, `shared-promotion.ts`), the workspace-mutable runtime root (`/.spec/workspaces/<workspace>/orchestrator/`), and the leaf-executor verifier shape (`test-verify/subroutines/verify/`). Reuse all of them. Net new code is small in volume but high in placement discipline.

**Execution trigger.** Implementation synthesis is complete; both consultant files contain substantive independent positions plus substantive rebuttal addendums; this brief is the execution-grade contract that `tamdoma-implement-issue` will walk.

## Implementation Scope

The implementation lands a single coherent runtime surface across eight workstreams (A through H). Every workstream targets named live files. The eight workstreams together are the full deliverable; partial completion is not acceptable.

In-scope:

- A new shared helper at `.claude/hooks/infrastructure/operator-invariants.ts` that owns the on-disk contract for `INV-N.md` declarations and is imported by the resolver, the validator, and the verifier subroutine.
- New TypeScript shape `OperatorInvariantDeclaration` in `.claude/hooks/types/contracts.ts`.
- New JSON Schema at `.claude/schemas/operator-invariant.schema.yaml`, actively consumed by the helper's parse step (not documentation-shaped).
- New field `operator_invariant_refs?: string[]` on `HandoffObject` in `.claude/hooks/types/contracts.ts`.
- Resolver auto-population in `.claude/hooks/infrastructure/handoff-resolver.ts`, gated on `input.workspace !== undefined`.
- Validator drop check and workspace-boundary check in `.claude/hooks/validation/validate-handoff-schema.ts`.
- New leaf-executor subroutine at `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`.
- Documentation updates across `.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/startup.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`, and `.claude/docs/reference-index.md`.
- Phase Contracts coverage row written to the currently-empty `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150`, then promoted to blocking in the same pass.
- Hook and verifier regression tests plus fixtures.
- Deprecation-only treatment of `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown`.

## Non-Goals

- No new `mode`. The propagation gate is workspace presence, not `mode`.
- No root-scoped `/.spec/orchestrator/invariants/` directory in any mode.
- No mini-blueprint-specific schema field, directory, or state-machine change.
- No mechanical removal of the legacy `constraints?: unknown` field in this pass; deprecation-only.
- No addition of `'operator_invariant_refs'` to `OVERLAY_KEYS` in `.claude/hooks/infrastructure/handoff-resolver.ts:57-67`. The field is framework-owned, resolver-populated from the active declaration set; it is not user-overlay-authored. `validateUserOverlayShape` may correctly throw `Unknown overlay top-level key: operator_invariant_refs` on a hand-authored overlay.
- No supersession-release scanning inside the loader. The loader reads disk and parses declarations only. The supersession-release decision lives in the validator/helper boundary that sees both the active declaration set and the candidate handoff's `operator_invariant_refs[]`.
- No threading of invariant semantics into the six existing `verify/*-coverage` subroutines. They stay narrow and untouched.
- No expansion of the closed `verify_recipe.kind` set in this pass; `artifact-matrix` and `artifact-presence` only.
- No consumer-project remediation; the separate `issues/P-draft-remove-legacy-handoff-constraints.md` seed starts the consult lifecycle for migration of any orchestrator that improvised through the legacy `constraints` passthrough.

## Deliverables

1. New helper file `.claude/hooks/infrastructure/operator-invariants.ts` exporting `loadActiveInvariants`, `applicableTo`, `activeApplicableRefs`, `releasedBySupersession`, and a parse-time schema validator.
2. New type `OperatorInvariantDeclaration` plus updated `HandoffObject` and `UserOverlay` shapes in `.claude/hooks/types/contracts.ts`. Legacy `constraints?: unknown` annotated `@deprecated`.
3. New schema file `.claude/schemas/operator-invariant.schema.yaml`, consumed by the helper's parse step.
4. Resolver edit at `.claude/hooks/infrastructure/handoff-resolver.ts` with a `loadInvariants?` injector on `ResolverInput`.
5. Validator edit at `.claude/hooks/validation/validate-handoff-schema.ts` with `validateOperatorInvariantPropagation`.
6. New subroutine `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` plus catalog row in `.claude/skills/test-verify/SKILL.md`.
7. Schema worked-example block in `.claude/workflow/orchestrator/handoff-schema.md` paralleling the existing `fidelity_sources` example pattern, with declaration → propagation → verification → deliberate drop.
8. Hook test file `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` plus fixtures under `.claude/hooks/tests/fixtures/operator-invariants/`.
9. Verifier fixture set under `.claude/skills/test-verify/kit/fixtures/invariant-adherence/` plus a small fixture runner at `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts`.
10. Documentation updates across all surfaces listed in Workstream G.
11. Phase Contracts advisory row written to `.claude/workspaces/global/blueprints/_template.md:146-150`, then promoted to blocking with `failure_code: PCC-INV-001` (or next available `PCC-INV-NNN`).
12. Follow-up seed `issues/P-draft-remove-legacy-handoff-constraints.md` opened for full removal of the legacy `constraints?: unknown` field.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

The helper at `.claude/hooks/infrastructure/operator-invariants.ts` is the single source of on-disk declaration semantics; the resolver, validator, and verifier all import from it rather than re-implementing parsing or applicability. The schema YAML is actively consumed by the helper's parse step. The supersession-release decision lives at the validator/helper boundary where both the active set and the candidate refs are visible.

## Risks

**Resolver state pollution.** `handoff-resolver.ts:493-502` returns a `ResolverReport` with a typed `draft_handoff` field; the auto-populated `operator_invariant_refs[]` must appear in `draft_handoff`, not in a sibling field. Threading the workspace lookup through the existing `draft()` body without breaking the resolver's pure-function contract (no I/O beyond what `fileExists` already abstracts) is the trickiest single edit. Mitigation: extend `ResolverInput` with an optional `loadInvariants?: (workspace: string) => OperatorInvariantDeclaration[]` injector that defaults to the disk-reading implementation, exactly the pattern `fileExists` already follows at line 54.

**Validator I/O dependency.** `validate-handoff-schema.ts` today performs limited file-existence checks via `fs.existsSync`; reading an entire directory of declaration files on every validation call is a behavior shift. Mitigation: cache the active declaration set per hook invocation in a hook-state-local memo (the host already maintains `.hook-state.json` per `.claude/workflow/orchestrator/state-and-modes.md`). Do not introduce a process-wide singleton.

**Delta and revision handoffs.** A `delta`-flagged handoff with `apply_to: 'work.items'` is a partial re-run; the validator must still apply the active-set check, because rescoping items does not rescind an invariant. The existing `deltaExcludedKeys` helper at `handoff-resolver.ts:281-287` covers input keys, not invariants. Implementation must ensure delta handoffs are not silently exempted.

**Process risk: stale phase brief.** Without this synthesis pass rewriting the brief, `tamdoma-implement-issue` would have seen "Pending planning synthesis" placeholder text while the real contract lived only in `planning/plan.md`. This synthesis closes that risk by writing the execution-grade contract here.

**Schema YAML drift.** A schema file that is not actively consumed by runtime parsing becomes documentation-shaped duplication. Mitigation: the helper's parse step validates declarations against `.claude/schemas/operator-invariant.schema.yaml`; a regression test at `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` fails when the schema and the parser drift.

**Supersession release scope creep.** Encoding supersession entirely inside `loadActiveInvariants` would force the loader to scan arbitrary "later handoffs" to infer release; that is the wrong layer. Mitigation: the loader reads disk only; `releasedBySupersession(activeRefs, candidateRefs, declarations)` in the helper is invoked by the validator with the candidate handoff's `operator_invariant_refs[]` in scope, so the release decision sees both the active set and the candidate refs.

**Worked example placement.** The host has two precedents for "worked example": inline schema examples (multiple `fidelity_sources` examples already in `handoff-schema.md`) and test fixtures (`.claude/hooks/tests/fixtures/`). Use both. The schema doc shows the contract to a reader; the fixture exercises the hook against a known-good and known-bad pair.

**Mini-blueprint non-goals.** `.claude/workflow/orchestrator/mini-blueprint-plan.md:143-149` explicitly forbids new mini-blueprint directories or schema fields. The implementation must inherit invariant propagation through the existing `handoff-v1` field; no new mini-blueprint plumbing of any kind. The active-workspace gate is exactly the right shape — mini-blueprints under an active workspace get the field automatically because the resolver path is identical.

**Legacy `constraints` overlap.** `.claude/hooks/types/contracts.ts:59,138` and `handoff-resolver.ts:226,330` all touch `constraints`. The deprecation must be `@deprecated`-only this pass; mechanical removal in the same change risks breaking consumer-project orchestrators that improvised through it. The follow-up seed `issues/P-draft-remove-legacy-handoff-constraints.md` handles full removal through the normal consult lifecycle.

**Failure code allocation.** The Phase Contracts row's `failure_code` (e.g., `PCC-INV-001`) must not collide with existing codes. Audit `.claude/workflow/scripts/contracts-verify.ts` and the existing `_template.md` blocking row (`PCC-TPL-001` at line 140) for the current code namespace before assigning.

## Ordered Execution Structure

Execute the eight steps below in order. The order matters because later steps depend on the types and helpers introduced earlier; reversing the order forces two visits to the same files.

### Step 1 — Foundations: shared helper plus type plus schema

Land one new infrastructure file `.claude/hooks/infrastructure/operator-invariants.ts` that owns the entire on-disk contract for `INV-N.md` declarations:

- `loadActiveInvariants(workspace: string, fileExists?, readFile?)` — returns the parsed `OperatorInvariantDeclaration[]` under `/.spec/workspaces/<workspace>/orchestrator/invariants/`. Treats a missing directory as an empty list. Hard-throws on YAML parse failure (`INV_DECLARATION_NOT_FOUND` when a referenced path resolves but the file is absent is the validator's concern; the loader's concern is well-formed declarations only). Validates each declaration against `.claude/schemas/operator-invariant.schema.yaml` at parse time and hard-fails on `INV_UNSUPPORTED_RECIPE_KIND` for any `verify_recipe.kind` outside the closed initial set.
- `applicableTo(inv, ctx: {phase, skill, scope})` — returns boolean against `applies_to.phases | skills | scopes` with empty filters meaning "no additional narrowing", and against `applies_to.from_phase` defaulting to `declared_at.phase`.
- `activeApplicableRefs(workspace, ctx)` — the union the resolver and validator both call to get the active applicable ref id set.
- `releasedBySupersession(activeRefs, candidateRefs, declarations)` — given the active set, the candidate handoff's `operator_invariant_refs[]`, and the loaded declarations, returns the predecessor refs that the candidate validly releases. Validator-invoked, not loader-invoked.

Mirror the helper-library shape `paths.ts` and `skill-registry.ts` use today and accept the same injectable `fileExists` pattern `handoff-resolver.ts:54` already expects. Co-land the TypeScript shape `OperatorInvariantDeclaration` in `.claude/hooks/types/contracts.ts` (closed `status: 'active' | 'superseded'`, `superseded_by` required when `status === 'superseded'`, `verify_recipe.kind: 'artifact-matrix' | 'artifact-presence'`) and the matching JSON Schema at `.claude/schemas/operator-invariant.schema.yaml` parallel to the existing `state-root.schema.yaml` and `state-workspace.schema.yaml` pair.

Use the named path helpers in `.claude/hooks/infrastructure/paths.ts`: `activeWorkspace()` (line 221) as the explicit active-workspace gate evaluator, `workspaceSpecRelative()` (line 274), `repoRelativePath()` (line 342), `resolveInRepo()` (line 121), `specPath()` (line 152). Do not invent a parallel resolver.

### Step 2 — Schema documentation plus advisory Phase Contracts row

Update `.claude/workflow/orchestrator/handoff-schema.md` with the new `operator_invariant_refs: string[]` field in the Contextual Fields table, a closed enumeration of the initial `verify_recipe.kind` set, the supersession lifecycle, the active-set comparison contract, the active-workspace gate (resolver auto-populates only when a workspace is active), and an explicit `@deprecated` note next to the existing `constraints` field directing readers to `operator_invariant_refs[]`.

In the same step, write the advisory Phase Contracts row to the currently-empty `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150` with the literal text the planning brief locks: `produced_by: delegated-phase`, `consumed_by: hard-pinned-phase`, `reason_blocking_not_owned: owner created by issue I-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`. The row uses values inside the template's existing allowed lists (`enforced_by: handoff-schema` and `blocks_at_kind: hook`, both already listed at `_template.md:142,144`). Confirm `bun .claude/workflow/scripts/contracts-verify.ts` passes against the advisory row before proceeding.

### Step 3 — HandoffObject surface change plus legacy deprecation

Add `operator_invariant_refs?: string[]` to `HandoffObject` in `.claude/hooks/types/contracts.ts`. **Do not** add `operator_invariant_refs` to `UserOverlay`. **Do not** add `'operator_invariant_refs'` to `OVERLAY_KEYS` in `.claude/hooks/infrastructure/handoff-resolver.ts:57-67`. The field is framework-owned and resolver-populated; user overlays cannot author it. `validateUserOverlayShape` may correctly throw `Unknown overlay top-level key: operator_invariant_refs` on a hand-authored overlay.

Annotate the existing `constraints?: unknown` on both `HandoffObject` and `UserOverlay` with `@deprecated` JSDoc comments pointing at `operator_invariant_refs[]`. Do not remove `constraints` from `OVERLAY_KEYS` or from `applyPassThroughFields`; the deprecation leaves the legacy passthrough working for one release.

### Step 4 — Resolver auto-population

Extend `handoff-resolver.ts` `draft()` (lines 308-503): immediately after `applyPassThroughFields(draftHandoff, overlay)` returns, when `activeWorkspace()` returns a workspace id, call `activeApplicableRefs(workspace, {phase: input.phase, skill: input.skillName, scope: input.scope})` and assign the result to `draftHandoff.operator_invariant_refs`. When no workspace is active, the function is a no-op. The resolver does not throw on a missing invariants directory; `loadActiveInvariants` returns an empty list and the field is simply omitted from the draft, preserving the additive-only contract for blueprints declaring zero invariants.

Extend `ResolverInput` with an optional `loadInvariants?: (workspace: string) => OperatorInvariantDeclaration[]` injector that defaults to the disk-reading implementation, exactly the pattern `fileExists` already follows at line 54. The injector keeps unit tests deterministic without touching the real filesystem.

Confirm via the resolver's existing CLI entrypoint (`handoff-resolver.ts:583-595`) that a workspace with zero declarations produces a draft without `operator_invariant_refs[]`.

### Step 5 — Validator drop check plus workspace-boundary check

Add `validateOperatorInvariantPropagation(h: HandoffObject, errors: string[])` to `.claude/hooks/validation/validate-handoff-schema.ts`, invoked once near the end of `validateHandoffSchema` after `validateVerifiedInputs`. The function:

1. Reads the active workspace via `activeWorkspace()` (`.claude/hooks/infrastructure/paths.ts:221`). When no workspace is active, the function is a no-op.
2. Resolves the active applicable ref set via `activeApplicableRefs(workspace, {phase: h.phase, skill: h.skill, scope: h.scope})`.
3. For each ref in `h.operator_invariant_refs ?? []`, performs the structural workspace-boundary check: resolves the ref path and confirms it sits inside `/.spec/workspaces/<workspace>/orchestrator/invariants/`. A ref pointing outside the active workspace (e.g., a hand-crafted handoff carrying a ref into workspace B while workspace A is active) pushes a blocking error with code `INV_DECLARATION_OUT_OF_WORKSPACE`. A ref resolving to a non-existent file pushes `INV_DECLARATION_NOT_FOUND`.
4. For each ref in the active applicable set, if it is not present in `h.operator_invariant_refs ?? []` AND not validly released by `releasedBySupersession(activeApplicableRefs, candidateRefs, declarations)`, pushes a blocking error with code `INV_MISSING_ACTIVE_REF` citing each missing `INV-N` id and its declaration path.
5. The supersession-release rule is encoded in `releasedBySupersession`, invoked here with full visibility of both the active set and the candidate handoff's refs: a superseded predecessor ref is released only when the candidate handoff carries the successor ref AND the successor declaration exists at the canonical path. Malformed supersession (missing successor id, predecessor still active in candidate without successor present, etc.) pushes `INV_INVALID_SUPERSESSION`.
6. Applies the propagation check to delta handoffs unchanged; does not silently exempt by `delta.enabled`.

The five distinct runtime error codes that downstream tests and operators key off:

- `INV_MISSING_ACTIVE_REF` — active-workspace handoff dropped an active applicable ref
- `INV_DECLARATION_OUT_OF_WORKSPACE` — a ref resolves outside the active workspace's `invariants/` directory
- `INV_DECLARATION_NOT_FOUND` — a ref points at a non-existent declaration file
- `INV_UNSUPPORTED_RECIPE_KIND` — declaration uses a `verify_recipe.kind` outside the closed initial set (raised by the loader's parse-time validation)
- `INV_INVALID_SUPERSESSION` — supersession lifecycle is malformed

Cache the active declaration set per hook invocation. Do not introduce a process-wide singleton.

### Step 6 — Verifier subroutine

Add `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` following the existing minimal shape of `.claude/skills/test-verify/subroutines/verify/component-coverage.md`. The Read section lists `phase_handoff_path` plus the loaded invariant declarations. The Cross-reference body dispatches by `verify_recipe.kind`:

- `artifact-matrix` — every declared target must produce a deliverable in the phase handoff's `outputs`.
- `artifact-presence` — a specific path must exist.
- Default case — hard-fails with `HALT: INV_UNSUPPORTED_RECIPE_KIND: <value>`.

PASS/FAIL thresholds per `.claude/skills/_principles/principles-test.md` ("Specificity Over Vagueness", "Reproduce Before Report"). Honor the leaf-executor rule (`.claude/workflow/skill-shape-contract.md`): read no sibling subroutines, spawn no Tasks.

Register the row in `.claude/skills/test-verify/SKILL.md`'s `## Subroutines` catalog (`SKILL.md:91-101`) with non-empty `purpose`, `use when`, and `key inputs` columns.

### Step 7 — Documentation, startup, reference-index

Update in the same edit pass:

- `.claude/docs/concepts.md` — add the "Operator invariant" entry with `INV-N` identifier and explicit relationship to `COR-N` corrections.
- `.claude/docs/llm-context.md` — add the same entry.
- `.claude/docs/framework-overview.md` — add a "How operator invariants relate to handoffs, corrections, and phase deferrals" section.
- `.claude/workflow/orchestrator/handoff-schema.md` — already updated in Step 2; this step verifies the inline worked-example block (see Step 8) lands here.
- `.claude/workflow/orchestrator/startup.md` — add one read step to Blueprint Startup at lines 24-33 (between current step 3 workspace runtime state and step 4 corrections) that enumerates the active workspace invariant set via `loadActiveInvariants`. Add a parallel step to the Session Resume Protocol at lines 144-153.
- `.claude/workflow/orchestrator/verification.md` — add `verify/invariant-adherence` to the Recommended subroutines list at lines 31-35.
- `.claude/workflow/orchestrator/handoff-drafting.md` — document that the resolver auto-populates `operator_invariant_refs[]` from the active declaration set when a workspace is active.
- `.claude/workflow/orchestrator/input-resolution.md` — document the operator-facing semantics: `INV-N.md` declaration files under the active workspace bind every subsequent active-workspace handoff via the resolver without operator overlay authorship.
- `.claude/docs/reference-index.md` — register the new helper file (Hooks section), the new subroutine (Skills section), the new schema (Schemas section), and the new declaration path.

### Step 8 — Phase Contracts promotion, worked examples, hook tests

Once Steps 1-7 are committed, promote the advisory row in `_template.md` to blocking using the exact literals: `enforced_by: handoff-schema`, `blocks_at_kind: hook`, `blocks_at_target: validate-handoff-schema`, `failure_code: PCC-INV-001` (or the next available `PCC-INV-NNN` slot — audit `.claude/workflow/scripts/contracts-verify.ts` and `_template.md:140` (`PCC-TPL-001`) for current allocations first), `evidence: .claude/hooks/validation/validate-handoff-schema.ts`.

Add the inline worked-example block to `.claude/workflow/orchestrator/handoff-schema.md` paralleling the existing `fidelity_sources` example pattern, showing declaration → propagation → verification → deliberate drop with the hook block. Add a parallel block for the active-workspace mini-blueprint walk demonstrating identical propagation under the mini-blueprint walk per `.claude/workflow/orchestrator/mini-blueprint-plan.md`. Add a third block for a no-workspace direct-mode run demonstrating zero change in behavior.

Land regression tests at `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` paralleling the existing `.claude/hooks/tests/test-contracts-verify.ts` pattern. Fixtures under `.claude/hooks/tests/fixtures/operator-invariants/` cover:

- (a) zero-invariant workspace unchanged behavior.
- (b) declaration-then-propagation pass.
- (c) deliberate drop blocked — asserts `INV_MISSING_ACTIVE_REF`.
- (d) supersession lifecycle — predecessor released only when candidate handoff references successor AND successor declaration exists.
- (e) `applies_to.from_phase` honored against pre-declaration artifacts.
- (f) workspace-A invariant invisible to workspace-B run.
- (g) no-workspace handoff unchanged.
- (h) hand-crafted handoff carrying out-of-workspace ref blocked — asserts `INV_DECLARATION_OUT_OF_WORKSPACE`.
- (i) ref pointing at non-existent declaration blocked — asserts `INV_DECLARATION_NOT_FOUND`.
- (j) declaration with unsupported `verify_recipe.kind` blocked at parse — asserts `INV_UNSUPPORTED_RECIPE_KIND`.
- (k) malformed supersession blocked — asserts `INV_INVALID_SUPERSESSION`.
- (l) delta handoff not silently exempted from the propagation check.

Add verifier fixtures under `.claude/skills/test-verify/kit/fixtures/invariant-adherence/` for `artifact-presence`, `artifact-matrix`, unsupported recipe kind, missing declaration path, superseded declaration, direct/no-workspace unchanged behavior, and active-workspace mini-blueprint behavior. Add a small fixture runner at `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` so the new subroutine has executable proof.

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-handoff-constraint-propagation
- Summary: No current implementation findings. Runtime invariant propagation, validator caching, reference-index coverage, and targeted verification are green; `framework:verify` still stops only on the known unrelated `dev-build-astro` library-injection snapshot drift.

### Fix Checklist

- [x] No required fixes; implementation is merge-ready.

## Regression Checklist

- [x] Workstream A — Foundations: helper file, type, schema, parse-time validation.
- [x] Workstream B — Schema doc plus advisory Phase Contracts row written; `bun .claude/workflow/scripts/contracts-verify.ts` passes.
- [x] Workstream C — `HandoffObject.operator_invariant_refs?: string[]` added; **no** change to `UserOverlay`; **no** addition to `OVERLAY_KEYS`; `@deprecated` annotations on legacy `constraints`.
- [x] Workstream D — Resolver auto-population with `loadInvariants?` injector; CLI entrypoint confirms zero-invariant workspace produces unchanged drafts.
- [x] Workstream E — Validator drop check, workspace-boundary check, supersession-release check via `releasedBySupersession`; per-hook-invocation declaration cache verified under the active Review Addendum.
- [x] Workstream F — Subroutine file plus catalog row in `SKILL.md`.
- [x] Workstream G — Documentation updates across all surfaces.
- [x] Workstream H — Inline worked examples, hook tests, verifier fixtures, Phase Contracts promotion, follow-up `P-draft` seed opened for full `constraints` removal.
- [x] All five error codes (`INV_MISSING_ACTIVE_REF`, `INV_DECLARATION_OUT_OF_WORKSPACE`, `INV_DECLARATION_NOT_FOUND`, `INV_UNSUPPORTED_RECIPE_KIND`, `INV_INVALID_SUPERSESSION`) emitted by the implementation and asserted by fixtures.
- [x] Targeted verification lane green: `bun .claude/hooks/tests/test-handoff-resolver.ts`, `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `bun .claude/hooks/tests/test-contracts-verify.ts`, `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts`.
- [ ] Broader gate green before handoff to checking: `bun run hooks:typecheck`, `bun run contracts:verify`, `bun run skills:scan`, `bun run framework:verify`. The first three are green; `framework:verify` is blocked by unrelated pre-existing `dev-build-astro` library injection snapshot drift in `test-library-injection.ts`.
- [x] Meta-skill upkeep gate honored: global blueprint template and `test-verify` subroutine catalog updated; `contracts:verify` and `skills:scan` pass.
- [x] No-workspace runs behave byte-for-byte identically to pre-change apart from unrelated generated metadata.
- [x] Active-workspace mini-blueprint walks inherit propagation through `handoff-v1` with no mini-blueprint-specific change.

## Rollout Notes

The change is additive. Blueprints that declare zero invariants are not affected. Operators who currently improvise through `HandoffObject.constraints?: unknown` see no behavior change in this pass; they receive a `@deprecated` signal and one release to migrate before the follow-up `P-draft` seed advances through consult and implementation to remove the field.

The Phase Contracts row promotion to blocking is the last edit in this pass and is guarded by `bun .claude/workflow/scripts/contracts-verify.ts` passing first on the advisory row, then on the blocking row.

The follow-up seed for full `constraints?: unknown` removal must be opened in this implementation pass (Workstream H deliverable 12) so the deprecation has a tracked cleanup path without bypassing the consult lifecycle.

## Done Means

- All eight workstreams complete and named files updated.
- All five error codes emitted by the implementation and asserted by fixtures.
- Targeted verification lane green; broader gate status recorded, with `framework:verify` blocked only by the pre-existing `dev-build-astro` library injection snapshot drift.
- Phase Contracts row promoted to blocking and `contracts:verify` passes.
- Documentation updated across the surfaces listed in Workstream G.
- Follow-up `P-draft` seed opened for full `constraints?: unknown` removal.
- Issue root at `C-ready-handoff-constraint-propagation` in both main checkout and active worktree, ready for independent review.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md` — host catalog at `## Subroutines` lines 91-101 receives the new `verify/invariant-adherence` row
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` — minimal template the new subroutine mirrors
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Documentation

- `.claude/docs/concepts.md` — vocabulary surface; new "Operator invariant" entry
- `.claude/docs/llm-context.md` — agent-facing quick reference; new entry
- `.claude/docs/framework-overview.md` — new section on how operator invariants relate to handoffs, corrections, and phase deferrals
- `.claude/docs/architecture.md` — declares `/.spec/workspaces/<name>/orchestrator/` ownership; the new `invariants/` subdirectory sits under this owned tree
- `.claude/docs/reference-index.md` — registers the new helper, subroutine, schema, and declaration path
- `.claude/docs/validation.md` — names the hook boundary the new validator step participates in

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` — new `operator_invariant_refs: string[]` field; closed `verify_recipe.kind` set; supersession lifecycle; active-set comparison; active-workspace gate; `@deprecated` note on `constraints`
- `.claude/workflow/orchestrator/handoff-drafting.md` — resolver auto-population semantics
- `.claude/workflow/orchestrator/input-resolution.md` — operator-facing declaration-by-disk semantics
- `.claude/workflow/orchestrator/startup.md` — Blueprint Startup and Session Resume Protocol enumerate active workspace invariants alongside corrections
- `.claude/workflow/orchestrator/verification.md` — `verify/invariant-adherence` added to Recommended subroutines
- `.claude/workflow/orchestrator/state-and-modes.md` — confirms `/.spec/workspaces/<name>/orchestrator/` as the workspace-mutable-runtime root
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — confirms mini-blueprints use `handoff-v1` directly; active-workspace gate covers active-workspace mini-blueprint walks
- `.claude/workflow/orchestrator/invoke-contract.md` — confirms resolver-side draft authority
- `.claude/workflow/skill-shape-contract.md` — leaf-executor rule for the new subroutine
- `.claude/workflow/scripts/contracts-verify.ts` — gates the advisory-then-blocking Phase Contracts row promotion

### Principles

- `.claude/skills/_principles/principles-test.md` — "Specificity Over Vagueness" and "Reproduce Before Report" set the bar for `verify/invariant-adherence`

### Root Artifacts

- `.claude/hooks/types/contracts.ts` — new `OperatorInvariantDeclaration` shape; `HandoffObject.operator_invariant_refs?: string[]`; `@deprecated` annotations on `HandoffObject.constraints?: unknown` (line 59) and `UserOverlay.constraints?: unknown` (line 138)
- `.claude/hooks/infrastructure/operator-invariants.ts` — new helper (Step 1)
- `.claude/hooks/infrastructure/handoff-resolver.ts` — resolver auto-population in `draft()` (lines 308-503); `loadInvariants?` injector on `ResolverInput`
- `.claude/hooks/infrastructure/paths.ts` — explicit `activeWorkspace()` (line 221), `workspaceSpecRelative()` (line 274), `repoRelativePath()` (line 342), `resolveInRepo()` (line 121), `specPath()` (line 152) usage
- `.claude/hooks/validation/validate-handoff-schema.ts` — new `validateOperatorInvariantPropagation`
- `.claude/schemas/operator-invariant.schema.yaml` — new schema, consumed by the helper's parse step
- `.claude/workspaces/global/blueprints/_template.md` — advisory row at `### Advisory` table (lines 146-150), then promoted to blocking
- `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` — new regression tests
- `.claude/hooks/tests/fixtures/operator-invariants/` — fixture index plus README rationale for operator invariant handoff-schema cases
- `.claude/skills/test-verify/kit/fixtures/invariant-adherence/` — verifier fixtures
- `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` — verifier fixture runner

## Doc/Code Tensions

- The planning brief originally asserted that `.claude/workspaces/global/blueprints/_template.md` carries an advisory Phase Contracts row for downstream handoff-consuming phases; the live `### Advisory` table at lines 146-150 is empty. **Implementation decision:** Workstream B writes the row at start-of-execution, then Workstream H promotes it to blocking. The brief no longer assumes the row already exists.
- `.claude/hooks/types/contracts.ts:59,138` carry `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` as untyped passthroughs that the documented `handoff-v1` schema does not bless with forward-binding semantics. **Implementation decision:** mark deprecated in `handoff-schema.md`, `@deprecated`-annotate in the type file in the same pass, open `issues/P-draft-remove-legacy-handoff-constraints.md` as the follow-up seed for full removal. Leaves no untyped sibling next to the typed `operator_invariant_refs[]` once it lands.
- `.claude/hooks/infrastructure/handoff-resolver.ts:57-67` lists `OVERLAY_KEYS`; both consultant positions agreed that `'operator_invariant_refs'` must **not** be added there. The field is framework-owned and resolver-populated; `validateUserOverlayShape` correctly throws `Unknown overlay top-level key: operator_invariant_refs` on a hand-authored overlay. No tension; documented here to lock the decision against drift.
- The active-workspace gate is named explicitly via `.claude/hooks/infrastructure/paths.ts` `activeWorkspace()` (line 221). The implementation uses this function as the single source of truth for "is a workspace active" rather than checking `mode` or constructing a parallel resolver.
- The planning brief originally described `declared_at` as `{blueprint, phase, handoff_id}`, while the synthesized implementation shape is `{phase, skill?, scope?}` in `.claude/hooks/types/contracts.ts` and `.claude/schemas/operator-invariant.schema.yaml`. **Implementation decision:** keep only the runtime fields used by applicability and defaulting; `phase` is required for `applies_to.from_phase` fallback, while optional `skill` and `scope` match the resolver context. `blueprint` and `handoff_id` remain out of the declaration shape because this pass does not validate per-blueprint provenance or bind to a single handoff id.

## Addendum Log

- Placeholder implementation brief created on 2026-05-20 during seed import.
- 2026-05-23: Codex independent implementation position written.
- 2026-05-23: Claude independent implementation position written.
- 2026-05-23: Codex implementation rebuttal addendum written against Claude's independent position.
- 2026-05-23: Claude implementation rebuttal addendum written against Codex's independent position.
- 2026-05-23: Implementation synthesis written. Plan rewritten from "Pending planning synthesis" placeholder text into the eight-workstream execution-grade contract. Issue root renamed `I-draft-handoff-constraint-propagation` to `I-synth-handoff-constraint-propagation` in both main checkout and active worktree. Synthesis adopted: (1) the shared `operator-invariants.ts` helper both consultants agreed on; (2) `operator_invariant_refs` framework-owned, NOT added to `OVERLAY_KEYS` (concession from Claude's original Step 3 / Workstream C; affirmed by Codex's rebuttal); (3) explicit workspace-boundary structural check with `INV_DECLARATION_OUT_OF_WORKSPACE` error code; (4) five pinned distinct error code tokens (`INV_MISSING_ACTIVE_REF`, `INV_DECLARATION_OUT_OF_WORKSPACE`, `INV_DECLARATION_NOT_FOUND`, `INV_UNSUPPORTED_RECIPE_KIND`, `INV_INVALID_SUPERSESSION`); (5) supersession-release decision moved out of `loadActiveInvariants` to a new `releasedBySupersession` helper invoked by the validator with full visibility of candidate refs (resolved Codex's rebuttal concern that the loader cannot see the candidate handoff); (6) schema YAML actively consumed by the helper's parse step rather than documentation-shaped (resolved Codex's rebuttal concern); (7) verifier fixture set under `.claude/skills/test-verify/kit/fixtures/invariant-adherence/` plus a small fixture runner so the new subroutine has executable proof (resolved Codex's rebuttal concern); (8) targeted-then-broader verification command list adopted verbatim from Codex; (9) two additional doc surfaces (`handoff-drafting.md`, `input-resolution.md`); (10) explicit named path helper `activeWorkspace()` as the active-workspace gate evaluator; (11) `loadInvariants?` injector and per-invocation cache folded in additively from Claude's residuals.
- 2026-05-23: Codex review addendum authored by Codex using Codex (GPT-5). Issue state set to `C-fix-handoff-constraint-propagation` after findings on structural workspace-boundary checking and supersession propagation semantics.
- 2026-05-23: Claude review pass (re-check). Verified Codex P1 against live `operator-invariants.ts:120-137` plus `paths.ts:342-357` (textual prefix only, no `..` canonicalization) — confirmed open. Verified Codex P2 against live `activeApplicableRefs` at `operator-invariants.ts:193-201` (no status filter) — confirmed open. Added four supplementary process/scaffolding findings (P4: follow-up issue lifecycle bypass; P5: Phase Contracts advisory bridge collapsed; P5: hook fixture placement inconsistent with sibling verifier fixtures; P5: `declared_at` shape narrowed from `{blueprint, phase, handoff_id}` to `{phase, skill?, scope?}` without `## Doc/Code Tensions` capture). Refreshed `## Review Addendum` Fix Checklist; no items unchecked because the prior pass's items are still pending. Issue root remains `C-fix-handoff-constraint-propagation` in both main checkout and active worktree.
- 2026-05-23: Claude review pass (second re-check). Re-verified against live working tree: `git log` shows no new commits since the prior pass; uncommitted file set unchanged; `operator-invariants.ts` lines 120-137 and 193-201 still carry the P1 and P2 regressions verbatim; `issues/I-draft-remove-legacy-handoff-constraints/` still untracked with only `implementation/plan.md` inside. All six existing Fix Checklist items remain pending; no items added or removed. Issue root remains `C-fix-handoff-constraint-propagation` in both main checkout and active worktree.
- 2026-05-23: Codex implementation repair pass acknowledged the Phase Contracts advisory bridge finding. The row was already promoted to blocking in the live template, so this pass records that the advisory bridge was collapsed because the runtime owner landed in the same implementation pass; verification is captured against the blocking row rather than by retroactive commit history.
- 2026-05-23: Codex QA reviewer pass using Codex (GPT-5). Re-checked the active Review Addendum repair checklist only. Confirmed P1 structural path traversal rejection in `resolveInvariantRef()` and validator fixture coverage; confirmed P2 resolver auto-population omits the superseded predecessor when the successor exists while validator successor-only behavior remains covered; confirmed P4 seed lifecycle repair via `issues/P-draft-remove-legacy-handoff-constraints.md`; confirmed P5 fixture rationale, Doc/Code Tensions capture, and Phase Contracts log capture. Locally reran `bun .claude/hooks/tests/test-handoff-resolver.ts` (22 passed), `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` (15 passed), `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` (7 passed), and `bun .claude/hooks/tests/test-contracts-verify.ts` (26 passed). Broader verification remains as previously recorded: `framework:verify` stops only on the pre-existing `dev-build-astro` library injection snapshot drift.
- 2026-05-23: Codex repair implementation completed. Active Review Addendum checklist is fully checked, targeted invariant verification is green, and issue root is ready to return from `C-fix-handoff-constraint-propagation` to `C-ready-handoff-constraint-propagation` for independent review.
- 2026-05-23: Codex cleanup pass aligned the durable implementation plan language with Claude's P4 lifecycle finding: current-state references now name the follow-up `issues/P-draft-remove-legacy-handoff-constraints.md` seed instead of implying a direct `I-` issue bypass.
- 2026-05-23: QA reviewer pass found the follow-up seed existed in the active worktree but not in the main checkout mirror. Added `issues/P-draft-remove-legacy-handoff-constraints.md` to the main checkout as shared issue workflow state; no remaining Claude findings.
- 2026-05-23: QA reviewer bookkeeping cleanup aligned `## Done Means` with the recorded broad-gate status and corrected the hook fixture anchor wording to the current fixture-index-plus-README shape.
- 2026-05-23: Codex review pass using Codex (GPT-5). Checked by agent: Codex; addendum authored by: Codex. Found one remaining implementation-contract gap: Step 5 requires per-hook-invocation caching of active invariant declarations, but live `.claude/hooks/validation/validate-handoff-schema.ts` calls `loadActiveInvariants(workspace)` directly during validation. Targeted invariant lanes passed; `hooks:typecheck`, `contracts:verify`, and `skills:scan` passed; `framework:verify` still stops only on the pre-existing `dev-build-astro` library injection snapshot drift. Issue state returned to `C-fix-handoff-constraint-propagation` in both main checkout and active worktree.
- 2026-05-23: Claude review pass (post-fix re-check) authored by Claude Opus 4.7 (1M context) ran in parallel and initially advanced the issue to `D-merge-handoff-constraint-propagation` after re-verifying the six prior Fix Checklist items against live code. The parallel Codex pass correctly caught the Step 5 validator-cache contract gap that Claude's pass missed — `.claude/hooks/validation/validate-handoff-schema.ts:720-732` calls `loadActiveInvariants(workspace)` directly inside `validateOperatorInvariantPropagation` with no invocation-scoped memo, which the plan's Step 5 closing line and the Validator I/O risk mitigation both explicitly require. Reconciled the resulting main-checkout drift by unstaging the premature `C-ready → D-merge` rename via `git reset HEAD -- issues/C-ready-handoff-constraint-propagation issues/D-merge-handoff-constraint-propagation` and restaging the externally-imposed `C-fix-handoff-constraint-propagation/` content via `git add -A`. Both checkouts now agree on `C-fix-handoff-constraint-propagation/` at exactly one prefixed root. Codex's P3 cache Fix Checklist item stands; Claude adds no new findings.
- 2026-05-23: Mandatory QA reviewer pass using Codex (GPT-5). Findings: none. Verified the cache repair against the active Review Addendum: `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` creates one validation context per rule run; `.claude/hooks/validation/validate-handoff-schema.ts` passes that context to `validateOperatorInvariantPropagation`; active declarations are memoized by workspace without a process-wide singleton; `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` covers repeated validation in one hook invocation. Reran `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts` (16 passed), `bun .claude/hooks/tests/test-handoff-resolver.ts` (22 passed), `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` (7 passed), `bun .claude/hooks/tests/test-contracts-verify.ts` (26 passed), `bun run hooks:typecheck`, `bun run contracts:verify`, and `bun run skills:scan`. `bun run framework:verify` still stops only on the known unrelated `dev-build-astro` legacy injection byte-equivalence failure in `test-library-injection.ts`.
- 2026-05-23: Codex final implementation state transition completed. The canonical issue root was renamed from `C-fix-handoff-constraint-propagation` to `C-ready-handoff-constraint-propagation` in both the active worktree and main checkout after QA found no remaining issues.
- 2026-05-23: Codex review pass using Codex (GPT-5). Checked by agent: Codex; addendum authored by: Codex. Found one remaining Tamdoma check finding: `.claude/docs/reference-index.md` registers the new core helper, schema, subroutine, hook fixture directory, and runtime declaration directory, but does not yet register all new framework files named by the implementation plan (`test-validate-handoff-schema-invariants.ts`, `kit/fixtures/invariant-adherence/`, and `verify-invariant-adherence-fixtures.ts`). Targeted invariant lanes, `hooks:typecheck`, `contracts:verify`, and `skills:scan` pass. Active worktree had drifted to `D-merge-handoff-constraint-propagation` while the main checkout remained at `C-ready-handoff-constraint-propagation`; both are returned to `C-fix-handoff-constraint-propagation`.
- 2026-05-23: Claude review pass authored by Claude Opus 4.7 (1M context). Verified the Step 5 cache repair end-to-end against live code: `HandoffValidationContext` declared at `.claude/hooks/validation/validate-handoff-schema.ts:39-41`; factory `createHandoffValidationContext()` at lines 43-47; `loadCachedInvariantDeclarations` at lines 730-738 memoizes per workspace inside the context; `validateOperatorInvariantPropagation` at line 740 reads through the cached loader; main validator threads the context at line 1036; hook rule at `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts:26` creates one context per rule run and passes it to both `validateHandoffSchema` invocations (lines 66, 81); regression test at `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts:252-262` exercises the cache by deleting the on-disk declaration between two validations under one context. P1 canonicalization still live at `.claude/hooks/infrastructure/operator-invariants.ts:125-147` (`path.resolve` + `isResolvedInsideDir`). Reran `bun .claude/hooks/tests/test-validate-handoff-schema-invariants.ts`: 16/16 passed, including the explicit cache-reuse case and the P1 traversal-block case. No new findings; issue advanced from `C-ready-handoff-constraint-propagation` to `D-merge-handoff-constraint-propagation` in both main checkout and active worktree via `git mv`.
- 2026-05-23: Codex reconciliation using Codex (GPT-5). Checked by agent: Codex; addendum authored by: Codex. The active Review Addendum remains authoritative: the reference-index coverage finding is open, so the issue state is `C-fix-handoff-constraint-propagation` in both main checkout and active worktree despite the parallel Claude `D-merge` note above.
- 2026-05-23: Claude review pass (correction of parallel-session miss) authored by Claude Opus 4.7 (1M context). The earlier Claude pass at line 331 above advanced the issue to `D-merge` after verifying the P3 cache repair, but it did not run the Tamdoma `## Anchor Capture Format` check against `.claude/docs/reference-index.md`. The parallel Codex pass at line 330 correctly caught that the implementation introduced three new framework files — `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/skills/test-verify/kit/fixtures/invariant-adherence/`, and `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` — that are not registered in `reference-index.md`. Verified the gap against live `.claude/docs/reference-index.md`: only the new `subroutines/verify/invariant-adherence.md` row at line 66 is present; the three named additions are missing. The Tamdoma check-issue `## Anchor Capture Format` rule explicitly flags "Missing or stale rows in `.claude/docs/reference-index.md` for framework files added, renamed, or removed by the implementation" as a finding that routes the issue back to `C-fix`. Codex's P4 Fix Checklist stands; Claude adds no further findings. Reconciled main-checkout drift back from `D-merge` to `C-fix` via `git reset HEAD -- issues/C-ready-... issues/D-merge-...` + filesystem rename `D-merge → C-fix` + `git add -A`. Both checkouts now agree on `C-fix-handoff-constraint-propagation/` at exactly one prefixed root.
- 2026-05-23: Codex implementation repair pass using Codex (GPT-5). Fixed the shared Codex/Claude P4 reference-index finding by registering `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/skills/test-verify/kit/fixtures/invariant-adherence/`, and `.claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts` in `.claude/docs/reference-index.md`. Reran targeted invariant verification plus `hooks:typecheck`, `contracts:verify`, and `skills:scan`. QA reviewer found bookkeeping lag in the main checkout mirror, active index, and issue root prefix; this pass copied the updated plan to main, staged the current plan blob, and returned both main checkout and active worktree to `C-ready-handoff-constraint-propagation`.
- 2026-05-23: Codex clean review pass using Codex (GPT-5). Checked by agent: Codex; addendum authored by: Codex. Re-reviewed the implementation against the plan, Tamdoma anchor-capture rules, reference-index coverage, and live invariant surfaces. Found no current implementation findings. Reran targeted invariant lanes, `hooks:typecheck`, `contracts:verify`, `skills:scan`, and `framework:verify`; only `framework:verify` fails on the previously recorded unrelated `dev-build-astro` library-injection snapshot drift. Issue advanced to `D-merge-handoff-constraint-propagation`.
- 2026-05-23: Claude review pass authored by Claude Opus 4.7 (1M context). Ran concurrently with the Codex clean review above and independently reached the same conclusion: no current findings. Re-verified the Tamdoma `## Anchor Capture Format` checks against live `.claude/docs/reference-index.md`: line 66 carries `subroutines/verify/invariant-adherence.md`, line 67 carries `kit/fixtures/invariant-adherence/`, line 68 carries `scripts/verify-invariant-adherence-fixtures.ts`, line 206 carries the schema, line 225 carries the helper, line 234 carries `test-validate-handoff-schema-invariants.ts`, line 235 carries the hook fixture directory, and line 251 carries the runtime declaration directory. `## Framework Anchors` (plan.md lines 245-295) and `## Doc/Code Tensions` (plan.md lines 297-303) are substantive and current. Reran the targeted regression lane: `test-validate-handoff-schema-invariants` 16/16, `verify-invariant-adherence-fixtures` 7/7, `test-handoff-resolver` 22/22, `test-contracts-verify` 26/26. Reconciled main-checkout drift after the parallel Codex pass advanced the worktree: filesystem-level rename `C-ready -> D-merge` had landed in main checkout but the staging area still tracked `C-ready` as deleted-working-tree with `D-merge` untracked; `git add -A -- issues/C-ready-handoff-constraint-propagation issues/D-merge-handoff-constraint-propagation` restaged the rename cleanly. Both checkouts now agree on `D-merge-handoff-constraint-propagation/` at exactly one prefixed root.
