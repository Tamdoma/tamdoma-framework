# Operator Checkpoint Runbook

Phase: `pr-angle-review`
Gate: existing post-phase `checkpoint_gate`
Approval log: `/.spec/orchestrator/checkpoints.md`

## Inputs

- Completed ChatGPT Phase 7 scored shortlist.
- Browser evidence with the conversation URL and final response state.
- Provisional `angle-options.md` working copy with at least three options.

## Approve

When the operator approves one option without changing the subject, write `selected-angle.md` from the approved option. Preserve the approved subject, working headline, angle type, controlling research inputs, rejected alternatives, and checkpoint approval reference.

## Approve With Constraint

Classify the operator wording before writing approval.

Annotation: the operator keeps the subject and adds a research constraint. Record the exact wording verbatim in `selected-angle.md` and continue through approval.

Re-angle: the operator rejects the framing or asks for a different subject. Treat this as request-changes, keep the gate uncleared, re-prompt ChatGPT for more ideas, and do not write a research-ready `selected-angle.md` yet.

## More Ideas

If the operator asks for more ideas, append to the existing browser evidence and update the provisional `angle-options.md`. Do not restart the run, discard prior options, or advance to research. Record the stated reason when the operator gives one.

## Boundaries

- Do not create a custom approval artifact or daemon.
- Do not click the ChatGPT stop-generating control during active generation.
- Do not run research, calculations, press release drafting, article drafting, or journalist pitch drafting in this phase.
- Downstream `pr-research-build` must carry `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, and `ideation_evidence_path` in `verified_inputs`.
