---
name: phases/review-deploy
parent_skill: dev-cf-workers-deploy
version: "1.0.0"
description: Enable or refresh built-site Lens review through the source-build pipeline.
inputs:
  required:
    - key: deploy_action
      type: enum
      values:
        - review_deploy
      description: "Deployment action to execute. Required; no default."
    - key: project_root
      type: path
      path_class: workspace-artifact-root
      description: "Project repository root."
    - key: project_config_path
      type: path
      description: "Project deploy config."
    - key: registry_path
      type: path
      description: "Shared deploy account registry."
    - key: affected_files
      type: array
      description: "Exact Astro source files changed by the review fix round."
outputs:
  - key: review_deploy_evidence
    type: path
    description: "Successful source commit, build, and widget probe evidence."
---

# Phase: Review Deploy

Run `scripts/run-review-deploy.ts` for the current handoff. This phase is enable/refresh only: it installs no alternate disable action. Immediately after the project config is read and before remote resolution, the review-on config render and any further writes, a non-dry-run review deploy of the website workspace on a static runtime runs the form-delivery check over the configured build output: a missing or empty build output halts `FORM_DELIVERY_DIST_MISSING`, and any reported finding halts `FORM_DELIVERY_FAILED`. Worker-first review routing is a pre-write producer-side precondition of the blocking exact-file commit scope, remote production-commit equality before build trigger, build success, and a final eligible-HTML probe at the requested staging origin proving exactly-once runtime/widget placement plus effective CSP permission for every required Lens request kind. Repeated rounds rerun the same action idempotently. Review-off belongs exclusively to confirmed `phases/go-live` before DNS mutation. Uploads are unavailable while review mode is on; the workers.dev host accepts uploads outside review only for test submissions, and a real lead's uploaded files must be saved by the operator before go-live turns workers.dev off.
