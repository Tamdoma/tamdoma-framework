# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Retype `output_dir` and `root_directory` in the `dev-cf-workers-deploy` `prep` manifest from `type: path` to `type: string` so the skill's documented Cloudflare values validate and dispatch.
- **Execution outcome sought:** Prep handoff with `root_directory: "/"`, `output_dir: "dist"` validates; all genuinely-local `type: path` guards unchanged; regression coverage in place.
- **Why this implementation matters now:** Consumers are hard-blocked at `deployment-prep`; the canonical spawn lane cannot dispatch the phase at all.
- **Constraints and exclusions:** No relaxation of the generic `type: path` check; no `project_root` change; no fabricated local folders; no consumer-app remediation.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Pending planning synthesis approval and implementation synthesis.

## Implementation Scope

To be written from the approved planning synthesis.

## Non-Goals

To be written from the approved planning synthesis.

## Deliverables

To be written from the approved planning synthesis.

## Risks

To be written from the approved planning synthesis.

## Ordered Execution Structure

To be written from the approved planning synthesis.

## Review Addendum

Pending.

## Regression Checklist

To be written from the approved planning synthesis.

## Rollout Notes

To be written from the approved planning synthesis.

## Done Means

To be written from the approved planning synthesis.

## Addendum Log

- Scaffolded at import from portable seed `issues/open/deploy-descriptor-path.md`.
