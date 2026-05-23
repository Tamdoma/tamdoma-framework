# Planning Brief: Handoff Constraint Propagation

## User Intent Snapshot

**Requested change.** Introduce a framework-owned surface for operator-declared, forward-binding invariants that bind every subsequent skill invocation in a blueprint run. Today the orchestrator can only improvise by stuffing a custom `downstream_constraints[]` array into `handoff-v1` payloads and manually copying it between handoffs.

**Outcome sought.** An operator can declare a hard project invariant once, at any blueprint phase. Every downstream handoff automatically carries that invariant, hook validation blocks any handoff that drops it, and `test-verify` subroutines can mechanically enumerate active invariants for the current phase and check adherence.

**Why this matters now.** The framework's stated intent (`framework-overview.md`, `_principles/*`) is that handoffs are machine-enforced contracts and illegal states should be unrepresentable. Operator invariants are exactly the cross-phase contract the handoff was built to carry, and yet the schema has no field for them. A consumer-project run already demonstrated that orchestrator discipline alone fails: a thin sampling verifier missed a late violation that a constraint-aware reader would have caught.

**Constraints and exclusions.** Additive only — must not break existing handoffs or require any change to blueprints that declare zero invariants. Must not subsume `/.spec/learnings/corrections.md`; corrections are cross-run reactive learning, invariants are run-scoped proactive contracts. Must not introduce a new `mode`; `mode` stays `blueprint` or `direct`. No remediation of any specific consumer project that already improvised a parallel convention — migration is a follow-up `I-` issue.

**Decision trigger.** Planning synthesis is complete and operator-approved on 2026-05-23. Issue advanced to `I-draft-handoff-constraint-propagation`; next durable step is the implementation consult round (independent positions, rebuttal round, implementation synthesis).

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Synthesis confirmed the live `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150` is empty, so the implementation pass must first write the advisory row to that table at the start of execution with `reason_blocking_not_owned: owner created by issue I-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`. On promotion (in the same implementation pass once the runtime owner lands), the implementer rewrites that row as blocking with `enforced_by: handoff-schema`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Scope

In-scope for the planning phase:

- Decide the storage shape: a typed field on `handoff-v1`, a sibling artifact under `/.spec/<surface>/<id>.md`, or both (declaration file plus handoff reference by id or path).
- Decide the canonical storage location and the relationship to `/.spec/learnings/corrections.md` and to `/.spec/workspaces/<name>/orchestrator/`.
- Decide the propagation-enforcement layer: hook-side at handoff-write, verifier-side at `test-verify` read, or both.
- Decide the verification-subroutine shape: one new `verify/invariant-coverage` subroutine, an extension to existing `verify/*-coverage` subroutines, or a discriminated combination.
- Decide the vocabulary noun (constraint, invariant, guard, contract, covenant) and the identifier scheme (parallel to `COR-N`).
- Identify the release/supersede semantics required so the framework does not block an operator who deliberately invalidates an invariant mid-run.
- Identify the applicability-bounding model so a verifier does not run irrelevant checks.

Out of scope for this planning phase:

- Code-level implementation details, hook source-file edits, schema-version migration mechanics.
- Specific consumer-project remediation.
- New execution modes.
- Generalizing the surface to non-operator-authored contracts (skill-emitted commitments, automated learning rules); this issue is bounded to operator-declared invariants.

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` owns the advisory Phase Contracts row for all downstream handoff-consuming phases; implementation writes the row to the currently-empty `### Advisory` table at start-of-execution with `owner created by issue I-draft-handoff-constraint-propagation` and `Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`

## Non-Goals

- Replacing `corrections.md` or merging it into the new surface.
- Building a generic policy engine or cross-project rule database.
- Changing the default verification posture for blueprints that declare zero invariants.
- Introducing a new top-level concept in `concepts.md` beyond what is needed to name the new artifact class.

## Deliverables

Each deliverable should land in the implementation phase; the planning phase decides the shape.

1. A schema update to `handoff-v1` documented in `.claude/workflow/orchestrator/handoff-schema.md` that adds a typed reference to active operator invariants on every handoff in a blueprint run.
2. A canonical storage location for invariant declarations, with a documented file shape (YAML frontmatter plus prose), parallel to but distinct from `/.spec/learnings/corrections.md`.
3. Hook-side propagation enforcement that blocks a downstream handoff from silently dropping an unrescinded invariant. The natural home is `.claude/hooks/validation/validate-handoff-schema.ts` or a sibling validator.
4. A constraint-aware reader contract that `test-verify` can call to enumerate active invariants for the current phase, plus at least one verification subroutine (or an extension to the existing ones) that consumes it.
5. Documentation updates in `.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, and `.claude/workflow/orchestrator/handoff-schema.md` that name the new artifact class and explain how it relates to `COR-N` corrections and phase deferrals.
6. A worked example demonstrating the full round-trip: declaration at phase N, propagation through phases N+1..M, verification at phase M, and a deliberate violation showing that hook enforcement catches it.

## Inputs Reviewed

- Seed report: `issues/P-draft-handoff-constraint-propagation.md` — translated into this planning brief.
- `.claude/docs/reference-index.md` — entry surface for framework grounding.
- `.claude/workflow/orchestrator/handoff-schema.md` — current `handoff-v1` field inventory, the `fidelity_sources` precedent of a typed handoff field that references authoritative artifacts on disk, and the `verified_inputs[]` precedent of a typed array hooks enforce.
- `.claude/workflow/orchestrator/startup.md` — declares `/.spec/learnings/corrections.md` as the startup read for retrospective corrections.
- `.claude/workflow/orchestrator/verification.md` — current two-layer verification model (deterministic deliverable verification plus explicit `test-verify` phases).
- `.claude/workflow/orchestrator/state-and-modes.md` — confirms `/.spec/workspaces/<name>/orchestrator/` as the canonical workspace-mutable-runtime root that already houses `handoffs/` and `state.md`.
- `.claude/docs/architecture.md` — confirms `/.spec/learnings/` ownership for "corrections and patch artifacts" and the workspace-mutable-runtime ownership of `/.spec/workspaces/<name>/orchestrator/`.
- `.claude/docs/concepts.md` — vocabulary surface; currently lists Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script and no operator-invariant surface.
- `.claude/docs/llm-context.md` — agent-facing quick reference; no operator-invariant vocabulary.
- `.claude/docs/framework-overview.md` — declares hand-off-to-next-department intent.
- `.claude/skills/test-verify/SKILL.md` and the six existing `subroutines/verify/*.md` — current verifier inventory (`component-coverage`, `content-extraction-coverage`, `content-writing-coverage`, `css-output-coverage`, `remediation-coverage`, `render-coverage`); none reads any operator-invariant surface.
- `.claude/skills/_principles/principles-test.md` — "Specificity Over Vagueness" and "Reproduce Before Report" set the deterministic bar that any new verifier must clear.
- `.claude/workflow/skill-shape-contract.md` — confirms `subroutines/<partition>/<name>.md` as the canonical subroutine shape and the leaf-executor rule.
- `.claude/hooks/validation/validate-handoff-schema.ts` — existing handoff-schema validator; the natural extension point for a propagation-drop check.

## Findings

### What the framework already gives us

- The handoff schema models a typed field that points to authoritative artifacts on disk and pairs it with a `force_load` library that carries the operating instructions. The `fidelity_sources` field is the closest existing precedent for a handoff field that propagates a contract by reference rather than by value.
- The schema models a typed array hooks enforce: `verified_inputs[]` is rejected by the hook layer when required keys are missing. The same pattern (typed array, hook-enforced) is available for invariant references.
- The workspace-mutable-runtime root at `/.spec/workspaces/<name>/orchestrator/` already houses per-run artifacts (`handoffs/`, `state.md`, `.hook-state.json`). It is the natural home for per-run, workspace-scoped invariant declarations.
- The verifier surface (`test-verify` plus partitioned `subroutines/verify/*.md`) is a known-good fit for a new artifact class; the existing six verifier subroutines all read one phase artifact plus prior-phase artifacts and emit PASS/FAIL with citations.

### Where the framework is short

- `handoff-v1` has no field that conveys cross-phase operator intent. `inputs` is for skill-call inputs; `verified_inputs` is for path-existence verification of those inputs; neither carries a forward-binding rule.
- `corrections.md` is documented as retrospective. No mirror surface exists for proactive, run-scoped invariants.
- `concepts.md` and `llm-context.md` have no entry for an operator-declared cross-phase invariant. The vocabulary is empty, so docs, hooks, and verifier subroutines cannot refer to the class consistently.
- The verification subroutines are all type-specific (component, content, render). None reads a free-form active-invariant list and applies adherence checks across whatever artifacts the invariant declares.
- The hook stack validates handoff shape but does not compare a new handoff against the prior handoff in the same blueprint run, so a dropped propagation field is invisible.

### How the consumer-project failure unfolded

A consumer project running a multi-phase blueprint declared an early invariant (the geo pages must be unique enough that Google does not classify them as doorway pages). The orchestrator improvised a `downstream_constraints[]` array inside `handoff-v1` payloads and manually copied it between handoffs. An upstream verification subroutine sampled too thinly because it had no constraint-aware reader telling it to demand a full-matrix check, the invariant was violated at a late phase, and only a bespoke late-phase check caught it. Every link in the failure chain was the absence of a framework primitive.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. The live `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150` is empty, so the implementation pass writes the advisory row first with `reason_blocking_not_owned: owner created by issue I-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`, then promotes it to blocking in the same pass once the runtime owner lands using `enforced_by: handoff-schema`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Judge Synthesis

Both consultants independently arrived at the same framework primitive: a typed handoff field referencing on-disk operator-invariant declarations, propagated by the resolver, enforced at the hook boundary, and consumed by one new `verify/invariant-adherence` subroutine. Claude's independent position narrowly scoped to the Phase Contracts coverage bridge; Codex's independent position addressed the full runtime question. Both rebuttals converged on the same direction: adopt Codex's substantive answers, layer Claude's five host-codebase refinements on top, and treat Phase Contracts coverage as one workstream inside the implementation plan rather than as a substitute for it.

The merged direction is locked at planning time on the following points.

- **Vocabulary.** "Operator invariant", id shape `INV-N`. Mirrors `COR-N` for corrections (`.claude/docs/architecture.md`) and fills the vocabulary gap in `.claude/docs/concepts.md` and `.claude/docs/llm-context.md`.
- **Storage shape.** Both surfaces — a typed handoff field plus an on-disk declaration. The handoff field carries references (paths), not inline payloads, matching the `fidelity_sources` precedent (`.claude/workflow/orchestrator/handoff-schema.md`).
- **Canonical storage location.** `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`. **No root-scoped fallback in any mode.** The gate is workspace-active, not mode. Active-workspace runs get the surface regardless of whether they are `mode: blueprint` or a workspace-active mini-blueprint walk (`.claude/workflow/orchestrator/mini-blueprint-plan.md`); no-workspace runs (direct mode and no-workspace mini-blueprints alike) declare no invariants. Direct mode is single-phase so propagation is a no-op there; no-workspace mini-blueprints are transient by design and the runbook forbids new mini-blueprint directories or schema fields. Introducing `/.spec/orchestrator/invariants/` would create an orphan path with no lifecycle anchor.
- **Handoff field name and shape.** `operator_invariant_refs: string[]`, carrying repo-relative paths to the declaration artifacts.
- **Propagation enforcement.** Two layers, gated on **active-workspace presence**, not on `mode: blueprint`. The resolver/invoke-path auto-populates `operator_invariant_refs[]` from the workspace-scoped active declaration set at draft time for every handoff written under an active workspace, whether the phase is part of a blueprint walk or a mini-blueprint walk (`.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`). The hook (`.claude/hooks/validation/validate-handoff-schema.ts`) blocks any active-workspace handoff that drops an active applicable ref, comparing against the active declaration set rather than the immediately prior handoff. The active-set comparison is the right grain because supersession, skipped phases, retries, and delta-scoped re-runs are artifact-level facts. No-workspace handoffs are unchanged.
- **Lifecycle and supersession.** Closed `status: active | superseded`. Supersession requires successor id, timestamp, phase, and reason. The hook releases a superseded ref only after the superseding artifact exists on disk and is referenced by a downstream handoff.
- **Applicability bounding.** `applies_to.phases | skills | scopes` with empty optional filters meaning "no additional narrowing". Plus an explicit `applies_to.from_phase` that defaults to `declared_at.phase` so the verifier never evaluates a fresh invariant against an artifact produced before its declaration.
- **Verification subroutine.** One new `verify/invariant-adherence` subroutine under `.claude/skills/test-verify/subroutines/verify/`. Dispatches by `verify_recipe.kind`. The existing six `verify/*-coverage` subroutines stay narrow and untouched; threading invariant semantics into every one of them would violate the leaf-executor rule (`.claude/workflow/skill-shape-contract.md`).
- **Closed initial `verify_recipe.kind` set.** Initial kinds are `artifact-matrix` (every declared target must produce a deliverable) and `artifact-presence` (a specific path must exist). Any other `kind` value hard-fails with a distinct error code until a follow-up implementation pass adds it. This keeps `test-verify` deterministic per `.claude/skills/_principles/principles-test.md` instead of drifting into prose-judging LLM calls.
- **Relationship to corrections.md.** Separate forever. Corrections (`/.spec/learnings/corrections.md`) are cross-run reactive learning; invariants are run-scoped proactive contracts at `/.spec/workspaces/<workspace>/orchestrator/invariants/`. No merge, no shared discriminator (`.claude/docs/architecture.md`).
- **Legacy `constraints?: unknown` passthrough cleanup.** Both `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` exist today at `.claude/hooks/types/contracts.ts:59,138`. Synthesis locks the cleanup posture in planning so the implementation pass cannot defer it: mark the field deprecated in `.claude/workflow/orchestrator/handoff-schema.md`, leave it in the type for one release with a `@deprecated` annotation, and remove in a follow-up `I-` issue. Leaving an untyped sibling next to the typed contract would invite continued consumer-project improvisation.
- **Documentation surface.** Update `.claude/docs/concepts.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/docs/reference-index.md`, and `.claude/workflow/orchestrator/startup.md`. The startup orchestrator already enumerates `/.spec/learnings/corrections.md` at resume; it must also enumerate the active workspace invariant set so a freshly-spawned orchestrator does not silently drop a previously-declared invariant.
- **Phase Contracts coverage.** The implementation pass writes the advisory row to `.claude/workspaces/global/blueprints/_template.md`'s currently-empty `### Advisory` table at start-of-execution, then promotes it to blocking in the same pass once the runtime owner lands. Promotion uses `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

No real forks remain unresolved. Both consultants concur on the runtime primitive; the five refinements were additive to Codex's direction and unopposed in Codex's rebuttal; the Phase Contracts repair is a unanimously-confirmed implementation step.

## Decision

Each decision-framing question now has a synthesized resolution.

1. **Storage shape.** Both — typed handoff field plus on-disk declaration files. Handoff carries references, not inline payloads.
2. **Canonical storage location.** `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`. No root-scoped fallback in any mode. Gate is workspace-active, not mode-specific; active-workspace blueprint walks and active-workspace mini-blueprint walks both get the surface, no-workspace runs (direct mode or no-workspace mini-blueprints) get nothing.
3. **Propagation enforcement.** Two-layer. Resolver/invoke-path auto-populates; `validate-handoff-schema.ts` validates against the workspace-scoped active declaration set, not the chain neighbor.
4. **Verification subroutine.** One new `verify/invariant-adherence`. Existing `verify/*-coverage` subroutines remain narrow and untouched. Initial closed `verify_recipe.kind` set: `artifact-matrix`, `artifact-presence`. Any other `kind` hard-fails.
5. **Relationship to `corrections.md`.** Separate forever. Cross-run reactive learning vs run-scoped proactive contract.
6. **Release/supersede semantics.** Closed `status: active | superseded`. Successor id, timestamp, phase, and reason required. Hook releases ref only after superseding artifact exists and is referenced downstream.
7. **Applicability bounding.** `applies_to.phases | skills | scopes` with empty optional filters meaning "no additional narrowing", plus explicit `applies_to.from_phase` defaulting to `declared_at.phase`.
8. **Vocabulary noun and identifier.** "Operator invariant", id shape `INV-N`.
9. **Legacy `constraints?: unknown` cleanup.** Deprecated in `handoff-schema.md` and `@deprecated`-annotated in the type file in the same implementation pass. Removed in a follow-up `I-` issue.
10. **Phase Contracts row shape.** `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines. Implementation writes the advisory row to the currently-empty `### Advisory` table first, then promotes to blocking in the same pass.

## Detailed Checklist

Decisions are locked at planning time; the checklist tracks the implementation execution against the merged direction in `## Judge Synthesis` and `## Decision`.

### Workstream A — Storage shape and vocabulary

- [ ] Add `operator_invariant_refs: string[]` to the `handoff-v1` field inventory in `.claude/workflow/orchestrator/handoff-schema.md` and to `HandoffObject` plus the resolver overlay shape in `.claude/hooks/types/contracts.ts`. Carry repo-relative paths, not inline payloads or ids.
- [ ] Specify the on-disk declaration artifact at `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md` with YAML frontmatter fields `id`, `status` (closed `active | superseded`), `declared_at` (`blueprint`, `phase`, `handoff_id`), `applies_to` (`phases`, `skills`, `scopes`, `from_phase`), `verify_recipe` (closed `kind` set), `superseded_by` (required when `status: superseded`, must include `id`, `timestamp`, `phase`, `reason`), `origin`, plus prose body for human-facing intent.
- [ ] Document explicitly that no-workspace runs declare no invariants and have no root-scoped fallback path. This covers direct mode (single-phase, no addressee) and no-workspace mini-blueprint walks (transient, runbook forbids new mini-blueprint directories per `.claude/workflow/orchestrator/mini-blueprint-plan.md`).
- [ ] Document explicitly that active-workspace mini-blueprint walks (`.claude/workflow/orchestrator/mini-blueprint-plan.md`) receive identical invariant propagation and hook enforcement as active-workspace blueprint walks; the gate is workspace presence, not the `mode` field.
- [ ] Lock the vocabulary noun "Operator invariant" and the identifier scheme `INV-N` across all documentation surfaces below.

### Workstream B — Propagation enforcement

- [ ] Extend `.claude/hooks/infrastructure/handoff-resolver.ts` so that any draft constructed under an active workspace enumerates the active applicable invariant set and populates `operator_invariant_refs[]` before the handoff is written. The resolver, not the orchestrator, owns auto-propagation. The gate is "active workspace exists" — applies to blueprint walks and active-workspace mini-blueprint walks alike (`.claude/workflow/orchestrator/mini-blueprint-plan.md`); no-workspace drafts pass through unchanged.
- [ ] Extend `.claude/hooks/validation/validate-handoff-schema.ts` to block any active-workspace handoff that drops an active applicable invariant ref. Comparison is against the workspace-scoped active declaration set, not the immediately prior handoff. Error message must cite the missing `INV-N` id and the declaration path. No-workspace handoffs are not subject to the drop check.
- [ ] Specify the supersession-release rule: the hook stops requiring a previously-active ref only after the superseding artifact exists at the canonical path and is itself referenced by a downstream handoff.
- [ ] Specify the workspace-scope boundary: an invariant under `/.spec/workspaces/A/orchestrator/invariants/` never binds a handoff in workspace B's run.
- [ ] Audit other validators under `.claude/hooks/validation/` for any additional learn-the-field touch points.

### Workstream C — Verification subroutine

- [ ] Add `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md` matching the existing `subroutines/verify/*.md` template and the leaf-executor rule (`.claude/workflow/skill-shape-contract.md`). Include PASS/FAIL thresholds and citation conventions per `.claude/skills/_principles/principles-test.md`.
- [ ] Specify the reader contract: `verify/invariant-adherence` enumerates active invariants from the current phase handoff's `operator_invariant_refs[]`, loads each declaration, and dispatches by `verify_recipe.kind`.
- [ ] Pin the initial closed `verify_recipe.kind` set: `artifact-matrix` (every declared target produces a deliverable) and `artifact-presence` (a specific path exists). Hard-fail with a distinct error code on any other `kind` value; document the failure code in `handoff-schema.md`.
- [ ] Specify behavior when a `verify_recipe` requires artifacts not present in the current phase handoff: halt with a clear error citing the originating declaration; never fabricate.
- [ ] Register the new subroutine in `.claude/skills/test-verify/SKILL.md` and in `.claude/docs/reference-index.md`.

### Workstream D — Documentation and vocabulary

- [ ] Add an entry for "Operator invariant" to `.claude/docs/concepts.md`.
- [ ] Add the new artifact class to `.claude/docs/llm-context.md`.
- [ ] Add a section to `.claude/docs/framework-overview.md` explaining how operator invariants relate to handoffs, corrections, and phase deferrals.
- [ ] Update `.claude/workflow/orchestrator/handoff-schema.md` with the new field, the closed `verify_recipe.kind` set, supersession semantics, and the active-set comparison contract.
- [ ] Update `.claude/workflow/orchestrator/startup.md` so the resume orchestrator enumerates the active workspace invariant set in addition to `/.spec/learnings/corrections.md`.
- [ ] Update `.claude/docs/reference-index.md` to list the new schema location, the new verifier subroutine, and the new declaration path.

### Workstream E — Legacy `constraints?: unknown` cleanup

- [ ] Mark `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` (`.claude/hooks/types/contracts.ts:59,138`) deprecated in `.claude/workflow/orchestrator/handoff-schema.md`.
- [ ] Add a `@deprecated` annotation on both fields in the type file directing readers to `operator_invariant_refs[]`.
- [ ] Open a follow-up `I-` issue to remove both fields after one release; do not remove in this implementation pass.

### Workstream F — Worked example and round-trip proof

- [ ] Construct a worked-example blueprint demonstrating declaration at phase N, propagation through N+1..M, verification at phase M via `verify/invariant-adherence`, and a deliberate violation that the hook catches.
- [ ] Add a worked-example mini-blueprint walk under an active workspace demonstrating that mini-blueprint phases inherit `operator_invariant_refs[]` propagation and hook enforcement with no mini-blueprint-specific change (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).
- [ ] Add a worked-example no-workspace run (direct mode and/or no-workspace mini-blueprint) demonstrating that no invariant surface exists and behavior is unchanged.
- [ ] Cite the worked examples from the documentation updates so future operators can copy them.

### Workstream G — Phase Contracts coverage

- [ ] At the start of implementation, write the advisory row to the currently-empty `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150` for all downstream handoff-consuming phases with `reason_blocking_not_owned: owner created by issue I-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`.
- [ ] Once the runtime owner lands (Workstreams A through C complete), promote the row to blocking in the same implementation pass with `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`.
- [ ] Verify `contracts:verify` passes on both states: with the advisory row at start-of-execution, then with the blocking row after promotion. Expected malformed-row findings to guard against: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion.
- [ ] Honor the meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Acceptance Criteria

Carried forward from the seed, refined, and extended by the synthesis:

1. An operator can declare a forward-binding invariant at any phase by writing one `INV-N.md` artifact under `/.spec/workspaces/<workspace>/orchestrator/invariants/`, with no orchestrator-improvised convention needed.
2. Every subsequent blueprint-mode handoff in the same workspace run carries that invariant automatically via `operator_invariant_refs[]`, populated by the resolver before the handoff is written.
3. `validate-handoff-schema.ts` blocks any blueprint-mode handoff that drops an active applicable ref, comparing against the workspace-scoped active declaration set (not against the immediately prior handoff). Error message cites the missing `INV-N` id and the declaration path.
4. `verify/invariant-adherence` enumerates active invariants for the current phase via the documented reader contract, dispatches by `verify_recipe.kind` against the closed initial set (`artifact-matrix`, `artifact-presence`), hard-fails on any other kind, and emits PASS/FAIL with citations per `.claude/skills/_principles/principles-test.md`.
5. An operator can deliberately supersede an invariant mid-run by writing the successor declaration and referencing it in a downstream handoff; the hook then stops requiring the superseded ref. Closed lifecycle `status: active | superseded` with required `superseded_by` (id, timestamp, phase, reason).
6. Framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`, `handoff-schema.md`, `reference-index.md`, `startup.md`) is updated to name "Operator invariant" and explain its relationship to `COR-N` corrections, phase deferrals, and the handoff resolver.
7. A worked example in a blueprint demonstrates the round-trip: declaration at phase N, propagation through phases N+1..M, verification at phase M via `verify/invariant-adherence`, and a deliberate violation showing that hook enforcement catches it.
8. A blueprint that declares zero invariants behaves identically before and after this change.
9. The legacy `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` are marked deprecated in `handoff-schema.md` and `@deprecated`-annotated in `.claude/hooks/types/contracts.ts` in the same implementation pass. A follow-up `I-` issue is opened for full removal.
10. No-workspace runs behave identically before and after this change. Direct mode (single-phase) and no-workspace mini-blueprint walks (transient, per `.claude/workflow/orchestrator/mini-blueprint-plan.md`) declare no invariants; no root-scoped `/.spec/orchestrator/invariants/` directory is introduced.
11. Active-workspace mini-blueprint walks receive identical invariant propagation and hook enforcement as active-workspace blueprint walks; mini-blueprint phases inherit the `operator_invariant_refs[]` field via `handoff-v1` without any mini-blueprint-specific schema, directory, or state-machine change (`.claude/workflow/orchestrator/mini-blueprint-plan.md`).

- Phase Contracts refresh acceptance: `contracts:verify` passes first with the freshly-written advisory row in `.claude/workspaces/global/blueprints/_template.md`, then with a blocking row after promotion using `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Done Means

The planning phase is done and operator-approved. Both consultant files contain substantive independent positions plus substantive rebuttal addendums; every decision-framing question has a resolved answer in `## Decision`; the issue root is at `I-draft-handoff-constraint-propagation` in both the main checkout and the active worktree. The next durable step is the implementation consult round against `implementation/plan.md` (independent positions, rebuttal round, implementation synthesis).

- Phase Contracts refresh done means: the planning brief and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md`, all downstream handoff-consuming phases, `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines. The advisory row is queued for the implementation pass to write at start-of-execution since the live `### Advisory` table is currently empty.

## Framework Anchors

### Skills

- `.claude/skills/test-verify/SKILL.md` — current verification skill contract; no constraint-aware subroutine present
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/css-output-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`

### Documentation

- `.claude/docs/framework-overview.md` — declares hand-off-to-next-department intent and "make illegal states unrepresentable" posture
- `.claude/docs/architecture.md` — declares `/.spec/learnings/` ownership and `/.spec/workspaces/<name>/orchestrator/` ownership
- `.claude/docs/concepts.md` — current vocabulary surface; no operator-invariant entry
- `.claude/docs/llm-context.md` — agent-facing quick reference; no operator-invariant vocabulary
- `.claude/docs/reference-index.md` — entry surface that any new schema location must register against

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` — current `handoff-v1` field inventory; closest precedents are `fidelity_sources` (typed field pointing to authoritative artifacts) and `verified_inputs[]` (typed array hooks enforce)
- `.claude/workflow/orchestrator/startup.md` — declares `/.spec/learnings/corrections.md` as a startup read
- `.claude/workflow/orchestrator/verification.md` — current two-layer verification model
- `.claude/workflow/orchestrator/state-and-modes.md` — confirms `/.spec/workspaces/<name>/orchestrator/` as the canonical workspace-mutable-runtime root
- `.claude/workflow/skill-shape-contract.md` — confirms `subroutines/<partition>/<name>.md` shape and leaf-executor rule
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — confirms mini-blueprints are multi-phase, use `handoff-v1` directly, support active-workspace and no-workspace placement, and forbid new mini-blueprint directories or schema fields. Synthesis gates invariant propagation on workspace-active to cover active-workspace mini-blueprints without violating the runbook's no-new-directory non-goal.

### Principles

- `.claude/skills/_principles/principles-test.md` — "Specificity Over Vagueness" and "Reproduce Before Report" set the bar for any new verifier subroutine

### Root Artifacts

- `.claude/schemas/agent.schema.yaml` — references `corrections.md` and may need extension if the new artifact gets a sibling schema entry
- `.claude/hooks/validation/validate-handoff-schema.ts` — existing handoff-schema validator; the natural extension point for a propagation-drop check

## Doc/Code Tensions

- `framework-overview.md` describes the handoff as the machine-enforced contract that carries everything one phase needs from the next, and `_principles/*` reinforces "make illegal states unrepresentable". `handoff-schema.md` documents `handoff-v1` with no field reserved for forward-binding operator intent. The intent-vs-schema gap is the central tension this issue exists to close.
- `architecture.md` and `startup.md` both name `/.spec/learnings/corrections.md` as the home for "corrections and patch artifacts," with the noun choice "corrections" and the path under "learnings" reinforcing a retrospective scope. Neither document names a sibling surface for proactive operator invariants. The framework's own ownership map has no slot for the new class until this issue fills it.
- `concepts.md` and `llm-context.md` enumerate the framework's vocabulary (Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, Verification gate script) and have no entry for an operator-declared cross-phase invariant. The vocabulary gap means documentation, hooks, and verifier subroutines cannot refer to the class consistently before this issue lands.
- `verification.md` documents the two verification layers (deterministic deliverable verification plus explicit `test-verify` phases) without acknowledging any constraint-aware reader. The existing six `verify/*-coverage` subroutines are all type-specific and read no operator-declared surface, so the verifier layer literally cannot enforce adherence today.
- The planning brief said `.claude/workspaces/global/blueprints/_template.md` carries the temporary advisory Phase Contracts row, but the live `### Advisory` table at lines 146-150 is empty. **Synthesis decision:** the implementation pass writes the advisory row to that table at start-of-execution, then promotes it to blocking once the runtime owner lands. The brief no longer asserts the row already exists.
- `.claude/hooks/types/contracts.ts:59,138` carry `HandoffObject.constraints?: unknown` and `UserOverlay.constraints?: unknown` as untyped passthroughs that the documented `handoff-v1` schema does not bless with forward-binding semantics. **Synthesis decision:** mark deprecated in `handoff-schema.md`, `@deprecated`-annotate in the type file in the same implementation pass, remove in a follow-up `I-` issue. Leaves no untyped sibling next to the typed `operator_invariant_refs[]` once it lands.

## Addendum Log

- Imported from `issues/P-draft-handoff-constraint-propagation.md` on 2026-05-20. Seed content is preserved at that path for traceability; canonical brief lives here.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- 2026-05-23: Codex independent planning pass recorded a live doc/code tension: the global blueprint template does not currently contain the advisory Phase Contracts row the brief says it carries.
- 2026-05-23: Claude planning rebuttal addendum written against Codex's independent position; verified the live `### Advisory` table at `.claude/workspaces/global/blueprints/_template.md:146-150` is empty and that `HandoffObject.constraints?: unknown` plus `UserOverlay.constraints?: unknown` exist at `.claude/hooks/types/contracts.ts:59,138`.
- 2026-05-23: Codex planning rebuttal addendum written against Claude's independent position; both consultant files now contain substantive positions plus substantive rebuttals.
- 2026-05-23: Planning synthesis written. Issue root renamed `P-draft-handoff-constraint-propagation` to `P-synth-handoff-constraint-propagation` in both main checkout and active worktree. `## Judge Synthesis` and `## Decision` filled; `## Decision Framing` retired and replaced by `## Decision`. Checklist reorganized into Workstreams A through G (added Workstream E for legacy `constraints?: unknown` cleanup and Workstream G for Phase Contracts coverage). Acceptance criteria extended with the deprecation criterion and the direct-mode-unchanged criterion. Doc/Code tensions updated with synthesis decisions for both the Phase Contracts template drift and the legacy `constraints?: unknown` passthrough.
- 2026-05-23: Operator-driven refinement: added mini-blueprint coverage (`.claude/workflow/orchestrator/mini-blueprint-plan.md`). Reframed the propagation/storage gate from `mode: blueprint` to "active-workspace exists" so active-workspace mini-blueprint walks inherit invariant propagation and hook enforcement, while no-workspace runs (direct mode and no-workspace mini-blueprints alike) declare no invariants. Acceptance criterion 10 reworded for clarity; criterion 11 added; Workstream A documentation items expanded; Workstream B resolver and hook items reworded; Workstream F worked-example items extended with mini-blueprint and no-workspace cases; framework anchors updated.
- 2026-05-23: Operator approval recorded. Issue root advanced `P-synth-handoff-constraint-propagation -> I-draft-handoff-constraint-propagation` in both the main checkout and the active worktree. Phase Contracts row text updated to reference the current issue slug `I-draft-handoff-constraint-propagation` so the row, when written in implementation, matches the live issue folder. Next step is the implementation consult round.

