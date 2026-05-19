# Seeded Framework Issue

## User Intent Snapshot

A consumer-project operator stated a hard project-level invariant at an early phase ("the geo pages must be unique enough that Google does not classify them as doorway pages"). The operator expected that statement, once acknowledged, to remain a binding contract for every subsequent skill invocation in the blueprint — not as folklore in conversation, but as a structured artifact the framework carries forward. The framework currently offers no first-class surface for this kind of operator-declared, forward-propagating contract. The orchestrator improvised one. The seed asks whether to promote that improvised mechanism into a framework primitive.

## Observed Symptom

When a consumer-project operator declares a hard invariant at an early blueprint phase, the orchestrator has three available surfaces to record it, and none of them quite fits:

1. `/.spec/learnings/corrections.md` — designed for reactive `COR-N` entries after a mistake; not designed for proactive constraints that must hold across phases.
2. The free-form `inputs` block of a handoff JSON — admits arbitrary fields but has no schema, no validator, no carry-forward guarantee, and no verifier-side reader.
3. Prose in workspace `state.md` — visible to humans, invisible to skill invocations because skills read handoffs, not state.

The orchestrator therefore invents a custom `downstream_constraints[]` array inside `handoff-v1` payloads, labels each entry with a project-local `dc-N` id, and manually copies that array into every subsequent handoff. Verification subroutines, having no constraint-aware reader, do not read the array unless the orchestrator also injects bespoke verification instructions into the test-verify handoff. When a verifier eventually catches a violation many phases downstream, there is no automatic trace that ties the violation back to the originating declaration — the orchestrator has to reconstruct the chain by reading handoffs in sequence.

The convention works in the sense that an attentive orchestrator can keep it consistent. It fails the framework promise that contracts should be machine-enforced rather than orchestrator-discipline-enforced.

## Expected Behavior

When an operator declares a hard invariant at a blueprint phase, the framework should:

1. Capture the declaration in a typed, schema-validated artifact at a canonical location.
2. Propagate the declaration into every subsequent handoff automatically, without orchestrator improvisation.
3. Surface the declaration to verification phases through a standard reader contract, so verifiers can mechanically check adherence.
4. Block or warn at handoff-write time if a downstream handoff drops a constraint that was present upstream.
5. Provide a vocabulary distinction between this kind of artifact (proactive, project-run-scoped, forward-binding) and `COR-N` corrections (reactive, cross-run-learning, retrospective).

## Violated Framework Intent

The Tamdoma framework's stated intent (per `framework-overview.md`) is that "each department [skill] knows its craft, follows a playbook, and hands its work to the next department automatically." The handoff is the hand-off surface. `handoff-schema.md` documents the handoff as the machine-enforced contract that drives skill invocation, and hooks under `/.claude/hooks/` enforce its validity.

A user-declared invariant that must hold across multiple subsequent skill invocations is exactly the kind of cross-phase contract the handoff was built to carry. The framework's intent supports it. The framework's current schema does not.

A second violated intent is the framework's "make illegal states unrepresentable" posture (a principle of orchestrator discipline visible across `_principles/*` and reinforced by enforcement hooks). When the orchestrator must manually copy a free-form array between every handoff, the illegal state — dropping the array — is fully representable, and only orchestrator vigilance prevents it.

## Why This Is Framework-Owned

The defect is in the framework's handoff schema, the orchestrator runbook, and the verification subroutine catalog. A consumer project cannot fix this from inside its own scope:

- The handoff schema lives at `/.claude/workflow/orchestrator/handoff-schema.md` and is enforced by framework hooks under `/.claude/hooks/`. A consumer project cannot add a typed field.
- The `corrections.md` surface and its `COR-N` vocabulary are declared in `/.claude/workflow/orchestrator/startup.md`. A consumer project cannot extend that vocabulary.
- The verification subroutines under `/.claude/skills/test-verify/subroutines/verify/` define which artifact classes the framework knows how to verify. A consumer project cannot author a new constraint-aware verifier subroutine that downstream blueprints would automatically pick up.
- Hook-side propagation enforcement (warning when a downstream handoff drops an upstream constraint) is a framework hook concern; no consumer-project hook surface exists.

A consumer project can — and the example project did — invent a parallel convention. That convention is invisible to other consumer projects, brittle against orchestrator handoff-cycles, and adds maintenance load that the framework was supposed to absorb.

## Broken Systemic Contract

The framework's handoff schema (`handoff-v1`) is documented as the canonical machine contract carrying everything one phase needs to deliver to the next. The schema's documented fields cover skill identity, inputs, outputs, scope, verified-inputs, libraries, delta, and user confirmation. It has no field reserved for forward-binding operator invariants.

The framework's `corrections.md` mechanism is documented in `startup.md` and `architecture.md` as the home for "corrections and patch artifacts" — explicitly retrospective. The vocabulary `COR-N` and the file's placement under `/.spec/learnings/` reinforce that scope.

Between those two surfaces, there is a gap. A forward-binding operator invariant is neither a handoff input (it spans many handoffs) nor a learning correction (it has not been violated yet — it is the rule that must not be violated). The framework has no documented surface for this class of artifact.

Because the surface does not exist, downstream contracts fail silently:

- Verification subroutines have no constraint reader, so they only test for what their own handoff explicitly asked them to test.
- Hook enforcement has no constraint awareness, so the orchestrator can drop a constraint mid-flow without any warning.
- Cross-skill contract propagation depends entirely on the orchestrator manually copying arrays between handoffs, and on each receiving skill happening to read the right field.

## Scope Of The Framework Problem

In scope:

- A new schema field (or sibling artifact) in `handoff-v1` that declares forward-binding operator invariants with a typed shape.
- A new canonical storage location under `/.spec/` for the declared invariants, parallel to `/.spec/learnings/corrections.md` but distinct in vocabulary and lifecycle.
- A standard reader contract that verification subroutines can use to enumerate active invariants for the current phase.
- A hook-side propagation check that warns or blocks when a downstream handoff omits a constraint that was present in an upstream handoff in the same blueprint run.
- A vocabulary doc clarifying the distinction between an invariant declaration (proactive, run-scoped), a `COR-N` correction (reactive, cross-run learning), and a phase deferral (a known incomplete output flagged for a later phase).

Out of scope:

- Consumer-project remediation of any specific project that has already improvised a parallel convention. Migration guidance for those projects is a separate `I-` issue once this seed is consulted.
- Schema design decisions about whether the new artifact is a `handoff-v1` field, a new schema version (`handoff-v2`), or a sibling artifact referenced by id from the handoff. The seed flags the gap; the consult phase chooses the shape.
- Naming the new artifact class. The current ad-hoc convention names it `downstream_constraint`; the consult phase should challenge that name against the framework vocabulary (constraint, invariant, guard, contract, covenant) and pick what fits.

## Recommended Direction

Treat this as a `consult-issue` candidate. The framework anchors to read first during consult are `handoff-schema.md`, `startup.md`, `verification.md`, and the `_principles/*` set. The consult should answer four questions before implementation planning:

1. **Storage shape.** Is the new artifact a typed field on `handoff-v1`, a sibling artifact under `/.spec/<surface>/<id>.md`, or both (declaration file + handoff reference by id)?
2. **Propagation enforcement.** Is propagation enforced at handoff-write time (hook rejects a downstream handoff that drops an upstream invariant), at verifier-read time (verifier halts if a referenced invariant is missing), or at both?
3. **Verification subroutine shape.** Does this add a new `verify/invariant-coverage` subroutine to `test-verify`, or does it extend existing `verify/*-coverage` subroutines to read invariants from a standard location?
4. **Relationship to `corrections.md`.** Are invariants and corrections separate surfaces forever, or does the framework merge them into one learnings-and-contracts surface with a discriminator field? The seed leans toward separate (different lifecycles, different audiences), but consult should resolve.

## Acceptance Criteria

The framework change is accepted when:

1. An operator can declare a forward-binding invariant at any phase by writing one artifact in one canonical location, with no orchestrator-improvised convention needed.
2. Every subsequent handoff in the same blueprint run carries that invariant automatically, enforced by hook validation rather than orchestrator discipline.
3. Verification subroutines can enumerate active invariants for the current phase through a documented reader contract, and at least one `verify/invariant-coverage` subroutine (or equivalent extension to existing verifiers) ships with the framework.
4. A blueprint run that drops a previously-declared invariant fails handoff validation with a clear, actionable error citing the originating declaration.
5. The framework documentation (`concepts.md`, `framework-overview.md`, `llm-context.md`, `handoff-schema.md`) is updated to name the new artifact class and explain how it relates to `COR-N` corrections and to phase deferrals.
6. A worked example in a blueprint demonstrates the round-trip: declaration at phase N, propagation through phases N+1..M, verification at phase M, and a deliberate violation showing that hook enforcement catches it.

## Constraints And Exclusions

- Do not break existing handoffs. The new schema must be additive. Existing consumer projects that have improvised parallel conventions should be able to migrate at their own pace.
- Do not subsume `corrections.md`. `COR-N` corrections solve a different problem (cross-run learning) and have a different audience (the agent reviewing past mistakes at startup). The new artifact is run-scoped and phase-binding.
- Do not invent a new mode. This is a contract surface, not an execution mode. `mode` remains `blueprint` or `direct`.
- Do not require consumer-project changes to existing blueprints to benefit from the new primitive. A blueprint that declares zero invariants should behave identically before and after this change.

## Sanitized Evidence Summary

A consumer project running a multi-phase blueprint encountered an operator-declared invariant at an early phase that needed to bind every subsequent skill invocation. The orchestrator improvised a `downstream_constraints[]` array inside `handoff-v1` payloads with project-local `dc-N` identifiers, manually copied the array between every handoff, and embedded bespoke verification instructions into test-verify handoffs because no constraint-aware verifier subroutine existed. The improvisation survived the full blueprint run, but the invariant was ultimately violated at a late phase because an upstream verification subroutine sampled too thinly to detect the violation, and no constraint-aware reader existed to demand a full-matrix check. The violation was caught only when a later phase ran its own bespoke check. The consumer project's outcome demonstrates that the framework currently relies on orchestrator discipline to do work that the framework's own design principle ("make illegal states unrepresentable") says should be machine-enforced.

## Framework Context Anchors

### Skills

- `/.claude/skills/test-verify/SKILL.md` — current verification skill contract; no constraint-aware subroutine present
- `/.claude/skills/test-verify/subroutines/verify/*.md` — current verifier inventory (`component-coverage`, `content-extraction-coverage`, `content-writing-coverage`, `css-output-coverage`, `remediation-coverage`, `render-coverage`)

### Documentation

- `/.claude/docs/framework-overview.md` — declares hand-off-to-next-department intent
- `/.claude/docs/architecture.md` — declares `/.spec/learnings/` ownership and `/.spec/` mutable runtime state ownership model
- `/.claude/docs/concepts.md` — current vocabulary (handoff, checkpoint, deterministic verification, verification phase); no constraint vocabulary
- `/.claude/docs/llm-context.md` — agent-facing quick reference; no constraint vocabulary

### Workflow

- `/.claude/workflow/orchestrator/handoff-schema.md` — current `handoff-v1` field inventory; no constraint field
- `/.claude/workflow/orchestrator/startup.md` — declares `/.spec/learnings/corrections.md` as a startup read and as the home for reactive corrections
- `/.claude/workflow/orchestrator/verification.md` — current verification behavior contract
- `/.claude/workflow/orchestrator/state-and-modes.md` — current state surface; no constraint surface

### Principles

- `_principles/*` (any principle articulating "make illegal states unrepresentable" or "machine-enforced contracts over orchestrator discipline") — to be consulted for the prevailing posture before drafting the shape

### Root Artifacts

- `/.claude/schemas/agent.schema.yaml` — references `corrections.md` and may need extension if the new artifact gets a sibling schema entry

## Doc/Code Tensions

`framework-overview.md` describes the handoff as the machine-enforced contract that carries everything one phase needs from the next. `handoff-schema.md` documents `handoff-v1` and its enforcement hooks. A user-declared invariant that must hold across phases is the canonical kind of cross-phase contract the handoff was designed to carry, but the schema has no field reserved for it. The tension is between the documented intent (handoffs as machine contracts) and the documented schema (which only carries skill-call contracts, not operator-declared invariants).

`architecture.md` and `startup.md` agree that `/.spec/learnings/corrections.md` is the home for "corrections and patch artifacts," with the noun choice "corrections" and the path under "learnings" reinforcing a retrospective scope. Neither document names a sibling surface for proactive operator invariants. The tension is between the framework's explicit intent for `corrections.md` (reactive learning) and the absence of any documented surface for the proactive analog.

`concepts.md` enumerates Handoff, Checkpoint, Deterministic verification, Verification phase, Shared deliverable, and Verification gate script. There is no entry for an operator-declared cross-phase invariant. The tension is in the vocabulary itself — the framework has not named the artifact class, which makes documentation, hooks, and verifier subroutines all unable to refer to it consistently.
