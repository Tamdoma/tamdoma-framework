# Write satellite network Drip Cadence Quickref

This skill emits per-site maintenance idea bundles for satellite-network sites. It is an ideation engine only: it does not draft articles or execute links. The engine writes suggestion artifacts and an audit log; on a 0.4.0 ledger `--apply` commits one update cycle atomically, and on a 0.3.0 ledger it applies only the drip patch.

Primary output paths:

- `seo/satellite-network/<network_id>/<site_id>/09-maintenance/drip-suggestions.json`
- `.spec/workspaces/seo/satellite-network/<network_id>/drip-cadence.log.jsonl`

Operator wrapper contract:

- Run: `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <network_id>`.
- Dry run: add `--dry-run`; proposed bundles and the log entry print to stdout and no files are written. On a 0.4.0 ledger it still checks deployed-snapshot baseline agreement for cycle members.
- `--force` bypasses quarterly cadence detection and records `trigger_reason: force_flag`.
- `--apply` is required before `drip_state` or `drip_last_run_ts` are written to the ledger. On a 0.4.0 ledger it commits one update cycle plus the drip patch under the ledger lock before bundle bytes are written, and the run exits `UPDATE_CYCLE_OPEN` when a cycle is already open. An all-zero 0.4.0 run commits nothing.
- A persona content hash change triggers a fresh run even when `drip_last_run_ts` is inside the current quarter and records `trigger_reason: persona_content_changed`.

The five suggestion classes are new articles, refresh-without-rewrite, within-site internal linking, outbound authority linking, and dilutor refresh. All suggestions preserve `model_used`, `prompt_template_version`, `persona_id`, and `persona_schema_version`.

Configuration and curation:

- Per-class caps live in `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json` under `drip_cadence`; defaults are documented in `data/cadence-defaults.json`.
- Site pages come from `03-ia/sitemap.json` entries intersected with `04-content/weave-manifest.json` slugs, ordered as the sitemap lists them; each page body is hashed from `04-content/pages/<slug>.md` and feeds `source_body_sha256` on cycle ideas.
- New-article drafts carry `subject`, `title`, `slug`, and `group`; the slug is authored on the suggestion, never derived from the title. `group` comes from the same-site `03-ia/sitemap.json` `topic_hub` groups, sitemap order: `article` requires nonempty `group`, `blog_post` (parent `/`) requires `group` null.
- New-article drafts are pre-filtered on folded title plus exact slug seeded from every readable sitemap in ledger order; a duplicate drops and counts in `titles_dropped_duplicate` on the run log.
- Approved authority pools must include `source_url`, `topic_category`, `authority_rationale`, and `last_curated_at` for every entry.
- Review approved authority and dilutor pools quarterly, or immediately after a site is added to the network.
- Banned outbound domains come from the `drip_cadence.banned_outbound_domains` policy in the control config; sibling domains derive from the network ledger's sites. Sibling network domains are never valid authority targets.

Common failures:

- `MISSING_INPUT`: required network config, ledger, persona, sitemap, weave manifest, page file, approved pool, or the `drip_cadence.banned_outbound_domains` policy key is absent.
- `UPDATE_CYCLE_OPEN`: a 0.4.0 ledger already has an open update cycle; close it before rerunning.
- `UPDATE_BASELINE_MISSING`: a cycle-member site has no deployed snapshot; publish the deploy snapshot first.
- `UPDATE_BASELINE_MISMATCH`: the deployed snapshot disagrees with the last completed `09-deploy` output hash or the live `07-build/dist` tree hash; redeploy or republish the snapshot.
- `SATELLITE_SIBLING_TARGET`: remove the sibling domain from the authority pool.
- `BANNED_DOMAIN_TARGET`: remove the banned target from approved pools or the generated candidate set.
- `AUTHORITY_POOL_EVIDENCE_MISSING`: fill the required evidence fields before rerunning.
- `CAP_OVERFLOW`: lower generated suggestions or raise the configured per-quarter cap.
