---
name: go-live
parent_skill: dev-cf-workers-deploy
inputs:
  required:
  - key: deploy_action
    type: enum
    values:
    - prep
    - bring_up
    - review_deploy
    - go_live
    description: Deployment action to execute. Required; no default.
  optional:
  - key: dry_run
    type: boolean
    description: Write shaped evidence without external mutation.
  variants:
  - when:
      deploy_action: go_live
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
    - key: confirm_cutover
      type: boolean
      description: Explicit operator confirmation for DNS/domain mutation.
---

# Go Live

Run `scripts/run-go-live.ts` for the full production domain pipeline. This phase is operator-invoked, requires cutover confirmation, and remains blocked until the config-sync durability model is settled.

A confirmed cutover fetches each liveness route on the canonical host and requires the served `Content-Security-Policy` to equal the published build identity's `csp.header` in `<project_root>/.build-published.json`; a mismatch halts `GO_LIVE_CSP_MISMATCH` and an absent identity halts `GO_LIVE_CSP_IDENTITY_MISSING`.
