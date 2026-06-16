# Implementation Brief — consume-schema-drift

Seed: `issues/consume-schema-drift.md`
Phase: `implementation`
Issue root: `issues/open/consume-schema-drift/`

> This brief is a scaffold. It is populated after the planning phase is synthesized and approved (`P-synth → I-draft`). The planning forks A/B/C in `planning/plan.md` must be settled first.

## Inherited Intent Snapshot

- **Requested change**: Inherited from planning — contract-check the deploy prep→consume boundary so misshapen artifacts fail at author/parse time with clear messages.
- **Execution outcome sought**: A skill-local deploy-handoff schema validated in `parseHandoff`, plus regression coverage locking prep's already-valid emit. To be confirmed at planning approval.
- **Why this implementation matters now**: A field run required two mid-run hand-fixes; the fix must move detection upstream to the producing/parsing boundary.
- **Constraints and exclusions**: Backward compatible with valid existing handoffs and `deploy.yaml` files; no operator-reference information dropped; framework handoff validator and orchestrator convention untouched; liveness/Workers-Builds gaps out of scope.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Implementation begins when planning is synthesized, both rebuttal rounds are complete, and the issue is explicitly `I-ready`.

## Implementation Scope

To be finalized from approved planning. Expected: `scripts/deploy-core.ts` (`parseHandoff`), `scripts/libraries/contracts.ts` (source of truth), `data/deploy-handoff.schema.json` (new), `test/deploy-core.test.ts`.

## Non-Goals

Inherited from planning `## Non-Goals` and `## Scope` (out of scope).

## Deliverables

To be finalized from approved planning.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be finalized from approved planning.

## Ordered Execution Structure

To be finalized from approved planning.

## Review Addendum

Pending.

## Regression Checklist

To be finalized from approved planning.

## Rollout Notes

To be finalized from approved planning.

## Done Means

To be finalized from approved planning.

## Grounding Anchors

- Inherited from `planning/plan.md` `## Grounding Anchors` once planning is approved.

## Doc/Code Tensions

None observed during the implementation grounding pass. (Implementation phase not yet started.)

## Addendum Log

- 2026-06-16: Placeholder scaffold created during seed import.
