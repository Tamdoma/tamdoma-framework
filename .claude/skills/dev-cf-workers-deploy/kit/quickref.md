# dev-cf-workers-deploy Quick Reference

## Actions

- `prep`: write `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` and preview-safe `wrangler.jsonc`.
- `bring_up`: bootstrap `wrangler deploy`, Workers Builds connection, triggered source build poll, `workers.dev` liveness, and strict served-sitemap verification (skipped with reason `all_noindex` when every HTML page in `output_dir` is robots-noindexed). An upload site also gains its R2 bucket and 30-day lifecycle rule.
- `review_deploy`: commit and push only the rendered config plus declared Astro changes, trigger the source build, and prove exactly-once Lens widget placement plus final effective CSP permission on eligible HTML at the requested staging origin. Review stays the plain Lens config; uploads are unavailable while review mode is on, and the workers.dev host accepts uploads outside review for test submissions only — a real lead's files must be saved before go-live turns workers.dev off.
- `go_live`: occupied DNS preview, confirmed durability-model cutover, canonical redirect, layered custom-domain readiness. For an upload site it probes an upload POST and link GET on workers.dev before the first DNS mutation and tests a production-issued link after domain attach.

Every `static` deploy renders a media byte-range worker: media files under `public/` (`mp4`, `webm`, `mov`, `m4v`, `mp3`, `aac`, `wav`, `ogg`, `opus`, `flac`, `m4a`) are routed worker-first at any depth and answer HTTP `Range` requests with streamed 206 windows, `416` for unsatisfiable ranges and plain 200 bodies otherwise, so media never buffers server-side. Upload sites fold the media patterns into the upload worker's `run_worker_first`; non-upload sites use `media-worker.mjs`. After a successful source build, `review_deploy`, `bring_up` and `go_live` verify every committed media file's full GET matches the committed bytes and serves a mid-file `bytes=S-E` window plus a `bytes=-N` suffix window, halting `MEDIA_RANGE_FAILED` with the deployment left live on mismatch, and `MEDIA_KIT_MISMATCH` when committed kit bytes drift.

The `prep`, `bring_up` and `go_live` claims above describe the default `static` profile; `runtime: emdash` renders no config at prep, audits triggers and deletes previews at bring_up, and can halt with `EMDASH_ENTRY_PROOF_FAILED`, `EMDASH_PLAN_MISSING`, `EMDASH_TOKEN_PERMISSION_MISSING`, `EMDASH_SENDER_DOMAIN_INVALID`, `EMDASH_SECRET_ENV_MISSING`, `EMDASH_RESOURCE_CREATE_FAILED`, `EMDASH_BUILD_FAILED`, `EMDASH_SITE_URL_MISMATCH`, or `WRANGLER_NOT_INSTALLED`.

## Required Shared Config

Run `dev-cf-workers-setup` first when account env names, GitHub App access, Cloudflare token permissions, zone discovery, or disposable smoke handoffs are not already verified.

`.spec/shared/infrastructure/deploy-accounts.yaml`:

```yaml
_schema_version: "1.0.0"
accounts:
  - label: tamdoma-primary
    cf_account_id_env: TAMDOMA_CF_ACCOUNT_ID
    cf_api_token_env: TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN
    build_token_uuid_env: TAMDOMA_CF_WORKERS_BUILD_TOKEN_UUID
    github_owner: tamdoma
    github_provider_account_id: "123456"
    workers_dev_subdomain: tamdoma
    github_token_env: TAMDOMA_GITHUB_REPO_TOKEN
```

A blueprint `deployment-intake` phase may seed `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` ahead of `prep`. The seed is intentionally partial and is not standalone schema-valid: it carries `_schema_version: "4.0.0"`, `account_label`, `repo.owner`/`repo.name` without `repo.id`, the intake-answerable `worker` fields, `builds: {}`, and `go_live.durability_model`. `prep/emit-deploy-config` supplies `repo.id`, `worker.artifact_authority`, `worker.workers_dev_post_go_live`, and `worker.liveness_routes`. The seed loads because the owned-region projection validates only `builds`, `go_live.config_sync_smoke`, and `review`, and `builds: {}` is schema-valid.

```yaml
_schema_version: "4.0.0"
account_label: tamdoma-primary
repo:
  owner: tamdoma
  name: client-site
worker:
  name: client-site
  production_branch: main
  compatibility_date: "2025-01-01"
  build_command: npm run build
  output_dir: website/dist
  repo_subdirectory: website
  workers_dev_url: https://client-site.tamdoma.workers.dev
  zone_id: null
  custom_domains: ["www.example.com"]
  canonical_host: www.example.com
builds: {}
go_live:
  durability_model: config_declared
```

`zone_id: null` means no zone yet, and `custom_domains: []` is valid before go-live. Go-live requires a real zone id and at least one custom domain, including dry-run and unconfirmed preview.

`output_dir` counts from the repo clone root and includes `repo_subdirectory` when it is not `/` — for a site in `website/`, `website/dist`. deploy.yaml is machine-written: prep and later deploy actions rewrite the file whole, comments are not kept, and notes belong in workspace docs under `.spec/workspaces/<workspace>/`.

`github_token_env` is optional and authorizes GitHub REST calls and repository provisioning. When absent, the operator-created repository and numeric `repo_id` path remains supported. Git transport prefers an authenticating configured `origin` that identifies the target repository and uses the token only as an override after ambient transport is unavailable; `review_deploy` and `go_live` never require the token. When present, `dev-cf-workers-setup provision_handoff` can resolve an existing private repo id and create the repo when the explicit greenfield policy is used.

## Halt Codes

- `INVALID_HANDOFF`
- `INVALID_CONFIG`
- `MISSING_ENV`
- `WRANGLER_VERSION_MISMATCH`
- `WORKER_ESTABLISH_FAILED`
- `WRANGLER_DEPLOY_FAILED`
- `GITHUB_REPO_RESOLVE_FAILED`
- `GITHUB_REPO_CREATE_FAILED`
- `GITHUB_PUSH_FAILED`
- `SOURCE_COMMIT_FAILED`
- `REMOTE_COMMIT_MISMATCH`
- `GITHUB_APP_NOT_CONNECTED`
- `BUILDS_CONNECTION_FAILED`
- `BUILDS_TOKEN_MISSING`
- `BUILDS_TRIGGER_FAILED`
- `BUILD_POLL_FAILED`
- `BUILD_COMMIT_MISMATCH`
- `CF_API_RATE_LIMIT_EXCEEDED`
- `CF_ACCOUNT_QUOTA_EXHAUSTED`
- `WORKERS_DEV_LIVENESS_FAILED`
- `REVIEW_WRAPPER_MISMATCH`
- `UPLOAD_BUCKET_SETUP_FAILED`
- `UPLOAD_DECLARATION_MISSING`
- `UPLOAD_KIT_MISMATCH`
- `UPLOAD_PROBE_FAILED`
- `UPLOAD_SCOPE_UNSUPPORTED`
- `REVIEW_WIDGET_PROBE_FAILED`
- `REVIEW_CSP_REFUSED`
- `REVIEW_MODE_ACTIVE`
- `BUILD_OUTPUT_MISSING`
- `SITEMAP_HOST_MISMATCH`
- `SITEMAP_MISSING`
- `SITEMAP_EMPTY`
- `SITEMAP_MALFORMED`
- `SITEMAP_MULTIPLE_ARTIFACTS`
- `SITEMAP_HTTP_ERROR`
- `SITEMAP_FETCH_FAILED`
- `DNS_CUTOVER_BLOCKED`
- `CF_CUSTOM_DOMAIN_FAILED`
- `CANONICAL_REDIRECT_FAILED`
- `LIVENESS_HTTP_ERROR`
- `CONFIG_SYNC_SMOKE_REQUIRED`
- `CUSTOM_DOMAIN_AUTH_DNS_MISMATCH`
- `CUSTOM_DOMAIN_DNS_FAILED`
- `CUSTOM_DOMAIN_CONNECT_FAILED`
- `CUSTOM_DOMAIN_CERTIFICATE_FAILED`
- `CUSTOM_DOMAIN_HTTP_FAILED`
- `CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE`
- `ACCESS_CREATE_FAILED`
- `ACCESS_READBACK_MISMATCH`
- `ACCESS_PROOF_FAILED`
- `ACCESS_DELETE_UNPROVEN`
- `ACCESS_GATE_ALREADY_OPEN`
- `ACCESS_FREEZE_WORKERS_DEV_ENABLED`
- `HUB_CHECK_FAILED`
- `JOIN_HEAD_MOVED`
- `FORM_RECEIPT_MISSING`
- `FORM_RECEIPT_NOT_READY`
- `UNCHANGED_OUTPUT_FAILED`
- `UNCHANGED_OUTPUT_NOT_COMPARED`
- `GO_LIVE_CSP_MISMATCH`
- `GO_LIVE_CSP_IDENTITY_MISSING`
- `HEADERS_STALE`
- `MEDIA_RANGE_FAILED`
- `MEDIA_KIT_MISMATCH`
- `OLD_URL_CHECK_FAILED`
- `FORM_DELIVERY_FAILED`
- `FORM_DELIVERY_DIST_MISSING`

## Non-Mutation Preview

Pass `dry_run: true` to any action to produce shaped evidence without invoking Wrangler mutation or Cloudflare REST mutation.

With a recorded `worker.uploads`, the static render gains the upload entry, exact upload and download path array, R2 binding and `ratelimits` bindings on prep, bring-up, review-off and go-live; review renders the plain Lens config unchanged, so uploads are unavailable while review mode is on.

`worker.build_poll_budget_seconds` defaults to 1200 when omitted.

`worker.artifact_authority` is required and fixed to `mode: canonical_build_closure` plus the current finalizer contract version. Prep writes this declaration only after `project_root` contains the byte-exact `sitemap-finalizer.cjs` and matching Astro build hook, and after `worker.build_command` resolves to a package script that invokes `astro build`. When every HTML page in the built `output_dir` is robots-noindexed the pair check is skipped with reason `all_noindex` and `finalizer_contract_version` is omitted from the stamped authority. Under `runtime: emdash` the pair check never applies and `finalizer_contract_version` is always omitted. The closure is authoritative over `worker.output_dir`: Astro emits the site and sitemap, then the consumer-local finalizer is the only post-build sitemap mutator before Workers deploys that directory.

Unconfirmed non-dry-run `go_live` emits the occupied-zone cutover plan without mutation. In every mode (dry run, unconfirmed, confirmed) `go_live` requires `go_live.config_sync_smoke` evidence matching the configured durability model and `workers_dev_post_go_live` policy at `validation/preflight` before any external call. `go_live.durability_model: api_preserved` uses REST custom-domain attach. `go_live.durability_model: config_declared` deploys a temporary go-live config and writes durable domain routes into `wrangler.jsonc` only after attach succeeds. Under `runtime: emdash` the canonical config is instead written, committed and pushed before the source build, so a build failure can leave the canonical config saved and possibly pushed.
