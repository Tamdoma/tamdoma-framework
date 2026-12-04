---
name: dev-cf-pages-deploy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Deploys satellite-network sites and pitch presentation artifacts to Cloudflare Workers static assets on configured hosting accounts. It binds satellite deploys to the account recorded in the site's purchase log, validates build and domain readiness, uses non-interactive Wrangler plus narrow Cloudflare REST calls, writes deploy evidence, verifies liveness, and preserves deploy-mode-specific handoff contracts.
model: claude-opus-5-5
effort: medium
output-type: artifact
workspace: development
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: deploy_mode
      type: enum
      values: [satellite, pitch, satellite-network]
      description: "Deployment lane to execute. Required; no default."
  variants:
    - when:
        deploy_mode: satellite
      required:
        - key: site_id
          type: string
          description: "Per-site ledger id, for example site-1."
        - key: site_root
          type: path
          path_class: workspace-artifact-root
          description: "Root for seo/satellite-network/<network_id>/<site_id>."
        - key: network_config_path
          type: path
          description: "Satellite network configuration JSON."
        - key: ledger_path
          type: path
          description: "Network ledger JSON."
    - when:
        deploy_mode: satellite-network
      required:
        - key: network_config_path
          type: path
          description: "Satellite network configuration JSON (0.4.0 renderer contract)."
        - key: ledger_path
          type: path
          description: "Network ledger JSON."
        - key: network_root
          type: path
          path_class: workspace-artifact-root
          description: "Network artifact root seo/satellite-network/<network_id> containing the site folders."
    - when:
        deploy_mode: pitch
      required:
        - key: pitch_id
          type: string
          description: "Stable pitch id."
        - key: pitch_root
          type: path
          path_class: workspace-artifact-root
          description: "Root folder containing the assembled pitch artifact."
        - key: pitch_deploy_mode
          type: enum
          values: [subfolder, subdomain]
          description: "Pitch hosting shape selected during setup."
        - key: target_project_name
          type: string
          description: "Cloudflare Worker name for the pitch deploy."
        - key: hosting_account_label
          type: string
          description: "Operator-facing hosting account label selected for the pitch deploy."
        - key: cf_account_id_env
          type: string
          description: "Environment variable containing the Cloudflare account id."
        - key: cf_api_token_env
          type: string
          description: "Environment variable containing the Cloudflare API token."
        - key: target_host
          type: string
          description: "Domain or subdomain host that will serve the pitch."
  optional:
    - key: target_path
      type: path
      description: "Required when pitch_deploy_mode is subfolder; absolute URL path such as /audit/."
    - key: pitch_ledger_path
      type: path
      description: "Optional pitch deployment ledger path."
    - key: cf_workers_compatibility_date
      type: string
      description: "Optional Workers compatibility date override for pitch mode."
    - key: network_root
      type: path
      path_class: workspace-artifact-root
      description: "Network root used for 09-network/deploy-index.json."
    - key: dry_run
      type: boolean
      description: "Emit shaped deploy evidence without external mutations or ledger advancement."
    - key: skip_liveness_check
      type: boolean
      description: "Stop after domain attachment with LIVENESS_SKIPPED for later follow-up."
    - key: deploy_at_planned
      type: string
      description: "Operator-approved planned deploy timestamp recorded on each site's deploy log."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/per-site
  per-pitch:
    - phases/per-pitch
  per-network:
    - phases/per-network
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-cf-pages-deploy "$ARGUMENTS" --page 10`


# Cloudflare Satellite And Pitch Deployer

## Purpose

Deploy either one satellite-network site or one assembled pitch presentation to Cloudflare Workers static assets without browser OAuth or GitHub integration. `deploy_mode` is required. Satellite mode treats `07-build/dist/` as immutable input, checks Leaf 12 domain readiness, binds the account id recorded in the site's `08-domain/purchase_log.json` against `infrastructure.cf_hosting_pool[]` (identity conflicts halt `POOL_ACCOUNT_DRIFT`), deploys through Wrangler with a generated per-site config carrying `assets.html_handling: "drop-trailing-slash"`, verifies custom-domain liveness and an emitted-URL smoke, and writes deploy evidence. Pitch mode consumes a pitch handoff with `pitch_id` and `pitch_root`.

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `phases/per-site` | Run the full per-site deploy pipeline. | A `domain_ready` site is ready to publish. | ordered-only |
| `phases/per-network` | Run the full network deploy pipeline for every domain-ready affected site. | A `satellite-network` handoff is ready to publish. | ordered-only |
| `phases/per-pitch` | Run the full pitch deploy pipeline. | An assembled pitch page is ready to publish. | ordered-only |
| `phases/shutdown` | Script-entry shutdown operation through `scripts/run-per-site.ts` with a shutdown `mode` handoff. Not a routed phase. | Never dispatched as an agent route. | no |
| `prep/pick-hosting-account` | Assign a Cloudflare hosting account before purchase. Not a deploy step: deploy prep binds the purchase log account. | Pre-purchase allocation needs isolated review. | yes |
| `prep/pick-pitch-hosting-account` | Select the Cloudflare hosting account for a pitch artifact. | Pitch mode needs account resolution before deploy. | yes |
| `validation/preflight` | Validate env, Wrangler account, build freshness, domain, quota, and ledger state. | Before any external mutation. | yes |
| `validation/pitch-preflight` | Validate pitch artifact readiness, noindex headers, and hosting inputs. | Before pitch deploy mutation. | yes |
| `connectors/wrangler-deploy` | Upload static assets with a generated Workers config. | Build is ready. | yes |
| `connectors/wrangler-project` | Retired legacy Pages project connector retained only as migration history. | Do not invoke for Workers deploys. | no |
| `connectors/cf-custom-domain` | Retired legacy Pages custom-domain connector retained only as migration history. | Do not invoke for Workers deploys. | no |
| `validation/liveness` | Wait for DNS to settle, then fetch the custom domain with bounded retries. | Domain is attached and should be reachable. | yes |
| `validation/url-smoke` | Fetch every emitted page URL (canonical, og:url, sitemap locs, internal links) with redirects off; require direct 200 and self-canonical on indexable pages. | After liveness, before any success path reaches live. | yes |
| `validation/edge-check` | Probe `http://<domain>/` and `https://www.<domain>/` for an exact `301`/`308` redirect to the apex root and record every outcome in `edge_check`; a failing edge never halts the deploy and is named in the reply. | After liveness and URL smoke on every satellite success path. | yes |
| `validation/post-deploy` | Write deploy logs, deploy index, and final ledger fields. | Deploy, liveness and URL smoke succeeded. | yes |

When the resolved route carries no entries, use `handoff.objective` and resolved `deploy_mode` to choose `phases/per-site`, `phases/per-network`, or `phases/per-pitch`. Halt with `NEEDS_CLARIFICATION` when the objective cannot be mapped safely. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run startup before dispatch. A resolved route with entries executes exact targets in order; never reorder, skip, substitute, or use a singular target field. A resolved route with no entries delegates local planning to this skill body.

## Startup

1. Read handoff JSON from `$ARGUMENTS`.
2. Require `$schema: handoff-v1`.
3. Resolve required `handoff.inputs.deploy_mode`.
4. For `deploy_mode: satellite`, resolve `site_id`, `site_root`, `network_config_path`, `ledger_path`, optional `network_root`, `dry_run`, and `skip_liveness_check`.
5. For `deploy_mode: satellite-network`, resolve `network_config_path`, `ledger_path`, `network_root`, optional `dry_run`, `skip_liveness_check`, and `deploy_at_planned`.
6. For `deploy_mode: pitch`, resolve `pitch_id`, `pitch_root`, `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, `target_host`, optional `target_path`, and optional `pitch_ledger_path`.
7. Resolve `handoff.outputs.log_path`.
8. Halt with `INVALID_HANDOFF` before mutation if any required field is missing.

## Process

For satellite `phases/per-site` or the omitted-target satellite deploy path, run:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts "$ARGUMENTS"
```

Targeted subroutine invocations use the matching `subroutines/<partition>/<name>.md` procedure for inspection or step-level repair, but production deployment stays owned by `scripts/deploy-core.ts` so all Wrangler calls, REST calls, atomic writes, halt codes, and redaction pass through one implementation.

For `deploy_mode: satellite-network` on `phases/per-network` (v2 networks), run:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-pages-deploy/scripts/run-network.ts "$ARGUMENTS"
```

The network route reconciles every `09-deploy/deploy_pending.json` holder in config order first: an activated attempt whose dist or build record changed resets through `resetPendingAttempt`, which writes a failed `09-deploy` entry carrying `DEPLOY_RESET_SUPERSEDED:<attempt>` and removes the holder, while a fully-recorded live site with no open cycle gets holder removal only. It then deploys each domain-ready site in `affectedSites` order through the same per-site code, and a site owing a deploy — one whose `DEPLOY_RESET_SUPERSEDED` marker sits after its last completed `09-deploy` entry — deploys in this and later runs even outside `affectedSites`, behind the same `domainReadyForDeploy`/`DEPLOYABLE_STATES` guards, with neither the `already_deployed` check nor the hash-identical update path applying to it. A live site with an open update cycle redeploys through the tagged versions pipeline; a hash-identical update publishes the snapshot and closes the cycle entry without a wrangler call. Sites left halted, unready, or undeployed exit `NETWORK_INCOMPLETE` naming each one and its reason. The run ends by rendering the network STATUS through the status-report skill's `runPerNetwork`.

For pitch `phases/per-pitch`, run:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-pages-deploy/scripts/run-per-pitch.ts "$ARGUMENTS"
```

The pitch lane shares the Cloudflare deployment primitives and writes pitch deploy evidence without routing through satellite ledger transitions.

## Shutdown Deploy

A handoff carrying `inputs.mode` is a shutdown operation, not a deploy lane. `scripts/run-per-site.ts` dispatches it to `scripts/shutdown-core.ts`; no agent route or frontmatter input covers it. The only producer is `admin-satellite-network-decommission`. See `subroutines/phases/shutdown.md` for the procedure.

## Invariants

- Deployer never mutates `07-build/dist/`.
- Cloudflare authentication uses explicit process env passed to `Bun.spawn`; cached Wrangler login state is omitted.
- `handed_off` is reserved for operator intent after live state.
- `--skip-liveness-check` preserves `09-deploy/` and leaves the site in `deploying` for follow-up.
- Terminal deploy failures write `09-deploy/deploy_error.json`, preserve structured evidence, and roll `deploying` back to the prior state (`domain_ready`, or `live` on a redeploy) unless `09-deploy/deploy_pending.json` owns reconciliation, in which case `deploying` and the holder stay for the next run.
- Token values registered during env resolution are redacted from captured stdout, stderr, and REST error bodies.

## Validation Checklist

- [ ] Handoff is loaded before dispatch.
- [ ] `infrastructure.cf_hosting_pool[]` resolves to an account and token env var.
- [ ] Wrangler account fingerprint matches the bound account.
- [ ] Build hash preflight passes before mutation.
- [ ] Leaf 12 `08-domain/purchase_log.json` is present, propagated, and its `cf_assigned_hosting_account_id` selects the pool entry; conflicts halt `POOL_ACCOUNT_DRIFT`.
- [ ] Success writes `09-deploy/deploy_log.json`, updates `09-network/deploy-index.json`, and advances ledger to `live`.
- [ ] Dry run writes a shaped deploy log and does not mutate Cloudflare or the ledger.
- [ ] `LIVENESS_SKIPPED` does not rename `09-deploy/`.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

When this run's edge check found a failing edge, the reply gains one conditional line after `Log:`: `Edge: [domain] [failing-edge summary]`. A passing, skipped, or never-run edge adds no line.
