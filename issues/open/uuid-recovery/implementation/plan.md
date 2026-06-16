# Implementation Brief — uuid-recovery

Seed: `issues/uuid-recovery.md`
Inherited planning brief: `issues/open/uuid-recovery/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: To be confirmed at implementation planning from the approved planning decision.
- **Execution outcome sought**: `bring_up` records each Cloudflare resource identity to `deploy.yaml` (and an explicit recovery record on failure) the moment it is created; re-run reuses recorded triggers instead of POSTing duplicates.
- **Why this implementation matters now**: The strand-and-duplicate crash window is the default outcome for index-less landing packages; recovery currently depends on manual dashboard archaeology.
- **Constraints and exclusions**: No deploy gate weakened (first build must reach success before liveness); secret/token redaction unchanged; wiring-only scope.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Populated after planning synthesis is approved and the issue advances to implementation planning.

## Implementation Scope

Pending — derived from the approved planning decision. Expected surfaces: `deploy-core.ts` `runBringUp`, `contracts.ts` `ProjectDeployConfig.builds`, `project-deploy.schema.json` `builds` block, the `writeFailure`/`DeployError` artifact path, and the skill's verification harness.

## Non-Goals

Pending — inherits the planning brief's non-goals (liveness ordering, repo provisioning, schema drift, go-live, prep re-run).

## Deliverables

Pending implementation planning.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending implementation planning.

## Ordered Execution Structure

Pending implementation planning.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending implementation planning.

## Rollout Notes

Pending implementation planning.

## Done Means

Pending implementation planning.

## Addendum Log

- 2026-06-16 — Placeholder implementation brief created during issue import from `issues/uuid-recovery.md`. Awaiting planning approval before implementation positions are written.
