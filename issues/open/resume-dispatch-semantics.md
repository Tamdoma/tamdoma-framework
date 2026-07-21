# Seeded Issue

## User Intent Snapshot

The operator parked a workspace overnight at an open ◆ operator checkpoint (worker run complete and verified, operator review pending), then returned, gave chat authorization, delivered the checkpoint ruling, and directed a new direct-mode planning round. The operator expected the framework to accept dispatch through the canonical spawn lane after the documented resume protocol was satisfied. Instead the Task dispatch gate hard-blocked every spawn until the orchestrator manually flipped the workspace out of the parked state.

## Observed Symptom

With `workflow_state: awaiting_operator_resume` set, a canonical spawn-lane dispatch (Agent/Task) was refused at PreToolUse with `[BLOCK][resume-dispatch] predicate=parked_handoff_not_proceeding reason=parked handoff user_confirmation.proceed must be false`. The parked handoff carried `user_confirmation.proceed: true` — correctly, because it had ALREADY RUN to completion (typed PROCEED consumed, worker returned SUCCESS) and was recorded in `resume-state.md` explicitly as an "already-ran re-entry reference, not an armed-but-unconfirmed gate." The resume-state artifact itself documented this distinction and predicted the collision ("resume-dispatch vs re-entry park semantics distinction" was already listed there as a framework issue candidate). No predicate exists that can pass for this park shape; the only way forward was manual unpark (set `workflow_state: active`, consume the resume-state) before any dispatch — including dispatch of work entirely unrelated to the parked phase.

## Expected Behavior

The resume gate should accept both legitimate park shapes:

1. **Armed-but-unconfirmed park**: the next-phase handoff is written but not yet confirmed; `proceed: false`; resuming re-arms the gate and requires fresh typed authority before that handoff dispatches. (This is the only shape the current contract models.)
2. **Re-entry-reference park**: the phase's worker run already completed under consumed typed authority; the parked handoff records `proceed: true` as provenance; the open item is an operator checkpoint ruling, not a pending dispatch. Resuming should require the documented protocol (digest verification, operator chat authorization, checkpoint re-presentation) and then permit dispatch — without demanding the historically false claim `proceed: false` on a handoff that already ran.

Additionally, a parked workspace should not necessarily embargo direct-mode dispatch that does not touch the parked blueprint phase; the framework already has precedent for operator-directed direct-mode rounds executing mid-park.

## Violated Intent

The park/resume feature exists so an operator can compact or end a session at any safe boundary and resume later with full fidelity. An open ◆ checkpoint after a completed, verified worker run is one of the most natural safe boundaries in the whole workflow ("review this tomorrow"). The current contract cannot represent that boundary honestly: either the park artifact lies about the handoff (`proceed: false` on a handoff that already consumed typed PROCEED and ran — misrepresenting provenance and inviting re-dispatch of completed work), or it records the truth and permanently fails the freshness gate. Truthful state-keeping and resumability are pitted against each other.

## Why This Is Systemic

The single-park-shape assumption is encoded redundantly across four framework layers, so no local edit fixes it:

- the freshness predicate layer (`parked_handoff_not_proceeding` requires `proceed !== false` → fail, unconditionally),
- the parking skill contract (`admin-create-resume-state` Step 4 validates `user_confirmation.proceed: false` and HALTs `INVALID_HANDOFF` on "already proceeding" — the honest re-entry park is unrepresentable at creation time),
- the resume runbook (`compact-boundary-resume.md` instructs `proceed: false` at park and at verify),
- the resume-state schema layer, which carries no discriminator field distinguishing "armed dispatch gate" from "already-ran re-entry reference."

Meanwhile production usage has already needed the second shape at least twice (two separate overnight/checkpoint parks recorded re-entry references), forcing hand-authored resume-state artifacts that then fail the gate they were written for. The gate also blocks ALL canonical-lane dispatch while parked — including operator-directed direct-mode rounds with their own recorded authority — making the embargo broader than the risk it guards against (accidental re-dispatch of the parked handoff).

## Broken Systemic Contract

The Workspace Resume State contract: "a parked workspace records exactly one next-phase handoff in an armed-but-unconfirmed state (`proceed: false`), and resume freshness is proven by re-checking that flag." The contract conflates two orthogonal facts — *what the parked handoff is* (pending dispatch vs completed provenance) and *whether dispatch is currently authorized* — into a single boolean that cannot express the completed-run-with-open-checkpoint case.

## Scope Of The Problem

- Every park taken at an open operator checkpoint after a completed worker run (a routine boundary in checkpoint-gated blueprints).
- Every resume that must dispatch legitimate new work (checkpoint-feedback rounds, direct-mode mini-blueprint rounds, resume-state refresh helpers other than the one hard-coded exception) while the parked phase remains open.
- The parking skill, the resume runbook, the resume-state schema, the freshness predicates, and the Task-dispatch gate that consumes them.

## Recommended Direction

Introduce an explicit park-shape discriminator in the resume-state contract (e.g. `parked_handoff_role: armed_gate | reentry_reference`) and make the freshness predicate branch on it: `armed_gate` keeps the existing `proceed: false` requirement; `reentry_reference` instead verifies the recorded digest matches the on-disk handoff and that the artifact carries the consumed-authorization provenance, and forbids re-dispatch of that specific handoff id rather than forbidding all dispatch. Update `admin-create-resume-state` to accept and stamp both shapes, and `compact-boundary-resume.md` to document when each applies. Separately decide (and encode) the embargo scope: whether `awaiting_operator_resume` blocks all dispatch or only dispatch of the parked blueprint phase, so authorized direct-mode rounds can run mid-park without a manual unpark. Keep the gate fail-closed for malformed or digest-mismatched artifacts.

## Acceptance Criteria

- A park taken at an open checkpoint after a completed worker run can be created without HALT and without falsifying `user_confirmation.proceed`.
- Resume after such a park, following the documented protocol, permits canonical spawn-lane dispatch without manual `workflow_state` surgery.
- The gate still hard-blocks: stale/malformed resume-state, digest mismatch, and any attempt to re-dispatch a handoff recorded as `reentry_reference`.
- The armed-gate park shape behaves exactly as today (regression-locked).
- Schema, skill, runbook, and predicates agree on the same two-shape vocabulary; the freshness tests cover both shapes.

## Constraints And Exclusions

- Do not weaken checkpoint dominance or typed-PROCEED requirements for armed dispatch gates.
- Do not remove the fail-closed posture for unreadable or schema-invalid resume-state artifacts.
- The manual unpark performed in the exposing session is local remediation, already done, and out of scope.
- The separate slash-command/handoff-lane invocation defect and the Task→Agent rename cleanup are tracked in their own issues, not here.

## Sanitized Evidence Summary

During a routine overnight park at an open operator checkpoint (worker run complete, review pending), the framework's own resume artifact explicitly recorded the parked handoff as an already-ran re-entry reference with consumed typed authority. On resume, the Task-dispatch freshness gate rejected all canonical spawn-lane dispatch because the predicate unconditionally demands `proceed: false`, a value that would have been historically false for that handoff. The workspace could only continue after manual state surgery. The park contract's creation-time validation would equally have refused to create the honest artifact, confirming the missing park shape is a contract gap, not an authoring error.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/hooks/validation/freshness-predicates.ts
- .claude/hooks/validation/validate-orchestrator-work.ts
- .claude/hooks/pretool/pretool-task.ts
- .claude/workflow/orchestrator/compact-boundary-resume.md
- .claude/skills/admin-create-resume-state/SKILL.md
- .claude/workflow/orchestrator/invoke-contract.md

## Doc/Code Tensions

- `compact-boundary-resume.md` and `admin-create-resume-state` Step 4 mandate `user_confirmation.proceed: false` for every park, while `invoke-contract.md` Step 4 states "`user_confirmation.proceed` is optional compatibility metadata, not an authorization channel" — the resume gate nevertheless treats it as the authorization-critical field (confirmed against `freshness-predicates.ts:250-266`, live-diverged by an actual dispatch block).
- The workspace's own resume-state artifact vocabulary ("re-entry reference", "armed-but-unconfirmed") has no counterpart in `resume-state.schema.yaml` or the runbook — production practice has outrun the documented contract (diverged).
