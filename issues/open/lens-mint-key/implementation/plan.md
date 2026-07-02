# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Framework-native Lens project-key mint (and guarded rotate, ceiling permitting) via a new runner command consuming `LENS_PARTNER_API_KEY_PROD` + `LENS_PROJECT_ID_PROD`.
- Execution outcome sought: One command bootstraps the project key with reveal-once plaintext on stdout only; manual `.env` paste by the operator; rotation write-guarded or honestly descoped.
- Why this implementation matters now: The project-key bootstrap is the last manual `curl`-against-production step in the Lens integration.
- Constraints and exclusions: Lens integration plus the minimal generic runner seam only; no plaintext in artifacts, logs, or committed files; prod-only; no partner management or project CRUD.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Pending — planning phase not yet synthesized or approved.

## Implementation Scope

To be written from the approved planning synthesis in `planning/plan.md`.

## Non-Goals

Inherited from `planning/plan.md` Non-Goals; refine at implementation planning.

## Deliverables

Pending implementation consult.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending implementation consult. Known inherited risk: the live partner-ceiling Step 0 gates the rotate scope and can halt the issue entirely.

## Ordered Execution Structure

Step 0 is fixed by operator lock: live partner-ceiling verification inside the issue worktree before any other step (see `planning/plan.md` Operator-Locked Decisions). Remaining steps pending implementation consult.

## Review Addendum

Pending.

## Regression Checklist

Pending implementation consult. Known inherited floor: all four existing Lens commands behaviorally untouched; typecheck, `lens.test.ts`, `runner.test.ts`, `integrations:verify`, `verify-secret-env-index` pass.

## Rollout Notes

Pending.

## Done Means

Inherited from `planning/plan.md` Done Means.

## Grounding Anchors

To be populated during the implementation grounding pass.

## Doc/Code Tensions

To be populated during the implementation grounding pass.

## Addendum Log

- 2026-07-02: Scaffold created at issue import; awaiting planning approval.
