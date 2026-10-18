---
name: prep/redirect-inventory
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Convert the latest completed SEO Spider crawl into the canonical existing-URL inventory used by redirect continuity planning.
inputs:
  required:
    - key: target_url
      type: string
      description: "Authoritative still-live old-site origin to crawl before inventory projection."
    - key: existing_url_inventory_path
      type: path
      path_class: write-destination
      description: "Destination for existing-url-inventory.json."
outputs:
  - key: existing-url-inventory
    type: path
    description: "Schema-valid inventory of crawled HTTP 200 URLs with crawl and canonical provenance."
---

# Redirect Inventory

Run the inventory command once with the resolved old-site origin:

```bash
bun .claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts \
  --target-url <target_url> \
  --output <existing_url_inventory_path>
```

The command invokes `bun run integration seo-spider pull --url <target_url> --config technical-audit-v1` and binds the run named in the pull result's `crawl.runId` and `crawl.path`; it never reads `latest.json`. To reuse a crawl already pulled under `seo/<site-slug>/crawls/<run-id>`, pass `--run-id <run-id>` and no crawl runs. `--profile <name>` selects an approved crawl profile for the fresh crawl, or with `--run-id` names the profile the run must carry; a name outside `integrations/seo-spider/config.yaml` `settings.approved_profiles` is refused before any crawl. The bound run's `manifest.json` must match the run id, the target origin, the approved profile and its approved `config_sha256` digest. It must fail if the old origin is unreachable or if the bound run folder, its `manifest.json`, the `raw/` directory, or `internal_all.csv` is absent or malformed. Do not infer prior URLs from the new site, sitemap, analytics, or operator memory. The emitted file contains the crawl completion timestamp and every unique eligible crawled HTML or PDF server path's full original URL, path-only normalized source, final status, and final canonical URL. Ordinary anchors are dropped from sources and from the canonical fallback, and a blank canonical-link export value resolves to the fragment-free crawled final URL. `#!` rows are excluded and listed as client routes outside server-path coverage. Distinct HTML or PDF query variants on one path are a collision error, and rows fail when their canonicals disagree. It validates against `schemas/existing-url-inventory.schema.json`. Record the command's JSON summary line in the execution log at `handoff.outputs.log_path`, covering raw rows, exclusions by reason, coalesced rows, emitted entries, and hashbang URLs.
