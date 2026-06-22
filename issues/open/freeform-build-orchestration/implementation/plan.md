# Implementation Brief

Issue root: `issues/open/freeform-build-orchestration/`
Status: Pending planning approval. This brief is a seed; it is finalized only after `planning/plan.md` is synthesized and the operator approves advancing to implementation planning.

## Inherited Intent Snapshot

- **Requested change**: Register an activatable, blueprint-less `apps` named workspace so custom client apps live at `apps/<app-name>/`, are built through the root `issues/` lifecycle, and can consume `.spec/shared/deliverables/`.
- **Execution outcome sought**: `.claude/workspaces/apps/manifest.yaml` plus the minimal registration/documentation that makes `apps` a recognized, activatable workspace and `framework:verify` green.
- **Why this implementation matters now**: First consumers are `tamdoma.ai` and a future subdomain client portal; the operator wants apps to be a first-class part of the client project without inventing new orchestration.
- **Constraints and exclusions**: No new orchestration mode, no mini-blueprint change, no new skills, no skill-delegation/recommendation, no promotion from apps, no blueprints in the workspace.
- **Complexity posture**: Prefer the lowest net complexity change. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The core deliverable is one manifest plus required registration/docs.
- **Execution trigger**: Implementation begins once the issue reaches `I-ready` after planning synthesis and implementation planning.

## Implementation Scope

Pending planning approval. Provisionally: author `.claude/workspaces/apps/manifest.yaml`; resolve and apply any required index/registration (`reference-index.md` row) and convention documentation; verify `framework:verify` passes.

## Non-Goals

Carried from `planning/plan.md`: no orchestration mode, mini-blueprint change, new skills, skill-delegation/recommendation, promotion-from-apps, or blueprints; no change to `dev-build-astro` or the `website` workspace; not building `tamdoma.ai` or the portal.

## Deliverables

Pending planning approval. Provisionally: the manifest, required documentation/index edits, and a green `framework:verify`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval. Known watch items inherited from planning: whether `framework:verify` requires a blueprint or a `reference-index.md` row for the new package (planning OQ1/OQ2).

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending — populated during the check phase if fixes are required.

## Regression Checklist

Pending planning approval. Provisionally: `framework:verify` green; existing workspaces still resolve; no duplicate-slug/blueprint conflict; no change to the issues lifecycle scripts or `dev-build-astro`.

## Rollout Notes

Pending planning approval. Low risk: additive workspace package; no runtime behavior change to existing workspaces.

## Done Means

Pending planning approval. Provisionally: the `apps` workspace is registered, activatable, documented, and `framework:verify` is green.

## Addendum Log

- 2026-06-22 — Implementation seed created during seed import. Awaiting planning synthesis and approval before this brief is finalized.
