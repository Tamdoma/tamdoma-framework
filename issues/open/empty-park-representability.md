# Seeded Issue

## User Intent Snapshot

An operator parked a workspace at a clean boundary with genuinely nothing queued: the previous work was complete, verified and pushed, and the next step had been identified but deliberately not yet authored. The park recorded that honestly — no next handoff, no digest. On resuming a session later, every attempt to dispatch any work was refused, with an error naming a missing digest field rather than anything about the park. The operator expected a park with nothing queued to be an ordinary, resumable state.

## Observed Symptom

The workspace resume-state schema declares the next-phase handoff path and its digest as required fields, typed as non-nullable strings constrained by patterns. There is no representable value for "no handoff is parked." An honest empty park can therefore only be written as a null path with the digest field omitted entirely, which is schema-invalid on two counts at once.

The invalidity does not surface at park time. It surfaces one or more sessions later, at the first dispatch attempt, as a refusal from the resume-freshness gate. The reported reason names the missing digest field — an artifact-shape complaint that gives no indication the real situation is a park with nothing in it, and that points a reader toward fabricating a digest rather than toward the actual gap.

Because the gate blocks all canonical-lane dispatch while the artifact is invalid, the workspace cannot proceed with *any* work, including work entirely unrelated to whatever was or was not parked.

## Expected Behavior

"Nothing is parked" should be a first-class, representable, resumable state. Parking at a boundary with no queued handoff is a normal and desirable thing to do — it is exactly the state after finishing a body of work and before deciding the next one, which is the most natural place to stop.

A park artifact should be validated when it is written, so that an unrepresentable or malformed park fails at creation, in front of the operator who is parking, rather than silently persisting and failing much later in front of whoever resumes.

When a park legitimately has nothing queued, resuming should permit newly authored, properly authorized work to dispatch without requiring any artifact surgery.

## Violated Intent

Park and resume exist so an operator can stop at any safe boundary and pick up later with full fidelity. The state most worth parking in — work complete, verified, nothing yet decided for next — is precisely the state the contract cannot express. The feature's own best case is its blind spot.

The deferred failure compounds the cost. The park is written by one session and consumed by another, typically across a context clear, so the person who receives the error is the person with the least context about how the artifact was produced. They are handed a low-level schema complaint about a hash, at the moment they are trying to start work, with no signal that the park itself is the subject. The error invites exactly the wrong repair: manufacture a digest, or point the field at some arbitrary handoff, either of which produces a syntactically valid artifact that misrepresents history.

## Why This Is Systemic

The single-shape assumption is encoded redundantly, so no local edit resolves it:

- The resume-state schema lists both the handoff path and its digest as required, with non-nullable string types and format patterns, admitting no empty representation.
- The freshness predicates run park-related checks unconditionally, deriving a filesystem path from the recorded value with no branch for its absence.
- The dispatch gate consumes those predicates as a precondition for *all* canonical-lane spawning, so an unrepresentable park embargoes unrelated work.
- The parking skill and the resume runbook describe recording the parked handoff and digest as a normal step, with no documented path for the empty case.

A closely related defect is already recorded against this same contract: the gate cannot distinguish an armed-but-unconfirmed park from a park whose handoff already ran, and forces the artifact to misstate a confirmation flag. That issue proposes a two-value park-shape discriminator. The empty park is a third shape, absent from both the current contract and that proposal, and it fails through a different mechanism — schema-level unrepresentability rather than predicate-level semantics.

## Broken Systemic Contract

The park contract: "a parked workspace records exactly one next-phase handoff, and resume freshness is proven by re-checking it." The contract treats the parked handoff as an invariant of parking, when it is properly an optional property of a park. Parking is about recording resumable state; queueing the next dispatch is a separate concern that may or may not have been decided at the moment of parking.

## Scope Of The Problem

- Every park taken after completing a body of work and before authoring the next step — the most common clean stopping point.
- Every resume from such a park, where the embargo blocks all dispatch rather than only dispatch of the parked phase.
- The resume-state schema, the freshness predicates, the dispatch gate that consumes them, the parking skill, and the resume runbook, which must agree on the same vocabulary.
- Park-time validation generally, since the absence of a creation-time check is what converts an authoring gap into a deferred, badly-attributed failure.

## Recommended Direction

Extend the park-shape vocabulary to include an explicit empty shape, and make the parked-handoff path and digest conditionally required — mandatory for shapes that reference a handoff, absent for the empty shape. Branch the freshness predicates on the shape: the empty park skips path, digest, and confirmation-flag checks entirely, and permits dispatch of newly authored work under its own fresh authorization, while remaining fail-closed for malformed or unreadable artifacts.

Coordinate this with the existing park-shape issue rather than in isolation: both add cases to the same discriminator, and landing them independently risks two competing vocabularies for one field. A single discriminator covering armed, re-entry-reference, and empty is the coherent shape.

Add validation at park creation so an artifact that cannot satisfy the schema fails in front of the operator who is parking. Reword the resume-gate refusal to name the park artifact and the shape problem rather than only the missing field, so the reader is directed at the park rather than at the hash.

Separately, decide and encode the embargo's scope, so an invalid or empty park does not block work unrelated to the parked phase.

## Acceptance Criteria

- A park with nothing queued can be written, validates at creation time, and resumes without artifact surgery.
- Resuming from an empty park permits newly authored, properly authorized dispatch.
- The gate remains fail-closed for malformed, unreadable, or digest-mismatched artifacts.
- Existing park shapes behave exactly as today (regression-locked).
- A park that cannot satisfy the schema fails at creation, not at the next session's first dispatch.
- Refusal messages name the park artifact and the shape problem, not only the absent field.
- Schema, parking skill, runbook, and predicates share one park-shape vocabulary.

## Constraints And Exclusions

- Do not weaken checkpoint dominance or fresh-authority requirements for armed dispatch gates.
- Do not remove the fail-closed posture for unreadable or schema-invalid artifacts.
- The armed-versus-re-entry park-shape defect is tracked in its own issue; this issue adds the empty shape and should be planned jointly, not merged.
- Hand-repairing the artifact that exposed this is local remediation and out of scope.

## Sanitized Evidence Summary

A park was taken with work complete, verified and pushed, and with the next action identified but deliberately unauthored. The park artifact recorded a null next-handoff path and omitted the digest field, the only available way to state that nothing was queued. Both fields are schema-required non-nullable strings, so the artifact was invalid from the moment it was written, with no error at park time. A later session, resuming after a deliberate context clear, was refused on its first dispatch with a message naming only the missing digest field. Proceeding required authoring a handoff and back-filling both fields — that is, manufacturing the queued-work state the park had truthfully denied — before any work of any kind could be dispatched.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/schemas/resume-state.schema.yaml
- .claude/hooks/validation/freshness-predicates.ts
- .claude/hooks/validation/validate-yaml-frontmatter.ts
- .claude/hooks/pretool/pretool-agent.ts
- .claude/workflow/orchestrator/compact-boundary-resume.md
- .claude/skills/admin-create-resume-state/

## Doc/Code Tensions

- The parking skill is documented as recording the parked next-phase handoff path and digest as a normal step, with no documented behavior for the case where no next handoff has been authored; the schema then makes that case unrepresentable, so the documented workflow has a reachable state its own artifact format cannot express (diverged).
- The resume gate's refusal is emitted as a frontmatter-validation complaint about a missing field, while the operative condition is a park-shape gap; the diagnostic vocabulary and the actual failure mode do not correspond (diverged).
