---
name: per-network
parent_skill: dev-cf-pages-deploy
inputs:
  required:
  - key: deploy_mode
    type: enum
    values:
    - satellite-network
    description: Deployment lane to execute. Required; no default.
  optional:
  - key: dry_run
    type: boolean
    description: Emit shaped deploy evidence without external mutations or ledger
      advancement.
  - key: skip_liveness_check
    type: boolean
    description: Stop after domain attachment with LIVENESS_SKIPPED for later follow-up.
  - key: deploy_at_planned
    type: string
    description: Operator-approved planned deploy timestamp recorded on each site's
      deploy log.
  variants:
  - when:
      deploy_mode: satellite-network
    required:
    - key: network_config_path
      type: path
      description: Satellite network configuration JSON (0.4.0 renderer contract).
    - key: ledger_path
      type: path
      description: Network ledger JSON.
    - key: network_root
      type: path
      path_class: workspace-artifact-root
      description: Network artifact root seo/satellite-network/<network_id> containing
        the site folders.
---

# Per-Network Deploy

Run the complete deploy pipeline for every domain-ready site in the network:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-pages-deploy/scripts/run-network.ts "$ARGUMENTS"
```

This path reconciles every `09-deploy/deploy_pending.json` holder in config order (an activated attempt whose dist or build record changed resets through `resetPendingAttempt`, writing a `DEPLOY_RESET_SUPERSEDED:<attempt>` failed `09-deploy` entry and removing the holder; a fully-recorded live site with no open cycle gets holder removal only), deploys each domain-ready site in `affectedSites` order and every site owing a deploy — a `DEPLOY_RESET_SUPERSEDED` marker after its last completed `09-deploy` entry — through the per-site deploy code under the same `domainReadyForDeploy`/`DEPLOYABLE_STATES` guards with neither hash-identical shortcut applying, publishes missing snapshots for hash-identical updates, names a failing edge this run checked as a `(edge: ...)` suffix on that site's reply line, halts `NETWORK_INCOMPLETE` naming each unfinished site, renders the network STATUS through `runPerNetwork`, and on `DONE` writes `indexable-urls.csv` under the network root beside `STATUS.html` holding every `<loc>` of each live or handed-off site's on-disk sitemap in config order and logs `INDEXABLE_URLS: <path>` as the last line, which dry runs and `NETWORK_INCOMPLETE` runs do not.
