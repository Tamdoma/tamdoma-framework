# Subroutine: connectors/deploy-link-removed

## Purpose

Build a surgical link-removal shutdown handoff for each live or halted-with-prior-deploy site and record deploy evidence.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `site_root` | path | Site folder. |
| `deployer_entrypoint` | path | Peer deploy script; defaults to `dev-cf-pages-deploy/scripts/run-per-site.ts`, env override for fixtures. |
| `log_path` | path | Per-site deploy log path. |

## Procedure

1. Resolve the link plan at `04-content/link-plan.json` through `scripts/link-resolution.ts`. `schema_version` `0.1.0` (every page carries the link) and `0.2.0` (`site_placement` scopes the target: every page on a footer site, the home page on a home site, `rank_topn_slug` on a rank site) are accepted; any other version halts `LINK_PLAN_SCHEMA_UNSUPPORTED` naming the found version.
2. Map each resolved link plan page slug through `03-ia/sitemap.json` to a `url_path` and to a `07-build/dist` HTML file. A slug missing from the sitemap or a resolved file missing from dist halts `LINK_TARGET_UNRESOLVED` with the slug.
3. Emit one normalized route list (`slug`, `route_path`, `dist_file`, `live_url` from the receipt `live_url`, `client_links`) shared by the deploy handoff and live verify.
4. Build a peer handoff with `mode: link-removal-only`, `site_id`, `site_root`, `deploy_log_path` at `09-deploy/deploy_log.json`, `dry_run`, and `routes`.
5. Invoke the deployer entrypoint through Bash with the handoff path.
6. Keep the original site source folder immutable.
7. Read the site report at the connector log path. Record `link_removed: true` only when the report confirms it.
8. Record `link_removed_at` from the site report timestamp.
9. The rewritten receipt at `deploy_log_path` carries the deployed-tree hash.
10. Preserve the peer response body for debugging.
11. Halt on missing deploy evidence.
12. Do not fall back to a full content pass.

## Outputs

| Output | Location | Description |
|---|---|---|
| deploy_log | `09-deploy/deploy_log.json` | Rewritten receipt with `link_removed` fields. |
| site_report | connector log path | Deployer report: `site_id`, `link_removed`, `link_removed_at`, `deploy_log_path`. |

## Verification

- [ ] Unknown link plan versions halt before deploy.
- [ ] The deploy handoff uses only documented peer fields.
- [ ] Original content folders are not rewritten.
