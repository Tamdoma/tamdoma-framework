---
_schema_version: "1.0.0"
status: provisional
source_inputs:
  - ".spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/angle-options.md"
handoff_notes: "Provisional enriched working copy for 02p reconciliation; write only after checkpoint approval."
client_slug: "<FILL: client-slug>"
run_id: "<FILL: run-id>"
produced_by_phase: "05s-pr-angle-checkpoint"
---

# Selected Angle

## Operator Approval

- Checkpoint phase: pr-angle-review
- Approval reference: /.spec/orchestrator/checkpoints.md
- Approval outcome: <FILL: approved | approved with annotation>
- Preserved operator constraints: <FILL: exact operator wording when useful>

## Selected Claim

<FILL: selected campaign angle and claim boundary>

## Angle Type

<FILL: ranking | contrast | risk | trend | forecast | access gap | seasonal>

## Research Inputs For 06s

- Primary data sources: <FILL: source list>
- Calculation or proxy needs: <FILL: method needs>
- Claim boundaries: <FILL: limits and exclusions>
- Media-hook rationale: <FILL: journalist fit and why-now>

## Rejected Alternatives

<FILL: alternatives rejected and the reason each was not chosen>

## Research Handoff Boundary

Research may start from this artifact only after operator approval is recorded through the existing checkpoint gate. Final press release, research article, and journalist pitch drafting remain out of scope for this phase.

## 02p Reconciliation

The operator-approval fields, exact-constraint field, and research handoff boundary are provisional additions for `02p-pr-artifact-contracts`. This leaf does not commit the enriched shape into `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`.
