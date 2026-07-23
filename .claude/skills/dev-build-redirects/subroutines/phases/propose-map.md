---
name: phases/propose-map
parent_skill: dev-build-redirects
version: "1.0.0"
description: Build the proposed redirect map from the crawled URL inventory, operator decisions, and assembled Astro page routes.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
    - key: mapping_decisions_path
      type: path
    - key: pages_root
      type: path
    - key: proposed_redirect_map_path
      type: path
outputs:
  - key: proposed-redirect-map
    type: path
---

# Propose Redirect Map

Run:

```bash
bun .claude/skills/dev-build-redirects/scripts/propose-map.ts \
  --inventory <existing_url_inventory_path> \
  --decisions <mapping_decisions_path> \
  --pages-root <pages_root> \
  --output <proposed_redirect_map_path>
```

Present every `unresolved` source and every dynamic route pattern in the execution log. Do not infer decisions for URLs that are not unchanged live routes.
