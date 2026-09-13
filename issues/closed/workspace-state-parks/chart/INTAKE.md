# Intake: workspace-state-parks

## Scope
Parking a workspace with nothing queued is representable, and writing the Workspace Resume State before compaction is cheap.

Territory only.

## Provenance
- Legacy path: issues/open/empty-park-representability.md
- Legacy path: issues/open/resume-state-retention.md
- Operator: 2026-09-12, "take a look at the rest of the issues and consolidate them"

## Source: issues/open/empty-park-representability.md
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

## Source: issues/open/resume-state-retention.md
# Seeded Issue

## User Intent Snapshot

The operator of a long-running blueprint-governed session asked why creating the Workspace Resume State before each compaction is "one of the most time-consuming tasks ever," whether the cost is systemic to the framework or operator-caused, and whether it warrants an issue. Diagnosis showed the cost is framework-inherent: the resume-state artifact has mandatory complete carry-forward with no retention contract, so park cost grows with total session history.

## Observed Symptom

Each invocation of `admin-create-resume-state` (the park-before-compact skill) takes progressively longer as a session accumulates parks. In a production session with 19 compaction boundaries, the last 12 park workers measured 6.4 → 11.5 minutes each with a clear upward trend, totaling roughly 1.9 hours of worker time over two days. The maintained artifact had grown to 1,543 lines / 189 KB, holding 280 green verdicts, 105 decisions-register entries, 58 carried authorizations, and 24 open items — every one re-read, re-validated, and re-written verbatim at every park.

## Expected Behavior

Park cost should be roughly proportional to the work done since the previous park (the segment delta), not to the total accumulated session history. A session's twentieth park over a quiet hour should cost about the same as its second park, and the live resume-state artifact should stay bounded in size regardless of session length.

## Violated Intent

The compact-boundary design intends parking to be a cheap, safe checkpoint: "Identify the next phase handoff that should be **cheap to dispatch** after resume" (`compact-boundary-resume.md`). The read side honors this intent — resume only re-grounds `judgment` decisions with `touches_boundary: true`, deliberately bounding resume-time work. The write side does not: nothing ever lets a register entry retire, so the checkpoint that is supposed to make long sessions viable becomes the dominant recurring cost of running one.

## Why This Is Systemic

The growth is produced entirely by the interaction of three framework contracts, not by any project-specific behavior:

1. `compact-boundary-resume.md` mandates a park before every compaction (frequency is session-length-driven).
2. `admin-create-resume-state` Step 3 replaces the artifact whole and requires complete registers: `last_green_verdicts`, `decisions_register`, `operator_authorizations_carried_forward`, `open_items_register`, with decision-laundering explicitly forbidden ("Every carried decision must appear in `decisions_register`").
3. `resume-state.schema.yaml` (v1.2.0) defines the register shapes with no retention, archival, bound, or supersession language anywhere.

Any sufficiently long session hits this curve. Per-park cost is O(total session history); cumulative session cost is quadratic in the number of parks. The observing session amplified it (many compacts, many carried decisions) but did not cause it — a frugal operator only reaches the same wall later. The park worker already runs on a mid-tier model, so this is artifact volume, not model tier.

## Broken Systemic Contract

The Workspace Resume State artifact contract requires **complete carry-forward at every park with no retention mechanism**. There is no defined way for a settled decision, a superseded verdict, or a stale authorization to leave the live artifact — not by age, not by supersession, not by explicit archival. Completeness is specified; expiry is not. The result is an append-only history that every park must fully re-verify and re-materialize.

A secondary asymmetry sharpens the defect: orchestrator practice (and the skill's own invoke-handoff pattern) captures each park as a *delta over a named baseline*, but the output contract forces full materialization of all history anyway — delta at input, complete rewrite at output.

## Scope Of The Problem

- The `admin-create-resume-state` skill contract (Step 3 register requirements, whole-artifact replacement).
- `resume-state.schema.yaml` register definitions (no retention fields or archival pointers).
- `compact-boundary-resume.md` park/resume workflow (would need to define how resume treats archived entries).
- The resume freshness predicates and dispatch gate that validate the artifact (`freshness-predicates.ts`, resume-dispatch lane) — any format change must keep these sound.
- The regression suite for resume-state versions and park roles (`test-resume-state-contract.ts`).

Not in scope: any single session's oversized artifact, and any specific project's park cadence.

## Recommended Direction

Introduce a retention contract for the Workspace Resume State, versioned as a schema bump (e.g., 1.3.0). Any one of these shapes fixes the curve; they are ordered by estimated fit:

1. **Archival sidecar (recommended):** entries that are superseded, closed, or older than N parks move to a workspace-scoped `resume-state-archive.md`; the live artifact keeps only active-boundary entries plus archive pointers with digests. Preserves the "never launder a decision" invariant — decisions are relocated with their authority and evidence intact, never summarized away. Resume-side re-grounding rules continue to operate on the live artifact only, which they already effectively do.
2. **Delta-chain format:** the artifact becomes a baseline snapshot plus per-park deltas, materialized only when a resume actually needs full history. Bigger change to the freshness predicates and validators.
3. **Register scoping:** bound `last_green_verdicts` to the active blueprint's phases and `open_items_register` to open items only (closed items archive). Smallest change, but leaves `decisions_register` growth unsolved unless combined with option 1.

Whichever shape is chosen, the park worker's verification burden should scale with the live artifact, and the archive should be integrity-pinned (digest recorded in the live artifact) so the chain of custody survives.

## Acceptance Criteria

- The live resume-state artifact is bounded: its size after park N+1 depends on active/open state and the segment delta, not on N.
- Park worker wall-clock is roughly flat across a session (no monotonic per-park growth attributable to artifact size).
- No carried decision loses its authority classification or evidence; archived entries remain retrievable and digest-pinned.
- Resume-side re-grounding of boundary-touching `judgment` decisions still operates correctly on the live artifact.
- The resume-dispatch freshness predicates and the park-role conditions (`armed_gate` / `reentry_reference`) validate the new format; the regression suite covers the retention/archival behavior and a migration path from 1.2.0 artifacts.

## Constraints And Exclusions

- Excluded: cleanup or manual pruning of any existing session's oversized artifact (local remediation, not the contract fix).
- Excluded: the separately-observed operator-side deviation where an `armed_gate` parked handoff was authored with `user_confirmation.proceed: true` and blocked at dispatch — the framework surfaces were internally consistent there; at most it merits a doc-clarity note, not scope in this issue.
- Constraint: do not weaken the anti-laundering invariant — retention must relocate history, never silently drop or summarize it.
- Constraint: no change to dispatch-gating semantics (intent gates, proceed conditions, digest verification of the parked handoff).

## Sanitized Evidence Summary

- During a long-running blueprint-governed session, each compact-boundary park re-read, schema-validated, and fully re-wrote the entire accumulated resume-state artifact; measured worker durations rose from ~6.5 to ~11.5 minutes as the artifact grew to 189 KB across 19 parks, with ~1.9 hours cumulative park time in two days.
- The skill contract requires all four carry-forward registers complete in every replacement artifact and forbids recording carried decisions anywhere less durable; the schema defines no retention, bound, or archival mechanism for any register (verified by direct inspection).
- The resume (read) path was designed to scale — only boundary-touching judgment decisions are re-grounded — confirming the asymmetry is confined to the write path.
- Orchestrator invoke-handoffs for parks describe themselves as baseline-plus-delta captures, yet the output contract forces full-history materialization every time.

## Grounding Anchors

- `.claude/skills/admin-create-resume-state/SKILL.md`
- `.claude/schemas/resume-state.schema.yaml`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/docs/reference-index.md`
- `.claude/hooks/validation/freshness-predicates.ts`
- `.claude/hooks/pretool/pretool-agent.ts`

## Doc/Code Tensions

- Park invoke-handoff practice frames each park as "captures only the delta since the baseline," while `admin-create-resume-state` Step 3 requires full materialization of all registers in the replaced artifact. Resolved term: the resume-state artifact is a **replacement snapshot**, never a delta; the delta framing is input-side only.
- `compact-boundary-resume.md` promises parks make the next dispatch "cheap," but no contract bounds the park itself; the cheapness promise is honored on the read path (bounded re-grounding) and unhonored on the write path (unbounded rewrite).

## Agent findings
- None yet. Territory reserved 2026-09-12, not drained.
