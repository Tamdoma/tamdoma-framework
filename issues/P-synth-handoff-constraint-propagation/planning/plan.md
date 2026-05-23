# Planning Brief: Handoff Constraint Propagation

## User Intent Snapshot

**Requested change.** Introduce a framework-owned surface for operator-declared, forward-binding invariants that bind every subsequent skill invocation in a blueprint run. Today the orchestrator can only improvise by stuffing a custom `downstream_constraints[]` array into `handoff-v1` payloads and manually copying it between handoffs.

**Outcome sought.** An operator can declare a hard project invariant once, at any blueprint phase. Every downstream handoff automatically carries that invariant, hook validation blocks any handoff that drops it, and `test-verify` subroutines can mechanically enumerate active invariants for the current phase and check adherence.

**Why this matters now.** The framework's stated intent (`framework-overview.md`, `_principles/*`) is that handoffs are machine-enforced contracts and illegal states should be unrepresentable. Operator invariants are exactly the cross-phase contract the handoff was built to carry, and yet the schema has no field for them. A consumer-project run already demonstrated that orchestrator discipline alone fails: a thin sampling verifier missed a late violation that a constraint-aware reader would have caught.

**Constraints and exclusions.** Additive only — must not break existing handoffs or require any change to blueprints that declare zero invariants. Must not subsume `/.spec/learnings/corrections.md`; corrections are cross-run reactive learning, invariants are run-scoped proactive contracts. Must not introduce a new `mode`; `mode` stays `blueprint` or `direct`. No remediation of any specific consumer project that already improvised a parallel convention — migration is a follow-up `I-` issue.

**Decision trigger.** Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums; planning synthesis is ready.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for all downstream handoff-consuming phases with `reason_blocking_not_owned: owner created by issue P-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: handoff-schema`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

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

- Phase Contracts refresh: `.claude/workspaces/global/blueprints/_template.md` owns the advisory Phase Contracts row for all downstream handoff-consuming phases; promotion waits on `owner created by issue P-draft-handoff-constraint-propagation` with `Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`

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

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/global/blueprints/_template.md` carries an advisory row for all downstream handoff-consuming phases with `reason_blocking_not_owned: owner created by issue P-draft-handoff-constraint-propagation. Promotion criterion: Runtime owner lands when the operator-declared invariant field is represented in the handoff schema and validated at the hook boundary.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: handoff-schema`, `blocks_at_kind: hook`, and evidence `.claude/hooks/validation/validate-handoff-schema.ts`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, non-canonical-canonical-evidence, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-create-blueprint; meta-update-skill-subroutines.

## Judge Synthesis

Pending. The planning synthesis will be written after both consultant files contain substantive independent positions plus substantive rebuttal addendums.

## Decision Framing

The seed flagged four explicit decision questions. The planning consult must answer them.

1. **Storage shape.** Is the new artifact a typed field on `handoff-v1`, a sibling artifact under `/.spec/<surface>/<id>.md`, or both (a declaration file plus a handoff reference by id or path)? The `fidelity_sources` precedent and the `verified_inputs[]` precedent point toward a handoff field that references files on disk, but the choice between path-array, id-array, or full inline payload is open.
2. **Propagation enforcement.** Is propagation enforced at handoff-write time (hook rejects a downstream handoff that drops an upstream invariant), at verifier-read time (verifier halts if a referenced invariant is missing from the handoff), or at both layers with split responsibility?
3. **Verification subroutine shape.** Does this add a new `verify/invariant-coverage` (or similarly named) subroutine to `test-verify`, or does it extend existing `verify/*-coverage` subroutines to read invariants from a standard location? The single-shared-subroutine path keeps the surface small; the per-coverage-extension path threads invariant awareness into every existing verifier.
4. **Relationship to `corrections.md`.** Are invariants and corrections separate surfaces forever, or does the framework merge them into one learnings-and-contracts surface with a discriminator field? Seed leans separate.

Two more questions the seed did not call out explicitly but the planning consult must close:

5. **Release/supersede semantics.** What is the documented mechanism for an operator to deliberately invalidate an invariant mid-run, and how does the hook treat a superseded invariant when validating propagation?
6. **Applicability bounding.** How does an invariant declaration constrain which phases or skills it binds, so a verifier subroutine does not run irrelevant checks on unrelated phases?

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Detailed Checklist

### Workstream A — Storage shape and vocabulary

- [ ] Choose between `handoff-v1` typed field only, sibling artifact only, or both, with the trade-off recorded against the `fidelity_sources` precedent and the `verified_inputs[]` precedent in `handoff-schema.md`.
- [ ] If a sibling artifact is chosen, choose the canonical storage location. Candidate parallels: `/.spec/learnings/` (cross-run, retrospective), `/.spec/workspaces/<name>/orchestrator/` (per-run, runtime-mutable, parallel to `handoffs/` and `state.md`), a new top-level `/.spec/contracts/` or `/.spec/invariants/`.
- [ ] Choose the vocabulary noun and identifier scheme (e.g., `INV-N` parallel to `COR-N`). Resolve the term against `concepts.md` and `llm-context.md` before locking it in.
- [ ] Specify the on-disk artifact shape (YAML frontmatter fields plus prose body) including: `id`, `declared_at`, `applies_to` (phases, skills, scopes), `verify_recipe` (machine-readable check spec), `superseded_by` (optional), human-facing `intent` prose, `origin` (handoff id or phase that declared it).
- [ ] Specify the handoff-v1 field name and shape (`invariant_refs: string[]`, `invariants: string[]`, or other), and whether the array carries paths or ids.

### Workstream B — Propagation enforcement

- [ ] Decide whether propagation is enforced at handoff-write time, at verifier-read time, or at both layers with split responsibility.
- [ ] Specify the hook contract: which validator file, what comparison the hook performs (new handoff against prior handoff in the same run, or new handoff against a workspace-state-tracked active set), and the error message shape for a dropped invariant.
- [ ] Specify how supersession releases an invariant from the propagation check.
- [ ] Specify the workspace-scope boundary so an invariant declared in workspace A does not leak into workspace B's runs.
- [ ] Identify any other validator under `.claude/hooks/validation/` that needs to learn the new field.

### Workstream C — Verification subroutine shape

- [ ] Decide between one new `verify/invariant-adherence` subroutine, extending each existing `verify/*-coverage` subroutine to read invariants from a standard location, or a layered combination.
- [ ] If a new subroutine is added, specify its shape against the existing `subroutines/verify/*.md` template, including PASS/FAIL thresholds and citation conventions per `_principles/principles-test.md`.
- [ ] Specify how each invariant declaration declares its own machine-checkable `verify_recipe` so the verifier does not become a prose-judging LLM call.
- [ ] Specify how the verifier handles invariants whose `verify_recipe` requires artifacts not declared in the current phase handoff (do not fabricate, halt with a clear error citing the originating declaration).

### Workstream D — Documentation and vocabulary

- [ ] Add an entry for the new artifact class to `.claude/docs/concepts.md`.
- [ ] Add the new artifact class to `.claude/docs/llm-context.md`.
- [ ] Add a section to `.claude/docs/framework-overview.md` explaining how invariants relate to handoffs, corrections, and phase deferrals.
- [ ] Update `.claude/workflow/orchestrator/handoff-schema.md` with the new field and its enforcement semantics.
- [ ] Update `.claude/workflow/orchestrator/startup.md` if the new artifact should be read at session resume.
- [ ] Update `.claude/docs/reference-index.md` to list the new schema location and the new verifier subroutine.

### Workstream E — Worked example and round-trip proof

- [ ] Construct a worked example blueprint demonstrating declaration at phase N, propagation through N+1..M, verification at phase M, and a deliberate violation that hook enforcement catches.
- [ ] Cite the worked example from the documentation updates so future operators can copy it.

## Acceptance Criteria

Carried forward from the seed and refined:

1. An operator can declare a forward-binding invariant at any phase by writing one artifact in one canonical location, with no orchestrator-improvised convention needed.
2. Every subsequent handoff in the same blueprint run carries that invariant automatically, enforced by hook validation rather than orchestrator discipline.
3. `test-verify` subroutines can enumerate active invariants for the current phase through a documented reader contract, and at least one verifier subroutine (or equivalent extension to existing verifiers) ships with the framework and emits PASS/FAIL citations per `_principles/principles-test.md`.
4. A blueprint run that drops a previously-declared invariant fails handoff validation with a clear, actionable error citing the originating declaration.
5. An operator can deliberately supersede an invariant mid-run through a documented mechanism, and the hook then stops requiring its downstream propagation.
6. Framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`, `handoff-schema.md`, `reference-index.md`) is updated to name the new artifact class and explain how it relates to `COR-N` corrections and phase deferrals.
7. A worked example in a blueprint demonstrates the round-trip: declaration at phase N, propagation through phases N+1..M, verification at phase M, and a deliberate violation showing that hook enforcement catches it.
8. A blueprint that declares zero invariants behaves identically before and after this change.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

## Done Means

The planning phase is done when both consultant files contain substantive independent positions plus substantive rebuttal addendums against each other, every decision-framing question has a synthesized resolution in `plan.md`, and the issue root is renamed `P-synth-handoff-constraint-propagation` ready for the planning synthesis pass.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/global/blueprints/_template.md`, all downstream handoff-consuming phases, `enforced_by: handoff-schema`, `blocks_at_kind: hook`, evidence `.claude/hooks/validation/validate-handoff-schema.ts`, and meta-skill upkeep gate meta-create-blueprint; meta-update-skill-subroutines.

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

## Addendum Log

- Imported from `issues/P-draft-handoff-constraint-propagation.md` on 2026-05-20. Seed content is preserved at that path for traceability; canonical brief lives here.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

