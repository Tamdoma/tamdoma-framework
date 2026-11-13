---
name: go-live
parent_skill: dev-cf-workers-deploy
inputs:
  required:
  - key: deploy_action
    type: enum
    values:
    - go_live
    description: Deployment action to execute. Required; no default.
  optional:
  - key: dry_run
    type: boolean
    description: Write shaped evidence without external mutation.
  - key: approved_redirect_map_path
    type: path
    description: Frozen approved redirect map; when present a confirmed go-live probes every emitted old-URL form and host form after domain readiness.
  - key: existing_url_inventory_path
    type: path
    description: Canonical old-site URL inventory accompanying the approved redirect map.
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

Run `scripts/run-go-live.ts` for the full production domain pipeline. This phase is operator-invoked, requires cutover confirmation, and remains blocked until the config-sync durability model is settled; the config-sync smoke gate runs at `validation/preflight` in every mode (dry run, unconfirmed, confirmed) before any external call.

A confirmed static-runtime cutover of the website workspace runs the form-delivery check over the configured build output immediately after the unconfirmed/dry-run evidence return and before review-off and DNS mutation: a missing or empty build output halts `FORM_DELIVERY_DIST_MISSING`, and any reported finding halts `FORM_DELIVERY_FAILED`.

A confirmed cutover fetches each liveness route on the canonical host and requires the served `Content-Security-Policy` to equal the published build identity's `csp.header` in `<project_root>/.build-published.json`, or under `worker.runtime: emdash` the committed `<project_root>/src/emdash/csp-policy.json` `header`; a mismatch halts `GO_LIVE_CSP_MISMATCH` and a missing or unusable policy halts `GO_LIVE_CSP_IDENTITY_MISSING` at `validation/preflight` in every mode alongside smoke.

When `approved_redirect_map_path` is present a confirmed go-live probes every emitted old-URL form and host form after domain readiness and halts `OLD_URL_CHECK_FAILED` naming each failing URL; evidence records `old_url_check` (`run`/`not requested`/`skipped (dry run)`/`skipped (cutover not confirmed)`) and the verdict, join-mode go-live records `not run (join mode)`, and the way forward after the halt is decisions, emit, rebuild, redeploy, then the standalone command named in `redirect-continuity`.
