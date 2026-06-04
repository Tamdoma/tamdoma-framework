# Enriched Field Diff Proposal

Owner gate: `02p-pr-artifact-contracts` or explicit operator sanction.
Source leaf: `05s-pr-angle-checkpoint`
Status: provisional proposal, not applied to live runtime-pack umbrella files.

## angle-options.md

Proposed additions beyond the live skeletal template:

- Completion evidence: ChatGPT conversation URL, browser-run evidence path, and no-stop confirmation.
- Per-option working headline and one-sentence concept.
- Phase 7 virality score from ChatGPT, consumed without local recomputation.
- Crowding-risk / why-not-generic note.
- Expected data sources and calculation/proxy needs.
- Client-fit and media-hook rationale.
- Angle-type label: ranking, contrast, risk, trend, forecast, access gap, or seasonal.
- Estimated difficulty.
- Likely journalist category.
- Rejected directions.

## selected-angle.md

Proposed additions beyond the live skeletal template:

- Operator approval reference to `/.spec/orchestrator/checkpoints.md`.
- Approval outcome: approved or approved with annotation.
- Preserved operator constraints captured verbatim where useful.
- Angle type.
- Controlling research inputs for `06s-pr-research-build`.
- Research handoff boundary forbidding final drafting in this phase.

## PCC-DLPR-003 Proposal

Record the downstream handoff payload as a `02p` reconciliation item:

- `source_artifact = selected-angle.md`
- Required handoff inputs: `angle_options_path`, `selected_angle_path`, `checkpoint_approval_log_path`, `ideation_evidence_path`
- Required verification: all four keys listed in `verified_inputs`

## Placement Proposal

- Browser-run raw evidence remains under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- Campaign decision artifacts remain under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- The enriched templates become canonical only after `02p` accepts or the operator explicitly sanctions the umbrella write.
