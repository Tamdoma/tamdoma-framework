---
name: prep/redirect-inventory
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Convert the latest completed SEO Spider crawl into the canonical existing-URL inventory used by redirect continuity planning.
inputs:
  required:
    - key: crawl_site_root
      type: path
      description: "SEO Spider site root containing latest.json and crawls/."
    - key: existing_url_inventory_path
      type: path
      description: "Destination for existing-url-inventory.json."
outputs:
  - key: existing-url-inventory
    type: path
    description: "Schema-valid inventory of crawled HTTP 200 URLs with crawl and canonical provenance."
---

# Redirect Inventory

Run the established SEO Spider crawl path first when the handoff supplies a target URL. Then run:

```bash
bun .claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts \
  --site-root <crawl_site_root> \
  --output <existing_url_inventory_path>
```

The command must fail if `latest.json`, its referenced `manifest.json`, the `raw/` directory, or `internal_all.csv` is absent or malformed. Do not infer prior URLs from the new site, sitemap, analytics, or operator memory. The emitted file contains the crawl completion timestamp and every unique crawled `200` URL's original URL, normalized path, final status, and final canonical URL; a blank canonical-link export value resolves to the crawled final URL. It validates against `schemas/existing-url-inventory.schema.json`.
