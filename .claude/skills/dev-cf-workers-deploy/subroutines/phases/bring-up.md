---
name: bring-up
parent_skill: dev-cf-workers-deploy
inputs:
  required:
  - key: deploy_action
    type: enum
    values:
    - bring_up
    description: Deployment action to execute. Required; no default.
  optional:
  - key: dry_run
    type: boolean
    description: Write shaped evidence without external mutation.
  variants:
  - when:
      deploy_action: bring_up
    required:
    - key: project_root
      type: path
      path_class: workspace-artifact-root
      description: Repository root containing wrangler.jsonc.
    - key: project_config_path
      type: path
      description: Project deploy config emitted by prep.
    - key: registry_path
      type: path
      description: Shared deploy accounts registry.
---

# Bring Up

Run `scripts/run-bring-up.ts` for the full Phase A pipeline: preflight, Worker establish, Builds wiring, first build poll, and `workers.dev` liveness. This phase produces the preview URL for downstream analytics handoff. Under `runtime: emdash`, the project root may gain `wrangler.jsonc` mid-run.

After the emdash branch returns and before the pinned-Wrangler assertion, a non-dry-run bring-up of the website workspace runs the form-delivery check over the configured build output: a missing or empty build output halts `FORM_DELIVERY_DIST_MISSING`, and any reported finding halts `FORM_DELIVERY_FAILED` before any Wrangler or remote call.
