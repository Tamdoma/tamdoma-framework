# Write satellite network Drip Cadence Quickref

This skill produces one network-level drip proposal for satellite-network sites. It is an ideation step only: it does not draft articles, execute links, run the cadence engine, or write the ledger.

Output path, resolved through `networkProposalPath(network_id)`:

- `.spec/workspaces/seo/satellite-network/<network_id>/drip-proposal.json`

Inputs:

- `bun .claude/skills/write-satellite-publish-cadence/scripts/proposal-context.ts --network-id <network_id>` prints the run binding (`config_hash`, `ledger_updated_at`), each site's `full` or `typed_empty` classification, its `dilutor_urls` and `over_cap_dilutor_targets`, the network-wide `dilutor_url_remaining_admissions`, the per-class recency keys, the citation URLs from `00-network/citations.json`, and the banned and sibling domain sets. The producer uses that output verbatim.
- `drip_cadence` in `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json` supplies per-class caps, recency windows, and the ban policy. The proposal context resolves the inline or legacy-file policy into `banned_domains`; consume it unchanged, including `[]`. Defaults are documented in `data/cadence-defaults.json`. The min side of a configured range is guidance, not a validation boundary; the engine enforces only the max side.
- Site pages come from `03-ia/sitemap.json` entries intersected with `04-content/weave-manifest.json` slugs, ordered as the sitemap lists them; each page body hashes from `04-content/pages/<slug>.md`.

Proposal shape:

- Run header: `network_id`, `generated_at`, `producer{skill, skill_version, model_used}`, and `input_binding{config_hash, ledger_updated_at}`.
- `sites[]` covers every engine-processed site exactly once with `site_id`, `output_mode` (`full` or `typed_empty`), `persona_id`, and `persona_schema_version`. `typed_empty` entries carry `paused_reason` or `halt_evidence` and empty class arrays.
- Each `new_article.dilutor_fit` count is within the context's network-level `dilutor_count_range.min` and `.max`, inclusive. Each `dilutor_refresh.candidates` list carries at least one entry.
- Every URL-bearing entry carries `source_url` and `rationale` or `authority_rationale`.

The five suggestion classes are new articles, refresh-without-rewrite, within-site internal linking, outbound authority linking, and dilutor refresh. Satellite-network sites are never linked to each other. Authority and dilutor targets are citation URLs, minus banned and sibling domains.

Dilutor site cap:

- A dilutor URL may sit on at most 3 sites in the network. Reuse within a site is free: any URL in the site's own `dilutor_urls` stays valid on its pages at any count. A `dilutor_fit` URL or `dilutor_refresh` candidate that would newly admit a URL to a site beyond the remaining admissions in `dilutor_url_remaining_admissions` is refused `DILUTOR_SITE_CAP`.
- `over_cap_dilutor_targets` lists the URLs a site carries as a non-keeper on an over-cap URL; prefer them as `dilutor_refresh` `replace_url` values.

Curation:

- New-article ideas carry `subject`, `title`, `slug`, and `group`; the slug is authored, never derived from the title. `group` comes from the same-site `03-ia/sitemap.json` `topic_hub` groups, sitemap order: `article` requires a nonempty group, `blog_post` (parent `/`) requires `group: null`.
- Titles and slugs must not collide with any readable sitemap in ledger order; a collision is refused, never dropped silently.
- The proposal is bound to the run's `config_hash` and `ledger_updated_at`, so a config edit or a ledger write invalidates it and the run refuses.

Operator wrapper contract:

- `/satellite-publish-cadence` dispatches this skill, then runs the engine once: `bun .claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts --network-id <network_id> --apply`.
- The engine consumes `drip-proposal.json`, validates it, and under the ledger lock commits one update cycle plus the drip patch when at least one live site carries ideas, otherwise only the handed-off sites' drip history; the proposal file stays in place after commit. A frozen 0.3.0 ledger refuses `--apply` with `DRIP_APPLY_FROZEN_LEDGER` before any write.
- The engine refuses to run while an update cycle is open (`UPDATE_CYCLE_OPEN`), and this skill refuses to overwrite a proposal in that state.
- `--dry-run` on the engine reads and reports without committing. A dry run of this skill prints the proposal without writing it.

Common failures:

- `MISSING_INPUT`: the ledger, persona, sitemap, weave manifest, page file, `config_hash`, or `ledger_updated_at` is absent, neither ban source is configured, the legacy ban file is missing, or `drip-proposal.json` is missing when the engine runs. Stop with the proposal context's code on any ban-source refusal.
- `UPDATE_CYCLE_OPEN`: the ledger already has an open update cycle; close it before rerunning.
- `UPDATE_BASELINE_MISSING` / `UPDATE_BASELINE_MISMATCH`: a cycle-member site lacks a deployed snapshot, or that snapshot disagrees with the recorded build; rerun the deploy lane to repair the snapshot, then rerun.
- `PROPOSAL_INVALID`: the proposal fails `data/drip-proposal.schema.json`.
- `PROPOSAL_BINDING_MISMATCH`: `input_binding` disagrees with the ledger's `config_hash` or `ledger_updated_at`; rerun the producer.
- `PROPOSAL_SITE_MISMATCH` / `PROPOSAL_PERSONA_MISMATCH` / `PROPOSAL_PAGE_UNKNOWN`: the site set, a persona id or schema version, or a page id disagrees with disk.
- `UNKNOWN_CANDIDATE`: a proposed URL is not a citation URL for that network.
- `SATELLITE_SIBLING_TARGET` / `BANNED_DOMAIN_TARGET`: the target domain is a sibling site or on the banned list.
- `SELF_TARGET_INTERNAL_LINK` / `SELF_REPLACEMENT_DILUTOR`: the idea points a page or a dilutor at itself.
- `RECENCY_VIOLATION` / `CAP_OVERFLOW` / `TITLE_COLLISION`: the idea repeats a recently suggested key, exceeds a configured maximum, or reuses a title or slug.
- `DILUTOR_SITE_CAP`: a `dilutor_fit` URL or refresh candidate would put the URL on a fourth site; pick a URL the site already carries or one with remaining admissions.

A refusal leaves every file byte-unchanged.
