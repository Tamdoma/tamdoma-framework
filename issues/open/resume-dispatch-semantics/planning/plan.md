# Planning Brief

Seed: `issues/open/resume-dispatch-semantics.md`
Issue root: `issues/open/resume-dispatch-semantics/`

## User Intent Snapshot

- Requested change: Make the Workspace Resume State contract represent both legitimate park shapes — the armed-but-unconfirmed handoff gate and the already-ran re-entry reference — so a park taken at an open ◆ operator checkpoint after a completed worker run can be created honestly and resumed without manual `workflow_state` surgery.
- Outcome sought: After the documented resume protocol (digest verification, operator chat authorization, checkpoint re-presentation), canonical spawn-lane dispatch works again; the gate still fail-closes on stale/malformed artifacts, digest mismatches, and any re-dispatch of a `reentry_reference` handoff.
- Why this matters now: Production usage has needed the second park shape at least twice; each time the operator had to hand-author a resume-state artifact that then failed the gate it was written for, ending in manual unpark.
- Constraints and exclusions: Do not weaken checkpoint dominance or typed-PROCEED requirements for armed gates; keep fail-closed posture for unreadable/schema-invalid artifacts; the exposing session's manual unpark is done and out of scope; the slash-command/handoff-lane invocation defect and Task→Agent rename cleanup are separate issues.
- Decision trigger: The four material forks (embargo scope, schema version posture, shape declaration, re-dispatch key) are operator-settled per the grill pass below; planning consultants refine mechanics within those rulings, not the rulings themselves.

## Observed Symptom

With `workflow_state: awaiting_operator_resume` set, a canonical spawn-lane (Agent) dispatch was refused at PreToolUse with `[BLOCK][resume-dispatch] predicate=parked_handoff_not_proceeding reason=parked handoff user_confirmation.proceed must be false`. The parked handoff correctly carried `user_confirmation.proceed: true` because it had already run to completion under consumed typed authority and was recorded in `resume-state.md` explicitly as an already-ran re-entry reference. No predicate can pass for this park shape; the only way forward was manual unpark (`workflow_state: active` plus resume-state consumption) before any dispatch — including dispatch unrelated to the parked phase.

## Expected Behavior

The resume gate accepts both park shapes:

1. **Armed-but-unconfirmed park** (`proceed: false`): current behavior, regression-locked — resume re-arms the gate and fresh typed authority is required before that handoff dispatches.
2. **Re-entry-reference park** (`proceed: true` as provenance): the phase's worker run already completed under consumed typed authority; the open item is an operator checkpoint ruling. Resume follows the documented protocol, then dispatch is permitted — without demanding the historically false claim `proceed: false`; re-dispatch of that specific handoff remains forbidden.

Additionally, per the operator's embargo ruling: after a `reentry_reference` park passes the resume protocol, all canonical-lane dispatch is permitted except re-dispatch of the recorded parked handoff; `armed_gate` parks keep today's full workspace-wide embargo unchanged.

## Scope

- `.claude/schemas/resume-state.schema.yaml` — new discriminator field and version bump posture.
- `.claude/hooks/validation/freshness-predicates.ts` — branch `predicateParkedHandoffNotProceeding` (and the `evaluateResumeReadiness` chain) on the park shape.
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateResumeDispatch`) — embargo scope and the re-dispatch prohibition for `reentry_reference` handoffs.
- `.claude/skills/admin-create-resume-state/SKILL.md` — Step 2 validation accepts and stamps both shapes.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — runbook documents when each shape applies at park and at verify.
- `.claude/hooks/tests/test-resume-state-contract.ts` — freshness tests cover both shapes.
- Adjacent doc rows: `.claude/docs/reference-index.md` entries for the touched surfaces; `resume-round-trip-example.md` if the protocol wording changes.

## Non-Goals

- No change to checkpoint dominance, typed-PROCEED semantics, or the spawn authorization ledger in `invoke-contract.md` Step 4.
- No removal of fail-closed behavior for unreadable, schema-invalid, or digest-mismatched artifacts.
- No fix for the slash-command/handoff-lane invocation defect or the Task→Agent rename cleanup (tracked separately).
- No retroactive migration tooling: the additive 1.x posture keeps existing artifacts valid, so none is needed.
- No breaking `_schema_version` bump and no mandatory discriminator on existing artifacts.
- No embargo narrowing for `armed_gate` parks — their full workspace-wide embargo is a preserved behavior, not a target.
- No inference of park shape from handoff contents at creation time.

## Deliverables

- Two-shape resume-state contract (schema + predicates + skill + runbook) sharing one vocabulary.
- Decided and encoded embargo scope for `awaiting_operator_resume`.
- Regression-locked armed-gate behavior plus new re-entry-reference coverage in the freshness test suite.

## Inputs Reviewed

- Seed report `issues/open/resume-dispatch-semantics.md` (also lifecycle `seed_path`).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `predicateParkedHandoffNotProceeding` fails unconditionally unless `user_confirmation.proceed === false` (`freshness-predicates.ts:250-266`); it runs inside `evaluateResumeReadiness`'s fixed predicate chain, so no park shape with `proceed: true` can ever pass.
- `validateResumeDispatch` (`validate-orchestrator-work.ts:350-384`) blocks every Agent dispatch while `workflow_state: awaiting_operator_resume` unless readiness passes; the sole hard-coded exception is `skillName === 'admin-create-resume-state'`. The embargo is workspace-global, not phase-scoped.
- `admin-create-resume-state` Step 2.4 validates `user_confirmation.proceed: false` and HALTs `INVALID_HANDOFF` on "already proceeding" — the honest re-entry park is unrepresentable at creation time.
- `compact-boundary-resume.md` mandates `proceed: false` at park (Park step 2) and at verify (Resume step 4).
- `resume-state.schema.yaml` v1.0.0 carries no discriminator; `_schema_version` is a closed enum `["1.0.0"]`, so a new field implies a deliberate version decision (validator is strict per `validate-yaml-frontmatter.ts` index row).
- `invoke-contract.md` Step 4 already declares `user_confirmation.proceed` "optional compatibility metadata, not an authorization channel" — the resume gate is the one surface still treating it as authorization-critical.
- The seed's `pretool-task.ts` anchor does not exist; the live dispatch gate is `pretool-agent.ts:37-43`.

## Recommended Direction

Introduce the explicit park-shape discriminator `parked_handoff_role: armed_gate | reentry_reference` in the resume-state contract and branch the freshness predicate on it: `armed_gate` keeps the existing `proceed: false` requirement and today's full dispatch embargo; `reentry_reference` verifies digest match and consumed-authorization provenance, then permits dispatch while forbidding re-dispatch of the recorded handoff, matched by resolved `next_phase_handoff_path` or content digest equal to `next_phase_handoff_digest`. The schema change is additive under 1.x: `parked_handoff_role` is optional, absence means `armed_gate`, and the `_schema_version` enum widens to accept `"1.0.0"` and `"1.1.0"` so existing artifacts keep validating and behaving as today. `admin-create-resume-state` takes the park shape as a new explicit input and cross-checks it against the parked handoff (`armed_gate` requires `proceed: false`; `reentry_reference` requires `proceed: true` plus consumed-authorization provenance), HALTing on mismatch — no inference. Update `compact-boundary-resume.md` to document when each shape applies. Keep the gate fail-closed for malformed or digest-mismatched artifacts.

## Decision Framing

All four material forks are operator-settled (grill pass, 2026-07-24); consultants work within these rulings:

- Embargo scope — settled: narrow for `reentry_reference` only (post-protocol dispatch allowed except re-dispatch of the recorded handoff); `armed_gate` keeps the full embargo, regression-locked.
- Schema version posture — settled: additive optional `parked_handoff_role` under 1.x with `armed_gate` default on absence; enum widens to 1.0.0 + 1.1.0; no breaking bump, no migration tooling.
- Shape declaration — settled: explicit skill input cross-checked against the handoff, HALT on mismatch; no silent classification.
- Re-dispatch prohibition key — settled: match by recorded path or content digest, reusing `next_phase_handoff_path` / `next_phase_handoff_digest`; no new id bookkeeping.

Remaining open mechanics for consultants: the exact provenance evidence a `reentry_reference` predicate requires, how the gate extracts a candidate handoff path/content from an attempted Agent spawn for the re-dispatch match, and the precise runbook wording per shape.

## Detailed Checklist

- [ ] Encode `parked_handoff_role: armed_gate | reentry_reference` in `resume-state.schema.yaml` as optional with `armed_gate` default on absence; widen `_schema_version` enum to `["1.0.0", "1.1.0"]` and confirm strict-validator behavior in `validate-yaml-frontmatter.ts`.
- [ ] Specify the `reentry_reference` predicate: digest match plus the exact consumed-authorization provenance evidence required (open mechanic for consultants).
- [ ] Specify the narrowed embargo in `validateResumeDispatch`: `reentry_reference` readiness passes → allow dispatch except spawns whose handoff resolves to the recorded `next_phase_handoff_path` or whose content digest equals `next_phase_handoff_digest`; `armed_gate` keeps today's full embargo.
- [ ] Specify how the gate extracts the candidate handoff path/content from an attempted Agent spawn for the re-dispatch match (open mechanic for consultants).
- [ ] Specify `admin-create-resume-state` changes: new explicit park-shape input; Step 2 cross-checks the declared shape against the handoff (`armed_gate` → `proceed: false`, `reentry_reference` → `proceed: true` + provenance) and HALTs `INVALID_HANDOFF` on mismatch.
- [ ] Specify runbook updates in `compact-boundary-resume.md` for park-time shape selection and resume-time verification per shape.
- [ ] Enumerate regression locks: armed-gate parks behave byte-for-byte as today; stale/malformed/digest-mismatch still hard-block; `admin-create-resume-state` exception unchanged.
- [ ] Enumerate test additions in `test-resume-state-contract.ts` for both shapes and the embargo decision.
- [ ] List documentation rows to update (`reference-index.md`, `resume-round-trip-example.md`, `concepts.md`/`llm-context.md` vocabulary if "park shape" enters the contract).

## Acceptance Criteria

- A park taken at an open checkpoint after a completed worker run can be created without HALT and without falsifying `user_confirmation.proceed`.
- Resume after such a park, following the documented protocol, permits canonical spawn-lane dispatch without manual `workflow_state` surgery.
- The gate still hard-blocks: stale/malformed resume-state, digest mismatch, and any attempt to re-dispatch a handoff recorded as `reentry_reference`.
- The armed-gate park shape behaves exactly as today (regression-locked).
- Schema, skill, runbook, and predicates agree on the same two-shape vocabulary; the freshness tests cover both shapes.

## Done Means

Both park shapes are representable, creatable, and resumable end-to-end under the documented protocol, with the armed-gate path regression-locked and the fail-closed postures intact.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for resume-contract rows (partial read: Skills section page 1 plus grep-targeted resume rows; unrelated sections omitted).
- `.claude/hooks/validation/freshness-predicates.ts` - live predicate chain; `predicateParkedHandoffNotProceeding` and `evaluateResumeReadiness` behavior.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - `validateResumeDispatch` embargo scope and skill exception.
- `.claude/hooks/pretool/pretool-agent.ts` - live dispatch-gate call site (replaces the seed's nonexistent `pretool-task.ts` anchor).
- `.claude/skills/admin-create-resume-state/SKILL.md` - creation-time validation contract (Step 2.4).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - park/resume runbook mandating `proceed: false`.
- `.claude/schemas/resume-state.schema.yaml` - current v1.0.0 frontmatter contract with no discriminator.
- `.claude/workflow/orchestrator/invoke-contract.md` - Step 4 "optional compatibility metadata" language.
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for issue-state creation.

## Doc/Code Tensions

- Confirmed: `freshness-predicates.ts` `predicateParkedHandoffNotProceeding` requires `proceed === false` unconditionally, matching the seed's claim of an unpassable predicate for re-entry parks.
- Confirmed: `admin-create-resume-state` Step 2.4 HALTs `INVALID_HANDOFF` on `proceed: true`, so the honest re-entry artifact is unrepresentable at creation time.
- Confirmed divergence: `invoke-contract.md` Step 4 calls `user_confirmation.proceed` "optional compatibility metadata, not an authorization channel," while the resume gate treats it as the authorization-critical freshness field.
- Diverged: the seed's grounding anchor `.claude/hooks/pretool/pretool-task.ts` does not exist; the live call site is `pretool-agent.ts:37-43` (consistent with the Task→Agent rename tracked in a separate issue).
- Confirmed: the seed's "re-entry reference" / "armed-but-unconfirmed" vocabulary has no counterpart in `resume-state.schema.yaml` or the runbook — production practice has outrun the documented contract.

## Addendum Log

- Imported from portable seed `issues/open/resume-dispatch-semantics.md`; grounding anchors re-resolved against live surfaces (one anchor diverged: `pretool-task.ts` → `pretool-agent.ts`).
- Planning grill round 1 (2026-07-24): operator settled embargo scope (narrow for reentry_reference only), schema posture (additive 1.x, armed_gate default), shape declaration (explicit cross-checked input), and re-dispatch key (path + digest).
