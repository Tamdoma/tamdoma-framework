---
name: dev-cf-workers-deploy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Automates Cloudflare Workers static-assets deployment for website projects. It can resolve/create/push the GitHub repository, deploy serve-time Lens review mode from exact declared source files, verify workers.dev, and run a separate confirmed custom-domain go-live that proves review mode off before cutover.
model: claude-opus-5-5
effort: medium
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: deploy_action
      type: enum
      values: [prep, bring_up, review_deploy, go_live]
      description: "Deployment action to execute. Required; no default."
  variants:
    - when:
        deploy_action: prep
      required:
        - key: project_root
          type: path
          path_class: workspace-artifact-root
          description: "Repository root where wrangler.jsonc is written."
        - key: project_config_path
          type: path
          description: ".spec/workspaces/<workspace>/infrastructure/deploy.yaml."
        - key: workspace
          type: string
          description: "Workspace package name."
        - key: account_label
          type: string
          description: "Label from .spec/shared/infrastructure/deploy-accounts.yaml."
        - key: repo_owner
          type: string
          description: "GitHub owner."
        - key: repo_name
          type: string
          description: "GitHub repository name."
        - key: repo_id
          type: string
          description: "GitHub numeric repository id as a string for Workers Builds."
        - key: worker_name
          type: string
          description: "Cloudflare Worker name."
        - key: production_branch
          type: string
          description: "Branch that triggers production builds."
        - key: compatibility_date
          type: string
          description: "Wrangler compatibility date."
        - key: build_command
          type: string
          description: "Workers Builds command; prep resolves it to a package script that invokes astro build."
        - key: output_dir
          type: string
          description: "Cloudflare Workers Builds static-assets directory counted from the connected repo clone root, including repo_subdirectory when it is not `/` (for `repo_subdirectory: website`, `output_dir: website/dist`); prep emits wrangler assets.directory relative to repo_subdirectory."
        - key: workers_dev_url
          type: string
          description: "Expected workers.dev base URL."
        - key: custom_domains
          type: array
          description: "Hostnames to attach during go-live."
        - key: canonical_host
          type: string
          description: "Canonical production hostname."
      optional:
        - key: zone_id
          type: string
          description: "Cloudflare zone id for go-live DNS and redirect calls; null when the project deploys on workers.dev only with no zone yet."
    - when:
        deploy_action: bring_up
      required:
        - key: project_root
          type: path
          path_class: workspace-artifact-root
          description: "Repository root containing wrangler.jsonc."
        - key: project_config_path
          type: path
          description: "Project deploy config emitted by prep."
        - key: registry_path
          type: path
          description: "Shared deploy accounts registry."
    - when:
        deploy_action: review_deploy
      required:
        - key: project_root
          type: path
          path_class: workspace-artifact-root
          description: "Repository root containing the Astro project and wrangler.jsonc."
        - key: project_config_path
          type: path
          description: "Project deploy config emitted by prep."
        - key: registry_path
          type: path
          description: "Shared deploy accounts registry."
        - key: affected_files
          type: array
          description: "Exact project-relative source files produced by the Astro annotation apply round."
    - when:
        deploy_action: go_live
      required:
        - key: project_root
          type: path
          path_class: workspace-artifact-root
          description: "Repository root containing wrangler.jsonc."
        - key: project_config_path
          type: path
          description: "Project deploy config emitted by prep."
        - key: registry_path
          type: path
          description: "Shared deploy accounts registry."
        - key: confirm_cutover
          type: boolean
          description: "Explicit operator confirmation for DNS/domain mutation."
  optional:
    - key: dry_run
      type: boolean
      description: "Write shaped evidence without external mutation."
    - key: approved_redirect_map_path
      type: path
      description: "Go-live-only frozen approved redirect map for the deployed old-URL check."
    - key: existing_url_inventory_path
      type: path
      description: "Go-live-only old-site URL inventory accompanying the approved redirect map."
    - key: build_poll_budget_seconds
      type: integer
      description: "Prep-only first-build poll budget; defaults to 1200 seconds."
    - key: repo_subdirectory
      type: string
      description: "Prep-only; repo-relative path of the workspace artifact root, default `/`."
    - key: liveness_routes
      type: array
      description: "Prep-only routes that must return HTML 200 for bring-up and go-live; defaults to `/`."
    - key: dist_root
      type: path
      description: "Published build root whose `_headers` must equal `project_root/public/_headers` byte for byte on static prep; a miss halts `HEADERS_STALE` naming both paths; prep writes nothing."
    - key: runtime
      type: enum
      values: [static, emdash]
      description: "Prep-only runtime profile; `static` default unchanged, `emdash` selects the CMS profile."
    - key: emdash_placement
      type: object
      description: "Prep-only Worker placement; `{mode: smart}` Smart Placement near D1. Required when `runtime: emdash`."
    - key: emdash_alert_inbox
      type: string
      description: "Prep-only per-project alert inbox. Required when `runtime: emdash`."
    - key: emdash_location
      type: enum
      values: [wnam, enam, weur, eeur, apac, oc]
      description: "Prep-only D1 location hint recorded as `worker.emdash.location`. Required when bring-up must create the D1 database; reuse needs none."
    - key: offer_slug
      type: string
      description: "Bound offer slug on prep, bring_up or go_live. Runs join mode on the recorded hub; absent runs today's create flow."
    - key: join_stage
      type: enum
      values: [draft]
      description: "Bring_up-only; valid only on a join handoff with `offer_slug` whose project config has `worker.runtime: emdash`. In the draft stage each joining offer route must answer exactly 404 while other join-set routes keep their rules."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
docs:
  - library: wrangler
    query: wrangler.jsonc configuration for Workers static assets and Builds
    version_source: "file:.claude/skills/dev-cf-workers-deploy/data/wrangler-version.txt"
routes:
  prep:
    - prep/emit-deploy-config
  bring-up:
    - phases/bring-up
  review-deploy:
    - phases/review-deploy
  go-live:
    - phases/go-live
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-workers-deploy "$ARGUMENTS" --page 10`


# Cloudflare Workers Deployer

## Purpose

Deploy a website to Cloudflare Workers static assets through explicit operator touchpoints. `prep` proves the build closure and installs the byte-equal kit review wrapper while emitting preview-safe config. `bring_up` establishes the Worker and source-build pipeline. `review_deploy` renders the review-on config, commits only that config plus declared Astro `affected_files`, verifies the exact remote production commit, waits for the source build, and probes exactly-once Lens injection. `go_live` is separate, requires explicit cutover confirmation, proves review mode off through a fresh source build before the first DNS mutation, then applies the settled custom-domain durability model and verifies readiness.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `prep/resolve-deploy-target` | Resolve the account label, GitHub repo identity, Worker name, and deploy paths. | Before prep writes config. | yes | prep handoff | deploy target inputs |
| `prep/emit-deploy-config` | Prove the consumer build closure, then emit `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` and preview-safe `wrangler.jsonc`. | Deploy config is being prepared for publish. | yes | prep handoff | prep evidence |
| `validation/preflight` | Validate env, registry, config schema, Wrangler version, and prerequisite tokens. | Before bring-up or go-live mutation. | yes | registry/config paths | typed halt or preflight pass |
| `connectors/worker-establish` | Establish the Worker with Wrangler using explicit env. | Bring-up begins. | yes | project config | Worker tag |
| `connectors/builds-wiring` | Connect GitHub repository, create production/preview Workers Builds triggers, and trigger the first build (emdash bring-up provisions a missing repo connection and production trigger after Access is proven; no preview trigger). | Worker exists and bring-up pushed the source. | yes | repo + Worker tag | trigger/build ids |
| `validation/build-poll` | Poll the first Workers Build until terminal success. | After Builds trigger creation. | yes | build id | build status |
| `validation/workers-dev-liveness` | Fetch each configured workers.dev liveness route and require HTML 200; root `/` may 404 when omitted from `liveness_routes`. | After first build success. | yes | workers_dev_url + liveness_routes | liveness evidence |
| `phases/bring-up` | Run the full bring-up pipeline; for an upload site it creates the R2 bucket and ensures its 30-day lifecycle rule before the first deploy. | A project is ready for Cloudflare preview. | ordered-only | bring_up handoff | bring-up evidence |
| `phases/review-deploy` | Persist exact declared source changes, enable the serve-time wrapper, await the source build, and probe Lens injection. | A built-site annotation round is ready for staging review. | ordered-only | review_deploy handoff | review deploy evidence |
| `connectors/zone-resolve` | Read zone DNS state for planned hostnames. | Before go-live mutation. | yes | zone id/domains | DNS preview |
| `validation/dns-cutover-preview` | Present the occupied-zone cutover diff and require confirmation before mutation. | Before DNS deletion or custom-domain attach. | yes | go_live handoff | confirmed preview |
| `connectors/custom-domain-attach` | Attach Worker custom domains through Cloudflare REST. | DNS cutover was confirmed. | yes | domains | domain statuses |
| `connectors/canonical-redirect` | Create the canonical host redirect rule. | Custom domains are attached. | yes | canonical host | redirect evidence |
| `validation/custom-domain-liveness` | Collect authoritative DNS, DoH resolver-set public resolution with per-address TLS verification for dns, connect, certificate, http outcomes, route HTTP for each configured canonical-host liveness route, and terminal cert-pack facts; root `/` may 404 when omitted from `liveness_routes`. | After domain attach and redirect. | yes | canonical host + liveness_routes | readiness evidence plus legacy liveness |
| `phases/go-live` | Run the full confirmed go-live pipeline; for an upload site it probes an upload POST and link GET on workers.dev before the first DNS mutation and tests a production-issued link after domain attach. | The operator invokes production domain cutover. | ordered-only | go_live handoff | go-live evidence |

When the resolved route carries no entries, use the resolved `deploy_action` to choose `prep/emit-deploy-config`, `phases/bring-up`, `phases/review-deploy`, or `phases/go-live`. Halt with `INVALID_HANDOFF` when the action cannot be mapped safely.

## Dispatch

Run startup before dispatch. A resolved route with entries executes exact targets in order; never reorder, skip, substitute, or use a singular target field. A resolved route with no entries delegates local planning to this skill body.

## Join Mode

When the handoff binds `offer_slug`, the action joins an offer onto the workspace's recorded hub instead of creating a site. `deployModeFor` in `scripts/libraries/hub-check.ts` picks the mode: no recorded `go_live.completed_at` hub means create, a recorded hub that passes `runHubCheck` means join, and a recorded hub that fails halts `HUB_CHECK_FAILED`. The check passes only when GitHub returns the recorded repo id, `workers/scripts` lists the Worker, `workers/domains` attaches every recorded custom domain to it via `service`, and every `liveness_routes` path returns 200 on every domain; it writes `hub-check.json` with per-part results. A missing receipt or evidence file never selects create, and `go_live.durability_model` is configuration, never live proof. When `join_stage: draft` is set on the join handoff, each joining offer route must answer exactly 404 while other join-set routes keep their rules, and bring-up evidence records `join_stage`. Join prep on a static hub, unless `dry_run`, runs the form check over the candidate build after the unchanged-output gate and before the evidence write, halting `FORM_DELIVERY_FAILED` naming the owning offer.

## Startup

1. Read handoff JSON from `$ARGUMENTS`.
2. Require `$schema: handoff-v1`.
3. Resolve required `handoff.inputs.deploy_action`.
4. Resolve the branch-specific required inputs listed in frontmatter.
5. Resolve `handoff.outputs.log_path`.
6. Halt with `INVALID_HANDOFF` before mutation if any required field is missing.

## Process

For `prep`, run:

```bash
bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts "$ARGUMENTS"
```

In `prep/emit-deploy-config`, emitting `wrangler.jsonc` against the pinned Wrangler is a `version-sensitive-api` boundary — when the preloaded evidence does not cover a config field being emitted, invoke `connectors/context7` with `library: wrangler`, the real question, and the version read from `data/wrangler-version.txt`. The execution log records the canonical evidence row `{subject, source_identity, final_url, requested_version, served_version, fetched_at, reason, proof}` per lookup (`proof: yes` only when `served_version` equals `requested_version` verbatim; rejected candidates go to lookup diagnostics as `{subject, candidate, reason_rejected}`), never the excerpt.

For `bring_up`, run:

```bash
bun .claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts "$ARGUMENTS"
```

For `review_deploy`, run:

```bash
bun .claude/skills/dev-cf-workers-deploy/scripts/run-review-deploy.ts "$ARGUMENTS"
```

For `go_live`, run:

```bash
bun .claude/skills/dev-cf-workers-deploy/scripts/run-go-live.ts "$ARGUMENTS"
```

Targeted subroutine invocations use the matching `subroutines/<partition>/<name>.md` procedure for inspection and repair planning. The `index.ts` leaves are phase aliases by design: `validation/preflight` aliases the bring-up pipeline, while go-live preflight is owned by `phases/go-live`. Production deployment stays owned by `scripts/deploy-core.ts` so Wrangler calls, REST calls, atomic evidence writes, halt codes, and redaction pass through one implementation.

## Invariants

- The skill resolves and creates the GitHub repository through the deploy-owned provisioning primitive when `github_token_env` is configured; otherwise it preserves the manual repo creation and numeric `repo_id` path.
- Git transport prefers the configured `origin` when it identifies the target repository and has push and remote-read access. The token is used only as an override after ambient transport is unavailable; `review_deploy` and `go_live` never require it.
- `prep` is the only project-config producer and stamps `worker.artifact_authority` only after the configured build root passes the byte-exact finalizer-pair check and the selected package script invokes `astro build`. When every HTML page in the built `output_dir` carries a robots `noindex` meta, the finalizer-pair check is skipped with reason `all_noindex`, the `astro build` script check still runs, the stamped authority omits `finalizer_contract_version`, and prep evidence records `sitemap_skip: { reason, page_count }`.
- Local build-closure proof, the review wrapper, and `public/_headers` anchor to `project_root`; `worker.repo_subdirectory` is the Cloudflare Workers Builds root-directory descriptor.
- `prep` reruns preserve manifest-owned downstream regions and halt before mutation when required state is absent or any present owned region is malformed.
- `prep` deliberately copies the kit-owned review wrapper byte-equal into every configured consumer project path; wrapper drift is blocking. The copied wrapper remains inert outside `dist/` and is not referenced by static `wrangler.jsonc` until `review_deploy` enables review mode.
- Cloudflare authentication uses explicit process env passed to `Bun.spawn`; cached Wrangler login state is omitted.
- `prep` must not emit `routes`, `custom_domains`, or `workers_dev` in Phase A `wrangler.jsonc`.
- Non-dry-run `bring_up` records `go_live.config_sync_smoke` from the actual successful workers.dev liveness probe; dry-run bring-up never records smoke.
- Non-dry-run `bring_up` requires exactly one served sitemap root and records its resolved shape, URL, canonical host, chunk count, and leaf-entry count; a root answering 301, 302, 303, 307 or 308 whose `Location` resolves to exactly the other root's URL counts as that root, and any other redirect halts unexpected-HTTP. Missing, empty, malformed, ambiguous, unexpected-HTTP, transport-failure, and valid wrong-host states halt distinctly. When every HTML page in `output_dir` carries a robots `noindex` meta, the served-sitemap check is skipped and the evidence records `skipped: true` with reason `all_noindex` instead.
- `review_deploy` stages only rendered `wrangler.jsonc` and handoff-declared project-relative `affected_files`; path escapes and ambient worktree changes are never staged. The exact resulting commit must equal the remote production-branch head before a Workers Build is triggered.
- Every static render retains `media-worker.mjs`, the `ASSETS` binding and the fixed media extension patterns. With a recorded `worker.uploads`, it uses the upload entry, upload/download paths plus those media patterns, R2 binding and `ratelimits` bindings. Review keeps the Lens entry with `run_worker_first: true`.
- Review mode exists only at the serving layer: the named assets binding serves the unchanged build output while the kit wrapper injects one runtime script and one widget script into HTML responses. Media paths use the shared streaming byte-range handler; other non-HTML responses pass through directly.
- Uploads are unavailable while Lens review mode is on; outside review the workers.dev host accepts uploads for test submissions only, and a real lead's uploaded files must be saved by the operator before go-live turns workers.dev off.
- Mutating `go_live` is operator-invoked and requires `confirm_cutover: true`; unconfirmed go-live emits the cutover plan without mutation.
- Confirmed `go_live` with review mode on must structurally prove the review-off config and commit/push it. Plain static sites retain the kit `media-worker.mjs`, `ASSETS` binding and exactly the fixed media extension patterns. Upload sites retain the upload entry, `ASSETS` binding, upload/download paths plus those media patterns, R2 binding and `ratelimits` bindings. Both await the source build, probe widget absence, and persist dedicated schema-valid review-off evidence before writing the pre-cutover snapshot or deleting DNS records.
- In every mode (dry run, unconfirmed, confirmed) `go_live` requires recorded config-sync smoke evidence at `validation/preflight` before external mutation, classifies occupied-zone apex web records, writes a secret-free pre-cutover snapshot before the first delete, deletes only confirmed exact-host `A`/`AAAA`/`CNAME` conflicts, and restores deleted records if the attach fails.
- `config_declared` renders the go-live Wrangler config to a temporary deploy config first and writes durable `wrangler.jsonc` only after deploy succeeds. Under `runtime: emdash` the canonical config is instead written, committed and pushed before the source build, so a build failure can leave the canonical config saved and possibly pushed.
- `api_preserved` and `config_declared` share the same occupied-zone delete and framework-owned rollback path.
- A static non-dry-run deploy halts when the build output is missing (FORM_DELIVERY_DIST_MISSING) and when the form-delivery check reports findings (FORM_DELIVERY_FAILED); dry runs and non-static runtimes skip the check.
- Non-dry-run `go_live` records custom-domain readiness evidence across authoritative DNS, DoH resolver-set public resolution with per-address TLS verification for dns, connect, certificate, http outcomes, and route HTTP; cert-pack introspection runs only on the terminal certificate branch.
- Optional `approved_redirect_map_path` and `existing_url_inventory_path` on `go_live` activate the old-URL check: a confirmed cutover probes every emitted old-URL and host form after domain readiness, halts `OLD_URL_CHECK_FAILED` naming each failing URL, and evidence records `old_url_check` plus its verdict.
- Workers Builds API calls use a user-scoped API token; build-token UUID resolution is separate.
- GitHub REST calls and repository provisioning use the env var named by `github_token_env`; token values are never written to registry, handoffs, evidence, or logs.
- Token values registered during env resolution are redacted from captured stdout, stderr, and REST error bodies.
- `runtime: emdash` changes `prep`: `emdash_placement` and `emdash_alert_inbox` become required (`INVALID_CONFIG` names the missing key), prep requires `src/worker.ts`, skips the finalizer pair, the `_headers` check, and the review wrapper, and renders no config, writes `worker.runtime: emdash`, and turns a preserved `review.mode` to `off`.
- `runtime: emdash` changes `bring_up`: it provisions a missing Builds repo connection and production trigger after Access is proven, deletes previews instead of creating them, records `liveness_check: {skipped: true, reason: "emdash_launch_post_import"}` (post-import liveness is proven by launch, not by bring-up), may gain `wrangler.jsonc` at the project root mid-run, and skips the served-sitemap check. Wrangler pins are per profile: `static` asserts `data/wrangler-version.txt`, `emdash` asserts `data/wrangler-emdash-version.txt` (both currently 4.143.1), and the binary is project-local `node_modules/.bin/wrangler`. Emdash profile halts are `EMDASH_ENTRY_PROOF_FAILED`, `EMDASH_PLAN_MISSING`, `EMDASH_TOKEN_PERMISSION_MISSING`, `EMDASH_SENDER_DOMAIN_INVALID`, `EMDASH_SECRET_ENV_MISSING`, `EMDASH_RESOURCE_CREATE_FAILED`, `EMDASH_BUILD_FAILED`, `EMDASH_SITE_URL_MISMATCH`, and `WRANGLER_NOT_INSTALLED`.

## Access gate

Zero Trust Access front-end gating for emdash surfaces: one self-destructing service token plus Access applications that force anonymous visitors through cloudflareaccess.com while service-token callers reach the Worker.

- `scripts/libraries/access-gate.ts` builds gate plans (`workerGatePlan`, `pathFreezePlan`) and runs the gate lifecycle: `openGate` creates apps and token, `proveGate` polls anonymous and service-token probes until they read gated/passed, `closeGate` deletes apps then token and requires absent-by-ID list proof. It also emits `CF-Access-Client-Id`/`CF-Access-Client-Secret` header helpers for downstream callers.
- `scripts/run-access-gate.ts` is the operator entry. `check` runs open, prove, and close in one process against a throwaway gate surface; `close` recovers a crashed run from the gate record without credentials.
- The gate record lives at `<dirname(project-config)>/access-gate.json`. Service-token credentials stay in memory only: they are redacted by construction and never written to the record, evidence, or logs.
- An open record without `closed_at` blocks reopening; recover with `close`, never by deleting resources through the dashboard.
- Halt codes: `ACCESS_CREATE_FAILED`, `ACCESS_READBACK_MISMATCH`, `ACCESS_PROOF_FAILED`, `ACCESS_DELETE_UNPROVEN`, `ACCESS_GATE_ALREADY_OPEN`, `ACCESS_FREEZE_WORKERS_DEV_ENABLED`.

## Validation Checklist

- [ ] Handoff is loaded before dispatch.
- [ ] `deploy_action` branch is explicit.
- [ ] Project deploy config and shared account registry validate against schema.
- [ ] Wrangler config contains no premature `routes`, `custom_domains`, or `workers_dev`.
- [ ] Wrangler version matches the per-profile pin: `data/wrangler-version.txt` for `static`, `data/wrangler-emdash-version.txt` for `emdash`; both are currently 4.143.1 and the binary is project-local `node_modules/.bin/wrangler`.
- [ ] Dry run writes shaped evidence and performs zero external mutation.
- [ ] Go-live emits an unconfirmed/dry-run cutover plan without mutation, blocks external mutation until config-sync smoke evidence is recorded, snapshots confirmed occupied records before deletion, restores deleted records on attach failure, and follows the settled durability model.
- [ ] Review deploy uses only declared source paths, verifies remote commit equality before build trigger, and records an exactly-once widget probe.
- [ ] Confirmed go-live proves review-off before any DNS mutation.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
