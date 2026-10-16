---
name: resolve-deploy-target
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
  - key: build_poll_budget_seconds
    type: integer
    description: Prep-only first-build poll budget; defaults to 1200 seconds.
  - key: repo_subdirectory
    type: string
    description: Prep-only; repo-relative path of the workspace artifact root, default `/`.
  - key: liveness_routes
    type: array
    description: Prep-only routes that must return HTML 200 for bring-up and go-live; defaults to `/`.
  - key: dist_root
    type: path
    description: Published build root whose `_headers` file ships verbatim into `public/_headers`; absent writes nothing.
  - key: runtime
    type: enum
    values:
    - static
    - emdash
    description: Prep-only runtime profile; `static` default unchanged, `emdash` selects the CMS profile.
  - key: emdash_placement
    type: object
    description: "Prep-only Worker placement; `{mode: smart}` Smart Placement near D1. Required when `runtime: emdash`."
  - key: emdash_alert_inbox
    type: string
    description: "Prep-only per-project alert inbox. Required when `runtime: emdash`."
  variants:
  - when:
      deploy_action: prep
    required:
    - key: project_root
      type: path
      path_class: workspace-artifact-root
      description: Repository root where wrangler.jsonc is written.
    - key: project_config_path
      type: path
      description: .spec/workspaces/<workspace>/infrastructure/deploy.yaml.
    - key: workspace
      type: string
      description: Workspace package name.
    - key: account_label
      type: string
      description: Label from .spec/shared/infrastructure/deploy-accounts.yaml.
    - key: repo_owner
      type: string
      description: GitHub owner.
    - key: repo_name
      type: string
      description: GitHub repository name.
    - key: repo_id
      type: string
      description: GitHub numeric repository id as a string for Workers Builds.
    - key: worker_name
      type: string
      description: Cloudflare Worker name.
    - key: production_branch
      type: string
      description: Branch that triggers production builds.
    - key: compatibility_date
      type: string
      description: Wrangler compatibility date.
    - key: build_command
      type: string
      description: Workers Builds command; prep resolves it to a package script that invokes astro build.
    - key: output_dir
      type: string
      description: "Cloudflare Workers Builds static-assets directory counted from the connected repo clone root, including repo_subdirectory when it is not `/` (for `repo_subdirectory: website`, `output_dir: website/dist`); prep emits wrangler assets.directory relative to repo_subdirectory."
    - key: workers_dev_url
      type: string
      description: Expected workers.dev base URL.
    - key: custom_domains
      type: array
      description: Hostnames to attach during go-live.
    - key: canonical_host
      type: string
      description: Canonical production hostname.
    optional:
    - key: zone_id
      type: string
      description: Cloudflare zone id for go-live DNS and redirect calls; null when the project deploys on workers.dev only with no zone yet.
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
  - when:
      deploy_action: review_deploy
    required:
    - key: project_root
      type: path
      path_class: workspace-artifact-root
      description: Repository root containing the Astro project and wrangler.jsonc.
    - key: project_config_path
      type: path
      description: Project deploy config emitted by prep.
    - key: registry_path
      type: path
      description: Shared deploy accounts registry.
    - key: affected_files
      type: array
      description: Exact project-relative source files produced by the Astro annotation apply round.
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

# Resolve Deploy Target

Validate that the prep handoff names the intended Cloudflare account label, GitHub repository identity, Worker name, project config path, and static output directory. Do not infer missing repository ids or account labels. Return the resolved fields to `prep/emit-deploy-config`. Built headers are skipped under `runtime: emdash`.
