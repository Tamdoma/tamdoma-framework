# Write satellite network Drip Cadence Quickref

This skill emits per-site maintenance idea bundles for satellite-network sites. It is an ideation engine only: it does not draft articles or execute links. The engine writes suggestion artifacts and an audit log; ledger mutation is available only through the operator wrapper with `--apply`.

Primary output paths:

- `seo/satellite-network/<network_id>/<site_id>/09-maintenance/drip-suggestions.json`
- `<network>/drip-cadence.log.jsonl`

Operator wrapper contract:

- Run: `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-root <network>`.
- Dry run: add `--dry-run`; proposed bundles print to stdout and no files are written.
- `--force` bypasses quarterly cadence detection and records `trigger_reason: force_flag`.
- `--accept-stale-inventory` allows stale page inventory and records `trigger_reason: accept_stale_inventory_override`.
- `--apply` is required before `drip_state` or `drip_last_run_ts` are written to the ledger.
- A persona content hash change triggers a fresh run even when `drip_last_run_ts` is inside the current quarter and records `trigger_reason: persona_content_changed`.

The five suggestion classes are new articles, refresh-without-rewrite, within-site internal linking, outbound authority linking, and dilutor refresh. All suggestions preserve `model_used`, `prompt_template_version`, `persona_id`, and `persona_schema_version`.

Configuration and curation:

- Per-class caps live in `network-config.json` under `drip_cadence`; defaults are documented in `data/cadence-defaults.json`.
- Page inventory is stale after `page_inventory_freshness_threshold_days` unless the operator passes `--accept-stale-inventory`.
- Approved authority pools must include `source_url`, `topic_category`, `authority_rationale`, and `last_curated_at` for every entry.
- Review approved authority and dilutor pools quarterly, or immediately after a site is added to the network.
- Banned outbound domains are enforced together with the per-network site-domain list; sibling network domains are never valid authority targets.

Common failures:

- `MISSING_INPUT`: required network config, ledger, persona, page inventory, approved pool, or banned-domain file is absent.
- `STALE_PAGE_INVENTORY`: refresh the page inventory or rerun with `--accept-stale-inventory`.
- `SATELLITE_SIBLING_TARGET`: remove the sibling domain from the authority pool.
- `BANNED_DOMAIN_TARGET`: remove the banned target from approved pools or the generated candidate set.
- `AUTHORITY_POOL_EVIDENCE_MISSING`: fill the required evidence fields before rerunning.
- `CAP_OVERFLOW`: lower generated suggestions or raise the configured per-quarter cap.
