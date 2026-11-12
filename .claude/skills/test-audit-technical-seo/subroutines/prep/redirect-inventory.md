---
name: prep/redirect-inventory
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Build the canonical existing-URL inventory for redirect continuity planning from an SEO Spider crawl and/or supplied old-site URL lists.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
      path_class: write-destination
      description: "Destination for existing-url-inventory.json."
  optional:
    - key: target_url
      type: string
      description: "Authoritative still-live old-site origin to crawl before inventory projection."
    - key: old_origin
      type: string
      description: "Old-site origin passed as --origin; required as the run origin whenever target_url is absent."
    - key: url_lists_root
      type: path
      description: "Folder of supplied <label>.txt URL lists; each file becomes one --url-list source."
    - key: approved_redirect_map_path
      type: path
      description: "Approved redirect map from a previous run; its rule-emitting sources re-enter the inventory as the prior-map source."
outputs:
  - key: existing-url-inventory
    type: path
    description: "Schema-valid inventory of eligible old-site HTML and PDF server paths with per-source provenance."
---

# Redirect Inventory

Build the source arguments before invoking the command. A run needs at least one URL source: a crawl (`target_url`) or supplied lists (a `.txt` file under `url_lists_root`); a prior map never starts a run by itself. Check `url_lists_root` and `approved_redirect_map_path` for existence first, because either or both may be absent on a first run. Pass one `--url-list <label>=<file>` per `<label>.txt` file in `url_lists_root`, where the label is the filename without `.txt` and matches `[a-z0-9-]+`. Pass `--prior-map <approved_redirect_map_path>` only when that file exists. Pass `--origin <old_origin>` whenever `target_url` is absent; when both are given pass both `--target-url` and `--origin`. Never infer prior URLs from the new site, sitemap, analytics, or operator memory.

Run the inventory command once:

```bash
bun .claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts \
  --output <existing_url_inventory_path> \
  [--target-url <target_url> [--run-id <run-id>] [--profile <name>] [--crawl-root <dir>]] \
  [--url-list <label>=<path>]... \
  [--origin <old_origin>] \
  [--prior-map <approved_redirect_map_path>]
```

With `--target-url`, the command invokes `bun run integration seo-spider pull --url <target_url> --config technical-audit-v1` and binds the run named in the pull result's `crawl.runId` and `crawl.path`; it never reads `latest.json`. To reuse a crawl already pulled under `seo/<site-slug>/crawls/<run-id>`, pass `--run-id <run-id>` and no crawl runs. `--crawl-root <dir>` names the local run folder to bind and requires `--run-id`. `--profile <name>` selects an approved crawl profile for the fresh crawl, or with `--run-id` names the profile the run must carry; a name outside `integrations/seo-spider/config.yaml` `settings.approved_profiles` is refused before any crawl. `--run-id`, `--crawl-root`, and `--profile` carry no meaning without `--target-url` and are refused. The bound run's `manifest.json` must match the run id, the target origin, the approved profile and its approved `config_sha256` digest. The crawl source fails if the old origin is unreachable or if the bound run folder, its `manifest.json`, the `raw/` directory, or `internal_all.csv` is absent or malformed.

Each `--url-list` file contributes one list source under its label, and `--prior-map` contributes the approved map's rule-emitting sources under the `prior-map` label. The emitted file records the run origin, one source record per input with kept/collapsed/refused counts, and every unique eligible old-site HTML or PDF server path's normalized path-only source with the `found_in` labels that supplied it. Crawl rows carry the full original URL, final status, and final canonical URL: ordinary anchors are dropped from sources and from the canonical fallback, a blank canonical-link export value resolves to the fragment-free crawled final URL, distinct HTML or PDF query variants on one path are a collision error, and rows fail when their canonicals disagree. `#!` rows from crawl or list input are excluded and listed as client routes outside server-path coverage. It validates against `schemas/existing-url-inventory.schema.json`. Record the command's JSON summary line in the execution log at `handoff.outputs.log_path`, covering per-source kept, collapsed and refused counts, emitted entries, and hashbang URLs.
