# Seeded Issue

## User Intent Snapshot

An operator asked to save an in-progress workspace so they could clear context and continue later. The park step, whose entire purpose is to preserve resumable work across that boundary, requires the handoff it parks to declare one dispatch mode — while the dispatch layer refuses that same mode for the kind of work being parked. The park could therefore only be completed by violating one of the two rules. It succeeded only because the worker chose to document the deviation instead of halting, which would have destroyed an operator-directed park over a shape the framework itself mandates.

## Observed Symptom

The park skill validates the handoff it is asked to park and halts as invalid unless that handoff declares blueprint mode.

Separately, the handoff validator refuses a blueprint-mode handoff that names explicit execution targets when the active phase declares no target controller. Work that must name exact targets — any focused, single-purpose continuation rather than a full phase run — therefore cannot be expressed in blueprint mode on such a phase. The only legal shape for it is direct mode.

The two rules do not overlap for that class of work. A handoff that is dispatchable is not parkable, and a handoff that is parkable is not dispatchable. There is no shape satisfying both, so the park of any exact-target continuation is unreachable by construction.

The conflict surfaces only at the moment of parking — that is, at a context boundary, when the operator has already decided to stop and the session is about to end. That is the worst possible moment to discover an unsatisfiable precondition, because the alternative to deviating is losing the very state the park exists to preserve.

## Expected Behavior

If a shape is the only legal way to dispatch a class of work, it must also be a legal thing to park. Parkability and dispatchability should be defined against one vocabulary, so that whatever the dispatch layer accepts, the park step can preserve.

The park step's validation should test what it actually cares about — that the handoff is well-formed, parseable, and not already authorized to proceed — rather than constraining a dimension that belongs to dispatch routing and that the park step does not act on.

No routine boundary operation should force a choice between violating a documented rule and discarding operator-directed work.

## Violated Intent

Park-and-resume exists so an operator can stop at any safe boundary and continue later with full fidelity. Its value is highest for work that is mid-flight and specific — exactly the focused, exact-target continuations the mode conflict excludes. The feature is unavailable precisely where it matters most, which is the same failure shape already recorded against this contract in a sibling issue: the state most worth parking is the state the contract cannot express.

The deeper violation is that the framework issued two mandates that cannot both be honoured, and pushed the resulting contradiction onto whoever hits it. A worker facing an unsatisfiable precondition has only bad options: halt and destroy the park, or proceed and violate a documented assertion. Neither is correct, and the framework offered no third path. Correct behaviour became a judgement call at the exact moment context was about to be lost.

That the park succeeded here depended on the worker recognising the assertion as unsatisfiable rather than merely unmet, and recording the deviation prominently instead of silently. A stricter implementation would have halted and been right by the letter of its contract while destroying the operator's work.

## Why This Is Systemic

The conflict is structural, not a stale line of documentation:

- The park step asserts a mode value as a precondition of parking, though it neither dispatches the handoff nor consumes the routing semantics that mode selects.
- The dispatch validator rejects blueprint mode for exact-target work on phases without a declared target controller, so direct mode is not a stylistic preference but the only legal encoding.
- Neither rule references the other, and no test exercises them together, so a handoff can satisfy each in isolation while satisfying both is impossible.
- Parkability and dispatchability are independently authored properties of the same artifact with no shared vocabulary, so nothing detects that their intersection is empty for a whole class of work.
- The conflict is invisible until the boundary is reached, because parking is the only operation that evaluates both constraints against one artifact.

Any consumer requiring exact-target dispatch on a phase without a declared controller inherits this identically. It is a property of how the two contracts were written, not of any one skill or project.

## Broken Systemic Contract

The contract as relied upon: "any work that can be dispatched can be parked and resumed."

The contract as implemented: "work can be parked only if it declares blueprint mode; some work can be dispatched only if it does not."

The intersection is empty for exact-target continuations. Beneath that sits a general principle the framework broke: two independently-enforced preconditions on one artifact must be jointly satisfiable, and a precondition should constrain only what its enforcing step actually depends on.

## Scope Of The Problem

- Every park of an exact-target continuation on a phase that declares no target controller — the common shape for focused, single-purpose work.
- Every consumer whose only legal dispatch encoding is direct mode.
- The park step's validation, which constrains a routing dimension it does not consume.
- The absence of any joint test over parkability and dispatchability, which is what allowed an empty intersection to ship.
- Boundary operations generally, where an unsatisfiable precondition costs the operator their working state rather than merely an error.

## Recommended Direction

Narrow the park step's validation to what it genuinely requires: a well-formed, parseable handoff that is not already authorized to proceed. Drop the mode assertion, or accept every mode the dispatch layer accepts, so parkability is a superset of dispatchability rather than a conflicting subset.

Define parkability and dispatchability against one shared vocabulary, so an artifact that any dispatch path accepts is by construction preservable. Add a joint test asserting the intersection is non-empty for each supported consumer shape — that test is what would have caught this before it reached an operator.

Where a precondition genuinely cannot be satisfied, boundary operations should degrade toward preserving operator work rather than discarding it, and should say plainly that they did so. Losing state at a context boundary is a strictly worse outcome than recording a documented deviation.

Coordinate with the sibling issue already recorded against this same park contract, which describes a different unrepresentable park shape. Both are cases of the park artifact being unable to express a legitimate state, and landing them independently risks two competing vocabularies for the same field.

## Acceptance Criteria

- An exact-target continuation that the dispatch layer accepts can be parked without violating any documented assertion.
- The park step's validation constrains only properties it actually depends on; a handoff valid for dispatch is valid for parking.
- A joint test asserts that parkable and dispatchable shapes intersect for every supported consumer, and fails if any consumer's intersection is empty.
- No boundary operation can reach a state where the only options are violating a documented rule or discarding operator work.
- Where a deviation is unavoidable, it is recorded in the artifact and surfaced to the operator rather than resolved silently.
- Existing park shapes continue to behave as today, regression-locked.

## Constraints And Exclusions

- Do not relax the check that a parked handoff is unauthorized; that guard is correct and load-bearing, and prevents parking work that is already proceeding.
- Do not weaken the dispatch validator's target-controller rule; it is enforcing a real contract, and the fix belongs on the park side.
- Do not resolve this by requiring operators to hand-edit a handoff's mode before parking; that would make the artifact misstate how the work must actually be dispatched.
- The specific park that surfaced this completed successfully with a recorded deviation; that instance is local remediation and out of scope.
- A separate sibling issue covers a different unrepresentable park shape; plan them jointly, do not merge them.

## Sanitized Evidence Summary

An operator directed a park so they could clear context and continue later. The work parked was a focused, single-purpose continuation naming exact execution targets — the only legal encoding for which is direct mode, because the handoff validator refuses blueprint mode for target-naming handoffs on phases that declare no target controller.

The park step, however, reads the handoff it is asked to park and treats anything other than blueprint mode as invalid, halting. The parked work therefore could not simultaneously satisfy the dispatch layer and the park step: dispatchable meant not parkable, and parkable meant not dispatchable.

The worker recognised the assertion as unsatisfiable rather than merely unmet, completed the park, and recorded the deviation prominently in its report and in the artifact, citing prior precedent for the same combination. Had it instead halted — which the letter of its own contract directed — an operator-directed park would have been destroyed at a context boundary, losing exactly the state the operation exists to preserve, over a shape the framework itself mandates.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/skills/admin-create-resume-state/SKILL.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/schemas/resume-state.schema.yaml
- .claude/workflow/orchestrator/compact-boundary-resume.md
- .claude/workflow/orchestrator/invoke-contract.md

## Doc/Code Tensions

- The park skill's parked-handoff validation requires blueprint mode, while the handoff validator rejects blueprint mode for handoffs naming explicit execution targets on phases that declare no target controller; the two enforced preconditions have an empty intersection for exact-target continuations (diverged).
- The park skill asserts a routing-mode value although it only reads, digests and records the handoff and never dispatches it, so the assertion constrains a dimension the enforcing step does not consume (diverged).
- The compact-boundary runbook presents parking the next-phase handoff as an ordinary step with no documented behaviour for a handoff whose only legal dispatch shape is refused by that step's own validation (diverged).
- The dispatch validator's target-controller rule is internally consistent and correctly enforced; it is the park-side assertion, not this rule, that creates the conflict (confirmed).
