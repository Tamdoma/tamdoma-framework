# How is an empty park represented and validated?

## Question
Add `empty` as a third `parked_handoff_role` value with `next_phase_handoff_path` and `next_phase_handoff_digest` required only for the other two roles, under a schema bump, with the parking skill validating its own written artifact before `DONE`, and the gate letting a valid `empty` park through while staying fail-closed on invalid artifacts?

### Carries
- The armed/re-entry discriminator already shipped (`parked_handoff_role`, commit f319e7b7f). The report's "coordinate with the park-shape issue" is satisfied by extending that enum.
- Report constraints: do not weaken fail-closed for unreadable or invalid artifacts.

## Findings
See ../slots/map-merged.md F2, F3, F4.
- (both) Nullable fields without a role value leave consumers guessing; `predicateParkedHandoffRole` reads the handoff before checking the role.
- (A) `admin-create-resume-state` Step 2.2 halts `MISSING_NEXT_HANDOFF_CANDIDATE` on an empty path, so the skill must accept an absent path when role is `empty`.
- (both) Validation of the written artifact belongs in the skill's Step 3; no hook intercepts the write today.
- (both) Embargo scope stays blanket for invalid artifacts; a valid `empty` park has nothing to embargo.
- (both) `next_phase_dispatch_cue` stays required for `empty`.

## Resolution
Operator 2026-09-12: "2a" (after two explanations). Add `empty` as a third `parked_handoff_role` value under a schema bump; `next_phase_handoff_path` and `next_phase_handoff_digest` required only for `armed_gate` and `reentry_reference`; `next_phase_dispatch_cue` stays required; the parking skill accepts an absent path for `empty` and validates the artifact it writes before `DONE`; the gate lets a valid `empty` park dispatch and stays fail-closed on invalid artifacts; refusals name the park artifact and the shape. Reason: one discriminator matching what shipped, and creation-time failure in front of the operator. Foreclosed: nullable fields without a role value; narrowing the embargo per dispatch.
