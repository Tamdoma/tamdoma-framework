# Seeded Framework Issue

## User Intent Snapshot

The operator asked for a framework-level read of the existing `issues/` folder to identify the common pattern that keeps producing execution-time framework defects. The goal is not to open one more narrow repair, but to name the recurring systemic failure so later planning can decide how the framework prevents the same class of issue from reappearing across future blueprints, workspaces, skills, subroutines, handoffs, checkpoints, deterministic verification, and verification phases.

## Observed Symptom

Existing issue briefs repeatedly describe the same runtime shape:

- A blueprint phase produces an artifact that is treated as authoritative by a later phase.
- The authority is often documented in prose, inferred from naming, or preserved by orchestrator discipline.
- The handoff schema, hook layer, deterministic verification, or `test-verify` phase does not own a blocking check for the contract.
- A downstream phase accepts the incomplete or divergent artifact and either silently suppresses output, renders a fallback, flattens a typed structure, runs too late a verifier, or depends on an issue artifact as if it were framework data.

The visible examples differ by surface: section shape alignment, markdown piping, canonical geo sources, image prop wiring, render image coverage, mockup content coverage, meta verification timing, nav rendering, handoff constraint propagation, parallel execution, resume readiness, and verification data provenance. The repeated shape is the same: phase-boundary contracts exist, but there is no framework-owned coverage discipline that decides where each contract is encoded, when it is verified, and which runtime layer blocks on failure.

## Expected Behavior

When the framework establishes a runtime promise between phases, that promise should have a first-class coverage assignment before it can be relied on by a downstream skill.

For every cross-phase contract, the framework should be able to answer:

- what artifact or field is the canonical source of truth
- which handoff, schema, hook, skill verifier, or explicit `test-verify` phase owns enforcement
- at which checkpoint or phase boundary failure must block progression
- what structured error names the source artifact, consumer artifact, contract, and mismatch
- whether the contract is intentionally advisory rather than blocking

Blueprint execution should not depend on the orchestrator remembering to manually preserve, restate, sample, or reinterpret these contracts. If a downstream phase can fail silently when a contract is missing, stale, ambiguous, or split across two sources, the framework should require a blocking coverage owner.

## Violated Framework Intent

The framework documentation presents Tamdoma as a phase-governed project factory:

- work flows through `workspace > blueprint > phase > skill > subroutine`
- `.spec/` is the mutable runtime truth
- handoffs encode skill invocation contracts
- hooks perform deterministic verification before progression
- explicit `test-verify` phases handle deeper cross-artifact checks
- checkpoints pause execution for operator approval

That intent is undermined when a phase promise can be important enough for a later phase to rely on, but not important enough for any schema, hook, verifier, or phase plan to own. In that state, illegal execution states remain representable: the pipeline can advance while a canonical source is ignored, a typed shape is mismatched, writer markdown is rendered raw, image slots resolve to fallback rectangles, navigation structure is flattened, or an operator invariant is dropped between handoffs.

## Why This Is Framework-Owned

This is framework-owned because the failure is in the execution contract surface, not in a consumer app's implementation detail.

The framework owns:

- blueprint phase sequencing
- handoff schema and handoff placement
- active workspace runtime state
- skill and subroutine dispatch semantics
- hook-side validation
- deterministic deliverable verification
- `test-verify` phase placement and subroutine vocabulary
- `framework:verify` provenance rules
- framework documentation that teaches authors where contracts live

A consumer project can reveal a missing contract, but it cannot fix the systemic rule that decides whether future contracts must be schema-enforced, hook-enforced, verifier-enforced, or explicitly advisory. Without a framework primitive or documented authoring gate for phase-contract coverage, every new skill, blueprint, or shared artifact can recreate the same defect class.

## Broken Systemic Contract

The broken systemic contract is phase-boundary contract coverage:

Every framework-owned promise that one phase makes and another phase consumes must be assigned to an enforcement owner before runtime execution can treat it as reliable.

Current framework surfaces cover important slices:

- `handoff-v1` validates invocation shape, path-backed inputs, outputs, selected subroutines, and user confirmation.
- deterministic verification checks log and output existence, canonical deliverable resolution, placeholders, and shared promotion.
- explicit `test-verify` phases can run deeper checks when blueprints insert them.
- skill-shape rules define how `SKILL.md`, subroutines, and `handoff.subroutines` coordinate dispatch.

The missing layer is a coverage rule tying phase promises to enforcement. The framework has no durable way to say: "this contract crosses a phase boundary, so it must appear in exactly one canonical source and be blocked by this runtime layer before this consumer can proceed."

## Scope Of The Framework Problem

In scope:

- Cross-phase contracts created by skills, subroutines, blueprints, handoff fields, shared schemas, runtime state, and verification fixtures.
- Contracts whose failure can silently alter rendered output, skip required content, flatten typed data, use a parallel data source, bypass mandated execution shape, delay deterministic findings to a later phase, or make resume/constraint state dependent on conversation memory.
- A framework-owned coverage model for deciding whether each contract belongs in handoff schema, workspace runtime state, hook validation, skill-specific gate scripts, explicit `test-verify` subroutines, or documented advisory prose.

Out of scope:

- Replanning or merging the existing narrow issue folders.
- Fixing any specific consumer project.
- Replacing the current handoff schema, validation system, or `test-verify` skill wholesale.
- Adding a catch-all LLM review gate.
- Treating `issues/` artifacts as runtime verification fixtures.

## Recommended Direction

Introduce a framework-owned phase-contract coverage discipline.

Planning should decide the exact form, but the smallest useful direction is a documented and machine-checkable contract inventory pattern that every new cross-phase promise must use. That pattern should require each contract to declare:

- canonical source artifact or field
- downstream consumer surface
- enforcement owner
- blocking phase or checkpoint
- verifier or hook entrypoint
- structured failure code
- advisory-vs-blocking status
- fixture coverage, when deterministic verification is possible

The coverage discipline should integrate with existing surfaces rather than replace them. Handoff schema remains the invocation contract. Hooks continue to enforce deterministic boundaries. `test-verify` remains the normal skill for deeper artifact checks. The new issue should make those layers accountable for contract coverage instead of relying on authors to rediscover the right enforcement layer after a defect appears.

## Acceptance Criteria

- Framework docs define "phase-boundary contract coverage" or an equivalent framework-native term and distinguish it from handoff shape, checkpoint approval, corrections, and `test-verify` phases.
- A new or existing framework surface records cross-phase contracts with canonical source, consumer, enforcement owner, blocking point, and failure code.
- Framework authors cannot add or modify a cross-phase contract without assigning it to schema validation, hook validation, deterministic deliverable verification, skill-specific gate scripts, explicit `test-verify`, or an explicit advisory classification.
- At least three representative historical failure classes are expressible in the coverage model: a data-shape mismatch, a canonical-source split, and a rendered-output omission.
- `framework:verify` or a narrower authoring verifier fails when a registered blocking contract has no enforcement owner or fixture coverage where deterministic verification is required.
- The model does not depend on `issues/` content as runtime data.

## Constraints And Exclusions

- Do not collapse all existing issue folders into this issue. This issue names the shared execution-pattern failure.
- Do not make advisory prose look like enforcement. If a contract is prompt-facing only, the framework should say so explicitly.
- Do not add fallback behavior that silently converts one artifact shape into another.
- Do not require every contract to live in `handoff-v1`; use the existing layer whose responsibility fits the contract.
- Do not introduce a new runtime `mode`.
- Do not create broad catch-all exception handling or success-shaped warnings for blocking contract failures.

## Sanitized Evidence Summary

The current issue set shows repeated execution-time failures with different local symptoms:

- Section shape alignment: writer, extractor, composition, and component surfaces diverged on content shape, allowing sections to disappear silently.
- Section markdown piping: writer-authored markdown reached Astro output as raw tokens because the component-generation and render-verification contract was not uniformly owned.
- Canonical geo source: a link inventory already present in the navigation spec was duplicated as writer-authored data, and the component read the wrong source.
- Image prop wiring and render image coverage: reserved image slots could render styled fallback states while verification passed.
- Mockup content coverage: content completeness lived inside dispatch-path-specific steps rather than a phase-boundary verifier.
- Meta verification coverage: deterministic meta defects surfaced late in an SEO phase instead of at the first phase where the needed rendered or writer-source data existed.
- Nav rendering layer: typed navigation survived upstream schema and extraction checks, then flattened at the runtime header layer without a render-time gate.
- Handoff constraint propagation and orchestrator resume contract: operator-declared runtime state depended on manual carry-forward instead of a typed workspace-runtime artifact and enforcement layer.
- Parallel execution mandate: manifest-declared execution shape could be bypassed by an alternate subroutine path.
- Decouple verify from issues: verification treated lifecycle issue artifacts as durable framework data.

These are not one bug. They are repeated evidence that phase contracts are authored faster than the framework assigns enforcement ownership.

## Framework Context Anchors

### Skills

- None read directly.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/validation.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/skill-shape-contract.md`

### Principles

- None read directly.

### Root Artifacts

- `package.json`

### Hooks

- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/validation/validate-parallel-execution.ts`

## Doc/Code Tensions

No direct contradiction observed. The docs accurately describe the current execution layers: handoff validation, deterministic deliverable verification, and optional explicit `test-verify` phases. The issue-folder pattern exposes a gap above those layers: the framework lacks a contract-coverage rule that decides, when a cross-phase promise is introduced, which existing layer must enforce it and when failure must block progression.
