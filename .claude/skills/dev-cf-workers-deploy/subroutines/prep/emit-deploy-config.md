---
name: emit-deploy-config
parent_skill: dev-cf-workers-deploy
inputs:
  required:
  - key: deploy_action
    type: enum
    values:
    - prep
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
    description: Prep-only; repo-relative path of the workspace artifact root, default
      `/`.
  - key: liveness_routes
    type: array
    description: Prep-only routes that must return HTML 200 for bring-up and go-live;
      defaults to `/`.
  - key: build_env
    type: array
    description: Prep-only environment variable names whose values are read from the
      environment at bring-up and confirmed EmDash go-live and stored as secrets
      on the Workers Builds triggers; `SITE` and `BUN_VERSION` are reserved and
      a missing value halts `MISSING_ENV`.
  - key: dist_root
    type: path
    description: Published build root whose `_headers` must equal
      `project_root/public/_headers` byte for byte on static prep; a miss halts
      `HEADERS_STALE` naming both paths; prep writes nothing.
  - key: runtime
    type: enum
    values:
    - static
    - emdash
    description: Prep-only runtime profile; `static` default unchanged, `emdash`
      selects the CMS profile.
  - key: emdash_placement
    type: object
    description: "Prep-only Worker placement; `{mode: smart}` Smart Placement
      near D1. Required when `runtime: emdash`."
  - key: emdash_alert_inbox
    type: string
    description: "Prep-only per-project alert inbox. Required when `runtime: emdash`."
  - key: emdash_location
    type: enum
    values:
    - wnam
    - enam
    - weur
    - eeur
    - apac
    - oc
    description: "Prep-only D1 location hint recorded as `worker.emdash.location`. Required
      when bring-up must create the D1 database; reuse needs none."
  variants:
  - when:
      deploy_action: prep
    required:
    - key: project_root
      type: path
      path_class: workspace-artifact-root
      description: Local build root where wrangler.jsonc is written and where the built pages are read from.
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
      description: Workers Builds command; prep resolves it to a package script that
        invokes astro build.
    - key: output_dir
      type: string
      description: "Cloudflare Workers Builds static-assets directory counted from the connected
        repo clone root, including repo_subdirectory when it is not `/` (for `repo_subdirectory: website`,
        `output_dir: website/dist`); prep emits wrangler assets.directory relative to repo_subdirectory."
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
---

# Emit Deploy Config

Run `scripts/run-prep.ts` for production behavior.

## Procedure

1. Prove that `project_root` (the workspace artifact root) contains the byte-exact sitemap finalizer/config pair and that `build_command` resolves to a package script invoking `astro build`. When every HTML page under the already-built `output_dir` carries a robots `noindex` meta, the finalizer-pair check is skipped with reason `all_noindex` (the `astro build` script check still runs). Prep does not build the site: without a local `output_dir` there is no skip and the pair check applies, so run the build before prep.
2. For `runtime: static` with `dist_root`, require `<dist_root>/_headers` and `<project_root>/public/_headers` to both exist and be byte-equal; otherwise halt `HEADERS_STALE` naming both paths and which side is missing or different. Prep never writes `public/_headers`, and no `dist_root` means no check. Under `runtime: emdash` the check is skipped.
3. Read the existing project deploy config. Treat only `ENOENT` as greenfield. For an existing artifact, require every manifest region whose presence policy is `required`, omit absent optional regions, and validate every present owned region against its schema fragment.
4. Halt before installing the review wrapper when the existing YAML or any owned region is malformed.
5. Merge the validated downstream-owned projection into a fresh producer baseline without mutating either input.
6. Install the review wrapper, derive the preview-safe Wrangler config, and validate the complete current project config before either target config write.
7. Write `wrangler.jsonc`, then atomically replace `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` through the schema-validating YAML writer. deploy.yaml is machine-written: prep and later deploy actions rewrite the file whole, comments are not kept, and notes belong in workspace docs under `.spec/workspaces/<workspace>/`.

The Phase A Wrangler config contains no `routes`, `custom_domains`, or `workers_dev` keys.

Under `runtime: emdash`, prep skips the finalizer and wrapper and renders no config, writes `worker.runtime: emdash`, and turns a preserved `review.mode` to `off`.
