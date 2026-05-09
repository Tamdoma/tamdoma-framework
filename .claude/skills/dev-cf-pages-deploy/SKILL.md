---
name: dev-cf-pages-deploy
version: "1.0.0"
_schema_version: "3.0.0"
description: |
  Deploys each satellite-network site's dist folder to Cloudflare Pages on a configured hosting account pool. It keeps sticky account assignment, validates build and domain readiness, uses non-interactive Wrangler plus narrow Cloudflare REST calls, writes deploy logs and deploy indexes, verifies liveness, and advances ledgers from built through deploying to live.
model: opus
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebFetch]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
inputs:
  required:
    - key: site_id
      type: string
      description: "Per-site ledger id, for example site-1."
    - key: site_root
      type: path
      description: "Root for seo/satellite-network/<network_id>/<site_id>."
    - key: network_config_path
      type: path
      description: "Satellite network configuration JSON."
    - key: ledger_path
      type: path
      description: "Network ledger JSON."
  optional:
    - key: network_root
      type: path
      description: "Network root used for 09-network/deploy-index.json."
    - key: dry_run
      type: boolean
      description: "Emit shaped deploy evidence without external mutations or ledger advancement."
    - key: skip_liveness_check
      type: boolean
      description: "Stop after domain attachment with LIVENESS_SKIPPED for later follow-up."
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
---

# Cloudflare Pages Deployer

## Purpose

Deploy one satellite-network site to Cloudflare Pages without browser OAuth or GitHub integration. The deployer treats `07-build/dist/` as immutable input, checks Leaf 12 domain readiness, picks a Cloudflare account from `infrastructure.cf_hosting_pool[]`, deploys through Wrangler, attaches the custom domain with the Cloudflare REST API, verifies liveness, and writes deploy evidence.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/per-site` | Run the full per-site deploy pipeline. | A built and approved site is ready to publish. | ordered-only | handoff path | deploy_log, ledger live state |
| `prep/pick-hosting-account` | Select or validate sticky Cloudflare hosting assignment. | Account selection needs isolated review. | yes | config, ledger site | account label/account id |
| `validation/preflight` | Validate env, Wrangler account, build freshness, headers, domain, quota, and ledger state. | Before any external mutation. | yes | site_root, config, ledger | preflight evidence or typed halt |
| `connectors/wrangler-project` | List and create the Pages project when absent. | Project existence is not yet guaranteed. | yes | project name, account env | Pages project |
| `connectors/wrangler-deploy` | Upload `dist/` and verify the production deployment id. | Project exists and build is ready. | yes | dist path, project name | deployment id |
| `connectors/cf-custom-domain` | Attach and poll the custom domain through Cloudflare REST. | Pages deployment exists. | yes | project name, domain | active custom domain |
| `validation/liveness` | Fetch the custom domain with bounded retries. | Domain is attached and should be reachable. | yes | live URL | liveness result |
| `validation/post-deploy` | Write deploy logs, deploy index, and final ledger fields. | Deploy and liveness succeeded. | yes | deploy result | deploy artifacts |

When `handoff.subroutines` is omitted or empty, use `handoff.objective` and resolved inputs to choose `phases/per-site` for normal Direct Mode deploys. Halt with `NEEDS_CLARIFICATION` when the objective cannot be mapped safely. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run startup before dispatch. Non-empty `handoff.subroutines` arrays execute exact targets in order; never reorder, skip, substitute, or use a singular target field. Omitted targets delegate local planning to this skill body.

## Startup

1. Read handoff JSON from `$ARGUMENTS`.
2. Require `$schema: handoff-v1`.
3. Resolve `handoff.inputs.site_id`, `site_root`, `network_config_path`, `ledger_path`, optional `network_root`, `dry_run`, and `skip_liveness_check`.
4. Resolve `handoff.outputs.log_path`.
5. Halt with `INVALID_HANDOFF` before mutation if any required field is missing.

## Process

For `phases/per-site` or the omitted-target whole deploy path, run:

```bash
bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts "$ARGUMENTS"
```

Targeted subroutine invocations use the matching `subroutines/<partition>/<name>.md` procedure for inspection or step-level repair, but production deployment stays owned by `scripts/deploy-core.ts` so all Wrangler calls, REST calls, atomic writes, halt codes, and redaction pass through one implementation.

## Invariants

- Deployer never mutates `07-build/dist/`.
- Cloudflare authentication uses explicit process env passed to `Bun.spawn`; cached Wrangler login state is omitted.
- `handed_off` is reserved for operator intent after live state.
- `--skip-liveness-check` preserves `09-deploy/` and leaves the site in `deploying` for follow-up.
- Terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to `built`.
- Token values registered during env resolution are redacted from captured stdout, stderr, and REST error bodies.

## Validation Checklist

- [ ] Handoff is loaded before dispatch.
- [ ] `infrastructure.cf_hosting_pool[]` resolves to an account and token env var.
- [ ] Wrangler account fingerprint matches the selected account.
- [ ] Build hash and `_headers` noindex preflight pass before mutation.
- [ ] Leaf 12 `08-domain/purchase_log.json` is present, propagated, and account-matched.
- [ ] Success writes `09-deploy/deploy_log.json`, updates `09-network/deploy-index.json`, and advances ledger to `live`.
- [ ] Dry run writes a shaped deploy log and does not mutate Cloudflare or the ledger.
- [ ] `LIVENESS_SKIPPED` does not rename `09-deploy/`.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
